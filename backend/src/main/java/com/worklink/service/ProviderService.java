package com.worklink.service;

import com.worklink.error.ApiException;
import com.worklink.model.Provider;
import com.worklink.model.User;
import com.worklink.repo.ProviderEvidenceRepository;
import com.worklink.repo.ProviderRepository;
import com.worklink.repo.UserRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProviderService {
  public record ProfileRequest(String serviceType, String bio, Double pricePerHour, String location, Integer experienceYears, String photoUrl) {}

  private final ProviderRepository providers;
  private final UserRepository users;
  private final ProviderEvidenceRepository evidence;
  private final QueryService query;
  private final VerificationHelper verification;

  public ProviderService(ProviderRepository providers, UserRepository users, ProviderEvidenceRepository evidence,
                         QueryService query, VerificationHelper verification) {
    this.providers = providers;
    this.users = users;
    this.evidence = evidence;
    this.query = query;
    this.verification = verification;
  }

  /** @return true if a new profile was created, false if an existing one was updated */
  @Transactional
  public boolean saveProfile(long userId, ProfileRequest r) {
    if (blank(r.serviceType()) || r.pricePerHour() == null || blank(r.location()) || blank(r.photoUrl())) {
      throw ApiException.badRequest("service_type, price_per_hour, location, and a profile photo are required.");
    }
    if (r.pricePerHour() <= 0) throw ApiException.badRequest("price_per_hour must be a positive number.");
    int experience = r.experienceYears() == null ? 0 : r.experienceYears();
    if (experience < 0) throw ApiException.badRequest("experience_years must be zero or a positive number.");

    String photo = r.photoUrl().trim();
    Provider p = providers.findByUserId(userId).orElse(null);
    boolean created = p == null;
    if (created) {
      p = new Provider();
      p.setUserId(userId);
    } else if (!p.getServiceType().equals(r.serviceType())) {
      verification.reset(p); // new trade = old verification no longer applies
    }
    p.setServiceType(r.serviceType());
    p.setBio(r.bio() == null ? "" : r.bio());
    p.setPricePerHour(r.pricePerHour());
    p.setLocation(r.location());
    p.setExperienceYears(experience);
    p.setPhotoUrl(photo);
    providers.save(p);

    User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found."));
    u.setProfilePhoto(photo);
    users.save(u);
    return created;
  }

  public Map<String, Object> mine(long userId) {
    Map<String, Object> out = new HashMap<>();
    out.put("provider", query.providerByUser(userId));
    return out;
  }

  @Transactional
  public void setAvailability(long userId, boolean available) {
    Provider p = providers.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Provider profile not found."));
    p.setAvailable(available);
  }

  public List<Map<String, Object>> catalog(String serviceType, String location) {
    return query.catalog(serviceType, location).stream().map((p) -> {
      long jobs = ((Number) p.get("completed_jobs")).longValue();
      p.put("badge", VerificationHelper.badge((String) p.get("verification_type"), (String) p.get("verification_status"), jobs,
          ((Number) p.get("avg_rating")).doubleValue(), ((Number) p.get("rating_count")).intValue()));
      p.remove("verification_status"); // internal detail, the badge is enough
      return p;
    }).toList();
  }

  private static final List<String> PRIVATE_KEYS = List.of("verification_type", "verification_status", "skills", "certificate_issuer",
      "reference_name", "reference_phone", "quiz_score", "quiz_passed", "quiz_attempts", "quiz_last_at", "review_note", "submitted_at", "verified_at");

  /** Public provider page. Only approved providers are visible (their owner can still preview theirs). */
  public Map<String, Object> detail(long id, Long callerId) {
    Map<String, Object> p = query.providerWithUser(id);
    if (p == null) throw ApiException.notFound("Provider not found.");
    boolean isOwner = callerId != null && callerId.equals(((Number) p.get("user_id")).longValue());
    boolean approved = "approved".equals(p.get("verification_status"));
    if (!approved && !isOwner) throw ApiException.notFound("Provider not found.");

    long jobs = verification.completedJobs(id);
    Map<String, Object> v = new java.util.LinkedHashMap<>();
    String type = (String) p.get("verification_type");
    String skills = (String) p.get("skills");
    v.put("badge", VerificationHelper.badge(type, (String) p.get("verification_status"), jobs,
        ((Number) p.get("avg_rating")).doubleValue(), ((Number) p.get("rating_count")).intValue()));
    v.put("type", approved ? type : null);
    v.put("skills", approved && skills != null ? java.util.Arrays.stream(skills.split("\\|")).filter((s) -> !s.isEmpty()).toList() : List.of());
    v.put("certificate_issuer", approved && "professional".equals(type) ? p.get("certificate_issuer") : null);
    v.put("work_photos", approved
        ? evidence.findByProviderId(id).stream().filter((e) -> "work_photo".equals(e.getKind())).map((e) -> "/uploads/work/" + e.getFileName()).toList()
        : List.of());
    v.put("completed_jobs", jobs);
    v.put("repeat_customers", query.repeatCustomers(id));

    PRIVATE_KEYS.forEach(p::remove); // never expose private verification data publicly
    p.put("verification", v);
    return p;
  }

  private static boolean blank(String s) { return s == null || s.isBlank(); }
}
