package com.worklink.service;

import com.worklink.error.ApiException;
import com.worklink.model.Provider;
import com.worklink.model.ProviderEvidence;
import com.worklink.repo.ProviderEvidenceRepository;
import com.worklink.repo.ProviderRepository;
import com.worklink.service.QuizBank.Question;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VerificationService {
  public record SubmitRequest(String type, List<String> photos, List<String> documents, List<String> skills,
                              String referenceName, String referencePhone, String certificateIssuer) {}
  public record QuizRequest(List<Integer> answers) {}
  public record DecisionRequest(Long providerId, String decision, String note) {}

  private static final int PHOTO_MAX_BYTES = 600 * 1024;
  private static final int DOC_MAX_BYTES = 1500 * 1024;

  private final ProviderRepository providers;
  private final ProviderEvidenceRepository evidence;
  private final FileStorageService files;
  private final VerificationHelper helper;
  private final NotificationService notifier;

  public VerificationService(ProviderRepository providers, ProviderEvidenceRepository evidence, FileStorageService files,
                             VerificationHelper helper, NotificationService notifier) {
    this.providers = providers;
    this.evidence = evidence;
    this.files = files;
    this.helper = helper;
    this.notifier = notifier;
  }

  private Provider mine(long userId) {
    return providers.findByUserId(userId).orElseThrow(() -> ApiException.badRequest("Create your provider profile first."));
  }

  /** Quiz attempts reset 24 hours after the last attempt. */
  private int attemptsUsed(Provider p) {
    if (p.getQuizLastAt() == null) return 0;
    long hours = Duration.between(p.getQuizLastAt(), LocalDateTime.now(ZoneOffset.UTC)).toHours();
    return hours >= 24 ? 0 : p.getQuizAttempts();
  }

  private static List<String> parseSkills(String s) {
    return s == null ? List.of() : Arrays.stream(s.split("\\|")).filter((x) -> !x.isEmpty()).toList();
  }

  // ---------------------------------------------------------------- provider side

  public Map<String, Object> myVerification(long userId) {
    Provider p = providers.findByUserId(userId).orElse(null);
    Map<String, Object> out = new LinkedHashMap<>();
    if (p == null) { out.put("verification", null); return out; }

    List<ProviderEvidence> ev = evidence.findByProviderId(p.getId());
    Map<String, Object> v = new LinkedHashMap<>();
    v.put("service_type", p.getServiceType());
    v.put("type", p.getVerificationType());
    v.put("status", p.getVerificationStatus());
    v.put("badge", helper.badgeFor(p));
    v.put("review_note", p.getReviewNote());
    v.put("skills", parseSkills(p.getSkills()));
    v.put("skill_options", QuizBank.SKILLS.getOrDefault(p.getServiceType(), List.of()));
    v.put("certificate_issuer", p.getCertificateIssuer() == null ? "" : p.getCertificateIssuer());
    v.put("reference_name", p.getReferenceName() == null ? "" : p.getReferenceName());
    v.put("reference_phone", p.getReferencePhone() == null ? "" : p.getReferencePhone());

    Map<String, Object> quiz = new LinkedHashMap<>();
    quiz.put("available", QuizBank.QUIZZES.containsKey(p.getServiceType()));
    quiz.put("total", QuizBank.QUIZ_LENGTH);
    quiz.put("pass_mark", QuizBank.PASS_MARK);
    quiz.put("score", p.getQuizScore());
    quiz.put("passed", p.isQuizPassed());
    quiz.put("attempts_left", Math.max(0, QuizBank.MAX_ATTEMPTS_PER_DAY - attemptsUsed(p)));
    v.put("quiz", quiz);

    v.put("work_photos", ev.stream().filter((e) -> "work_photo".equals(e.getKind())).map((e) -> "/uploads/work/" + e.getFileName()).toList());
    v.put("document_count", ev.stream().filter((e) -> "document".equals(e.getKind())).count());
    out.put("verification", v);
    return out;
  }

  private List<Question> bank(Provider p) {
    List<Question> b = QuizBank.QUIZZES.get(p.getServiceType());
    if (b == null) throw ApiException.badRequest("No quiz is available for this service yet.");
    return b.subList(0, Math.min(QuizBank.QUIZ_LENGTH, b.size()));
  }

  /** Quiz questions WITHOUT the answers. */
  public Map<String, Object> quizQuestions(long userId) {
    List<Question> qs = bank(mine(userId));
    List<Map<String, Object>> out = new ArrayList<>();
    for (int i = 0; i < qs.size(); i++) {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", i);
      m.put("q", qs.get(i).q());
      m.put("options", qs.get(i).options());
      out.add(m);
    }
    Map<String, Object> res = new LinkedHashMap<>();
    res.put("pass_mark", QuizBank.PASS_MARK);
    res.put("questions", out);
    return res;
  }

  /** Grading happens on the server; only score + pass/fail are stored. */
  @Transactional
  public Map<String, Object> submitQuiz(long userId, QuizRequest r) {
    Provider p = mine(userId);
    List<Question> qs = bank(p);
    int used = attemptsUsed(p);
    if (used >= QuizBank.MAX_ATTEMPTS_PER_DAY) {
      throw new ApiException(org.springframework.http.HttpStatus.TOO_MANY_REQUESTS,
          "You have used all " + QuizBank.MAX_ATTEMPTS_PER_DAY + " attempts for today. Please try again in 24 hours.");
    }
    if (r.answers() == null || r.answers().size() != qs.size()) throw ApiException.badRequest("Please answer every question.");

    int score = 0;
    for (int i = 0; i < qs.size(); i++) {
      Integer a = r.answers().get(i);
      if (a != null && a == qs.get(i).answer()) score++;
    }
    boolean passed = score >= QuizBank.PASS_MARK;
    p.setQuizScore(score);
    p.setQuizPassed(passed || p.isQuizPassed());
    p.setQuizAttempts(used + 1);
    p.setQuizLastAt(LocalDateTime.now(ZoneOffset.UTC));

    Map<String, Object> res = new LinkedHashMap<>();
    res.put("score", score);
    res.put("total", qs.size());
    res.put("passed", passed);
    res.put("attempts_left", QuizBank.MAX_ATTEMPTS_PER_DAY - (used + 1));
    return res;
  }

  /**
   * independent  -> 2-3 work photos + passed quiz (+ skills, optional reference)
   * professional -> 1-3 certificate/licence documents + issuer name
   */
  @Transactional
  public void submit(long userId, SubmitRequest r) {
    Provider p = mine(userId);
    List<String[]> saved = new ArrayList<>(); // {kind, fileName} -- cleaned up if anything fails
    try {
      String skills = null, issuer = null, refName = null, refPhone = null;

      if ("independent".equals(r.type())) {
        if (!p.isQuizPassed()) throw ApiException.badRequest("Pass the skill quiz first (at least " + QuizBank.PASS_MARK + " out of " + QuizBank.QUIZ_LENGTH + " correct).");
        List<String> photos = r.photos();
        if (photos == null || photos.size() < 2 || photos.size() > 3) throw ApiException.badRequest("Please upload 2 or 3 photos of your previous work.");
        for (String d : photos) saved.add(new String[] {"work_photo", files.saveDataUrl(d, "work_photo", PHOTO_MAX_BYTES)});

        List<String> allowed = QuizBank.SKILLS.getOrDefault(p.getServiceType(), List.of());
        skills = String.join("|", (r.skills() == null ? List.<String>of() : r.skills()).stream().filter(allowed::contains).limit(8).toList());
        refName = trim(r.referenceName(), 60);
        refPhone = r.referencePhone() == null ? "" : r.referencePhone().trim();
        if (!refPhone.isEmpty() && !refPhone.matches("^[0-9+\\-\\s]{7,15}$")) throw ApiException.badRequest("Reference phone number looks invalid.");
        if (refName.isEmpty()) refName = null;
        if (refPhone.isEmpty()) refPhone = null;

      } else if ("professional".equals(r.type())) {
        issuer = trim(r.certificateIssuer(), 80);
        if (issuer.isEmpty()) throw ApiException.badRequest("Please enter who issued your certificate / ID (e.g. Urban Company, ITI, licensing board).");
        List<String> docs = r.documents();
        if (docs == null || docs.size() < 1 || docs.size() > 3) throw ApiException.badRequest("Please upload 1 to 3 documents.");
        for (String d : docs) saved.add(new String[] {"document", files.saveDataUrl(d, "document", DOC_MAX_BYTES)});
      } else {
        throw ApiException.badRequest("Choose a verification type first.");
      }

      // replace any older evidence, then record the new files
      helper.clearEvidence(p.getId());
      for (String[] f : saved) {
        ProviderEvidence e = new ProviderEvidence();
        e.setProviderId(p.getId());
        e.setKind(f[0]);
        e.setFileName(f[1]);
        evidence.save(e);
      }
      p.setVerificationType(r.type());
      p.setVerificationStatus("submitted");
      p.setSkills(skills);
      p.setCertificateIssuer(issuer);
      p.setReferenceName(refName);
      p.setReferencePhone(refPhone);
      p.setReviewNote(null);
      p.setVerifiedAt(null);
      p.setSubmittedAt(LocalDateTime.now(ZoneOffset.UTC));
    } catch (RuntimeException e) {
      saved.forEach((f) -> files.delete(f[0], f[1]));
      throw e;
    }
  }

  private static String trim(String s, int max) {
    String t = s == null ? "" : s.trim();
    return t.length() > max ? t.substring(0, max) : t;
  }

  // ---------------------------------------------------------------- admin side

  public Map<String, Object> adminProviderDetail(long id, QueryService query) {
    Map<String, Object> p = query.adminProvider(id);
    if (p == null) throw ApiException.notFound("Provider not found.");
    p.put("skills", parseSkills((String) p.get("skills")));
    List<Map<String, Object>> ev = new ArrayList<>();
    for (ProviderEvidence e : evidence.findByProviderId(id)) {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", e.getId());
      m.put("kind", e.getKind());
      ev.add(m);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("provider", p);
    out.put("evidence", ev);
    return out;
  }

  public ProviderEvidence evidenceFile(long evidenceId) {
    return evidence.findById(evidenceId).orElseThrow(() -> ApiException.notFound("File not found."));
  }

  @Transactional
  public String decide(DecisionRequest r) {
    String note = r.note() == null ? "" : r.note().trim();
    if (note.length() > 300) note = note.substring(0, 300);
    if (!"approve".equals(r.decision()) && !"reject".equals(r.decision())) throw ApiException.badRequest("decision must be approve or reject.");
    if ("reject".equals(r.decision()) && note.isEmpty()) throw ApiException.badRequest("Please give a short reason when rejecting / removing.");

    Provider p = r.providerId() == null ? null : providers.findById(r.providerId()).orElse(null);
    if (p == null) throw ApiException.notFound("Provider not found.");
    String s = p.getVerificationStatus();
    if ("unverified".equals(s)) throw ApiException.conflict("This provider has not submitted any evidence yet.");
    if ("approve".equals(r.decision()) && "approved".equals(s)) throw ApiException.conflict("Already approved.");
    if ("reject".equals(r.decision()) && "rejected".equals(s)) throw ApiException.conflict("Already rejected.");

    String message;
    if ("approve".equals(r.decision())) {
      p.setVerificationStatus("approved");
      p.setReviewNote(note.isEmpty() ? null : note);
      p.setVerifiedAt(LocalDateTime.now(ZoneOffset.UTC));
      message = "Your verification was approved. Your profile is now visible to customers and open for bookings.";
    } else {
      p.setVerificationStatus("rejected");
      p.setReviewNote(note);
      p.setVerifiedAt(null);
      message = "approved".equals(s)
          ? "Your profile has been hidden from customers: " + note + " You can fix this and submit your evidence again."
          : "Your verification evidence was not approved: " + note + " You can submit it again from your profile.";
    }
    notifier.notify(p.getUserId(), null, message);
    return "approve".equals(r.decision()) ? "Approved. The profile is now live." : "Rejected. The profile is hidden from customers.";
  }
}
