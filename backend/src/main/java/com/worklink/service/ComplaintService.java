package com.worklink.service;

import com.worklink.error.ApiException;
import com.worklink.model.Booking;
import com.worklink.model.Complaint;
import com.worklink.model.Provider;
import com.worklink.repo.BookingRepository;
import com.worklink.repo.ComplaintRepository;
import com.worklink.repo.ProviderRepository;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComplaintService {
  public record ComplaintRequest(Long bookingId, String category, String description) {}
  public record DecisionRequest(String status, String note) {}

  /** Complaint categories shown in the form (kept in code, not in the database). */
  public static final Map<String, List<String>> CATEGORIES = Map.of(
      "seeker", List.of("Poor quality of work", "Did not show up", "Arrived very late", "Asked for extra money / overcharged",
          "Rude or unprofessional behaviour", "Damaged my property", "Other"),
      "provider", List.of("Rude or abusive behaviour", "Wrong address / customer not available", "Refused to pay",
          "Last-minute cancellation", "Unsafe working conditions", "Other"));
  public static final List<String> CANCEL_REASONS = List.of("Emergency", "Plans changed", "Booked by mistake", "Found another provider", "Other");
  private static final List<String> ALLOWED_BOOKING_STATUSES = List.of("accepted", "completed", "cancelled");

  private final BookingRepository bookings;
  private final ProviderRepository providers;
  private final ComplaintRepository complaints;
  private final NotificationService notifier;

  public ComplaintService(BookingRepository bookings, ProviderRepository providers, ComplaintRepository complaints, NotificationService notifier) {
    this.bookings = bookings;
    this.providers = providers;
    this.complaints = complaints;
    this.notifier = notifier;
  }

  @Transactional
  public Complaint file(long userId, String role, ComplaintRequest r) {
    if (!"seeker".equals(role) && !"provider".equals(role)) throw ApiException.forbidden("Only customers and providers can file complaints.");
    if (r.bookingId() == null) throw ApiException.badRequest("booking_id is required.");
    String category = r.category() == null ? "" : r.category().trim();
    String description = r.description() == null ? "" : r.description().trim();
    if (!CATEGORIES.get(role).contains(category)) throw ApiException.badRequest("Please choose what the problem was.");
    if (description.length() < 10) throw ApiException.badRequest("Please describe the problem in at least 10 characters.");
    if (description.length() > 1000) throw ApiException.badRequest("Description is too long (maximum 1000 characters).");

    Booking b = bookings.findById(r.bookingId()).orElseThrow(() -> ApiException.notFound("Booking not found."));
    Provider p = providers.findById(b.getProviderId()).orElseThrow();

    // must be a participant; the other participant is who the complaint is against
    Long against;
    if ("seeker".equals(role) && b.getSeekerId().equals(userId)) against = p.getUserId();
    else if ("provider".equals(role) && p.getUserId().equals(userId)) against = b.getSeekerId();
    else throw ApiException.forbidden("You can only complain about your own bookings.");

    if (!ALLOWED_BOOKING_STATUSES.contains(b.getStatus())) throw ApiException.conflict("You can complain only after the booking was accepted.");
    if (complaints.existsByBookingIdAndComplainantId(b.getId(), userId)) throw ApiException.conflict("You have already filed a complaint for this booking.");

    Complaint c = new Complaint();
    c.setBookingId(b.getId());
    c.setComplainantId(userId);
    c.setComplainantRole(role);
    c.setAgainstUserId(against);
    c.setCategory(category);
    c.setDescription(description);
    c = complaints.save(c);

    String bc = BookingRules.bookingCode(b.getId());
    notifier.notify(userId, b.getId(), "Your complaint " + BookingRules.complaintCode(c.getId()) + " for booking " + bc + " has been registered. Our team will review it.");
    notifier.notify(against, b.getId(), "A complaint (" + category + ") has been filed about booking " + bc + ". Our team will review it.");
    return c;
  }

  @Transactional
  public void decide(long id, DecisionRequest r) {
    String status = r.status();
    String note = r.note() == null ? "" : r.note().trim();
    if (note.length() > 500) note = note.substring(0, 500);
    if (!List.of("under_review", "resolved", "dismissed").contains(status)) throw ApiException.badRequest("status must be under_review, resolved or dismissed.");
    if (!"under_review".equals(status) && note.isEmpty()) throw ApiException.badRequest("Please write a short note explaining your decision.");

    Complaint c = complaints.findById(id).orElseThrow(() -> ApiException.notFound("Complaint not found."));
    c.setStatus(status);
    c.setAdminNote(note.isEmpty() ? null : note);
    c.setResolvedAt("under_review".equals(status) ? null : LocalDateTime.now(ZoneOffset.UTC));

    String label = switch (status) {
      case "under_review" -> "is now under review";
      case "resolved" -> "has been resolved";
      default -> "was reviewed and closed";
    };
    notifier.notify(c.getComplainantId(), c.getBookingId(),
        "Your complaint " + BookingRules.complaintCode(c.getId()) + " " + label + "." + (note.isEmpty() ? "" : " Note from our team: " + note));
  }
}
