package com.worklink.service;

import com.worklink.model.Provider;
import com.worklink.repo.BookingRepository;
import com.worklink.repo.ProviderEvidenceRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Badge calculation + evidence reset helpers shared by several services. */
@Component
public class VerificationHelper {
  private static final int TRUSTED_MIN_JOBS = 5;
  private static final int TRUSTED_MIN_REVIEWS = 3;
  private static final double TRUSTED_MIN_RATING = 4.0;

  private final BookingRepository bookings;
  private final ProviderEvidenceRepository evidence;
  private final FileStorageService files;

  public VerificationHelper(BookingRepository bookings, ProviderEvidenceRepository evidence, FileStorageService files) {
    this.bookings = bookings;
    this.evidence = evidence;
    this.files = files;
  }

  public static Map<String, String> badge(String type, String status, long completedJobs, double avg, int ratingCount) {
    String s = status == null ? "unverified" : status;
    String key, label;
    if ("approved".equals(s)) {
      boolean trusted = completedJobs >= TRUSTED_MIN_JOBS && ratingCount >= TRUSTED_MIN_REVIEWS && avg >= TRUSTED_MIN_RATING;
      if (trusted) { key = "customer_trusted"; label = "Customer trusted"; }
      else { key = "reviewed"; label = "professional".equals(type) ? "Credentials reviewed" : "Skill evidence reviewed"; }
    } else if ("submitted".equals(s)) { key = "evidence_submitted"; label = "Evidence submitted"; }
    else { key = "registered"; label = "Registered"; }
    Map<String, String> m = new LinkedHashMap<>();
    m.put("key", key);
    m.put("label", label);
    return m;
  }

  public long completedJobs(Long providerId) { return bookings.countByProviderIdAndStatus(providerId, "completed"); }

  public Map<String, String> badgeFor(Provider p) {
    return badge(p.getVerificationType(), p.getVerificationStatus(), completedJobs(p.getId()), p.getAvgRating(), p.getRatingCount());
  }

  /** Remove every stored evidence file + row for a provider. */
  @Transactional
  public void clearEvidence(Long providerId) {
    evidence.findByProviderId(providerId).forEach((e) -> files.delete(e.getKind(), e.getFileName()));
    evidence.deleteByProviderId(providerId);
  }

  /** Back to "just registered" (used when a provider switches service type). */
  @Transactional
  public void reset(Provider p) {
    clearEvidence(p.getId());
    p.setVerificationType(null);
    p.setVerificationStatus("unverified");
    p.setSkills(null);
    p.setCertificateIssuer(null);
    p.setReferenceName(null);
    p.setReferencePhone(null);
    p.setQuizScore(null);
    p.setQuizPassed(false);
    p.setQuizAttempts(0);
    p.setQuizLastAt(null);
    p.setReviewNote(null);
    p.setSubmittedAt(null);
    p.setVerifiedAt(null);
  }
}
