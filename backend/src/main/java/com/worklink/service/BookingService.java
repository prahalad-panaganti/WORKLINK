package com.worklink.service;

import com.worklink.error.ApiException;
import com.worklink.model.Booking;
import com.worklink.model.Notification;
import com.worklink.model.Provider;
import com.worklink.model.User;
import com.worklink.repo.BookingRepository;
import com.worklink.repo.NotificationRepository;
import com.worklink.repo.ProviderRepository;
import com.worklink.repo.UserRepository;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {
  public record CreateRequest(Long providerId, String seekerLocation, String scheduledDate, String scheduledTime) {}
  public record RespondRequest(String action, Integer etaMinutes) {}

  private final BookingRepository bookings;
  private final ProviderRepository providers;
  private final UserRepository users;
  private final NotificationRepository notifications;
  private final NotificationService notifier;
  private final QueryService query;
  private final ZoneId zone;

  public BookingService(BookingRepository bookings, ProviderRepository providers, UserRepository users,
                        NotificationRepository notifications, NotificationService notifier, QueryService query,
                        @Value("${worklink.timezone}") String zone) {
    this.bookings = bookings;
    this.providers = providers;
    this.users = users;
    this.notifications = notifications;
    this.notifier = notifier;
    this.query = query;
    this.zone = ZoneId.of(zone);
  }

  @Transactional
  public Booking create(long seekerId, CreateRequest r) {
    if (r.providerId() == null) throw ApiException.badRequest("provider_id is required.");
    if (r.seekerLocation() == null || r.seekerLocation().isBlank()) throw ApiException.badRequest("Please enter the address where you need this service.");
    if (r.scheduledDate() == null || r.scheduledDate().isBlank()) throw ApiException.badRequest("Please select a booking date.");
    if (r.scheduledTime() == null || r.scheduledTime().isBlank()) throw ApiException.badRequest("Please select a booking time.");

    LocalDateTime when;
    try { when = LocalDateTime.parse(r.scheduledDate() + "T" + r.scheduledTime()); }
    catch (DateTimeParseException e) { throw ApiException.badRequest("Invalid booking date or time."); }
    if (when.isBefore(LocalDateTime.now(zone))) throw ApiException.badRequest("Booking date and time must be in the future.");

    Provider provider = providers.findById(r.providerId()).orElse(null);
    if (provider == null || !"approved".equals(provider.getVerificationStatus())) throw ApiException.notFound("Provider not found.");
    if (!provider.isAvailable()) throw ApiException.conflict("This provider is currently unavailable.");

    User seeker = users.findById(seekerId).orElse(null);
    String location = r.seekerLocation().trim();

    Booking b = new Booking();
    b.setSeekerId(seekerId);
    b.setProviderId(provider.getId());
    b.setServiceType(provider.getServiceType());
    b.setSeekerLocation(location);
    b.setScheduledFor(r.scheduledDate() + " " + r.scheduledTime() + ":00");
    b = bookings.save(b);

    notifier.notify(provider.getUserId(), b.getId(),
        "You have a booking request from " + (seeker != null ? seeker.getName() : "a seeker") + " for a " + provider.getServiceType()
            + " service on " + r.scheduledDate() + " at " + r.scheduledTime() + " at " + location
            + ". Please accept or reject within " + Constants.RESPONSE_WINDOW_MINUTES + " minutes.");
    notifier.notify(seekerId, b.getId(),
        "You have requested a " + provider.getServiceType() + " service on " + r.scheduledDate() + " at " + r.scheduledTime()
            + ". Please wait for a confirmation message from the provider.");
    return b;
  }

  @Transactional
  public String respond(long providerUserId, long bookingId, RespondRequest r) {
    if (!"accept".equals(r.action()) && !"reject".equals(r.action())) throw ApiException.badRequest("action must be 'accept' or 'reject'.");
    boolean accept = "accept".equals(r.action());
    if (accept && (r.etaMinutes() == null || r.etaMinutes() <= 0)) throw ApiException.badRequest("Please provide your estimated arrival time in minutes.");

    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking not found."));
    Provider p = providers.findById(b.getProviderId()).orElseThrow(() -> ApiException.notFound("Provider not found."));
    if (!p.getUserId().equals(providerUserId)) throw ApiException.forbidden("This booking is not assigned to you.");
    if (!"pending".equals(b.getStatus())) throw ApiException.conflict("Booking already " + b.getStatus() + ".");

    String newStatus = accept ? "accepted" : "rejected";
    b.setStatus(newStatus);
    b.setRespondedAt(LocalDateTime.now(ZoneOffset.UTC));
    b.setEtaMinutes(accept ? r.etaMinutes() : null);

    notifier.notify(b.getSeekerId(), b.getId(), accept
        ? "Your request has been accepted! The provider will arrive within " + r.etaMinutes() + " minutes."
        : "Sorry, the provider is unable to take this booking right now. Please try another provider.");
    return "Booking " + newStatus + ".";
  }

  @Transactional
  public void complete(long userId, long bookingId) {
    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking not found."));
    if (!b.getSeekerId().equals(userId)) throw ApiException.forbidden("Only the seeker who booked this can mark it complete.");
    if (!"accepted".equals(b.getStatus())) throw ApiException.conflict("Only accepted bookings can be marked complete.");
    b.setStatus("completed");
    b.setCompletedAt(LocalDateTime.now(ZoneOffset.UTC));
  }

  /** pending: any time before the provider answers; accepted: until the arrival time the provider promised. */
  @Transactional
  public void cancel(long seekerId, long bookingId, String rawReason) {
    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking not found."));
    if (!b.getSeekerId().equals(seekerId)) throw ApiException.forbidden("You can only cancel your own bookings.");
    if (!"pending".equals(b.getStatus()) && !"accepted".equals(b.getStatus())) {
      throw ApiException.conflict("This booking is already " + b.getStatus().replace('_', ' ') + " and cannot be cancelled.");
    }
    var state = BookingRules.cancelState(b.getStatus(), b.getRespondedAt() == null ? null : b.getRespondedAt().toInstant(ZoneOffset.UTC), b.getEtaMinutes());
    if (!(Boolean) state.get("can_cancel")) {
      throw ApiException.conflict("The cancellation time has passed (the provider is already on the way or has arrived). If there is a problem, please use \"Report a problem\".");
    }

    String reason = rawReason == null ? "" : rawReason.trim();
    if (reason.length() > 200) reason = reason.substring(0, 200);
    if (reason.isEmpty()) reason = null;

    Provider p = providers.findById(b.getProviderId()).orElseThrow();
    User seeker = users.findById(b.getSeekerId()).orElse(null);
    String code = BookingRules.bookingCode(b.getId());
    boolean wasAccepted = "accepted".equals(b.getStatus());

    b.setStatus("cancelled");
    b.setCancelledAt(LocalDateTime.now(ZoneOffset.UTC));
    b.setCancelledBy("seeker");
    b.setCancelReason(reason);

    notifier.notify(b.getSeekerId(), b.getId(), "Your booking " + code + " (" + b.getServiceType() + ") has been cancelled. The worker will no longer come.");
    notifier.notify(p.getUserId(), b.getId(), "Booking " + code + " (" + b.getServiceType() + ") was cancelled by " + (seeker != null ? seeker.getName() : "the customer") + ". "
        + (wasAccepted ? "Please do not go to the location - the customer no longer needs the service." : "You do not need to respond to it any more.")
        + (reason != null ? " Reason: " + reason : ""));
  }

  public List<Map<String, Object>> mine(long userId, String role) {
    List<Map<String, Object>> list = "seeker".equals(role) ? query.myBookingsAsSeeker(userId) : query.myBookingsAsProvider(userId);
    for (Map<String, Object> b : list) {
      Number eta = (Number) b.get("eta_minutes");
      b.putAll(BookingRules.cancelState((String) b.get("status"), toInstant(b.get("responded_at")), eta == null ? null : eta.intValue()));
    }
    return list;
  }

  private static java.time.Instant toInstant(Object o) {
    if (o instanceof java.sql.Timestamp t) return t.toInstant();
    if (o instanceof LocalDateTime l) return l.toInstant(ZoneOffset.UTC);
    if (o instanceof java.time.Instant i) return i;
    return null;
  }

  public List<Notification> notificationsFor(long userId) {
    return notifications.findTop50ByUserIdOrderByCreatedAtDescIdDesc(userId);
  }
}
