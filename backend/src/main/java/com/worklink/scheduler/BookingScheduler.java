package com.worklink.scheduler;

import com.worklink.model.Booking;
import com.worklink.model.Provider;
import com.worklink.repo.BookingRepository;
import com.worklink.repo.ProviderRepository;
import com.worklink.service.Constants;
import com.worklink.service.NotificationService;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Replaces the old setInterval job: runs every 30 s. A request with no answer after 2.5 min gets a nudge; after 5 min it is auto-rejected. */
@Component
public class BookingScheduler {
  private final BookingRepository bookings;
  private final ProviderRepository providers;
  private final NotificationService notifier;

  public BookingScheduler(BookingRepository bookings, ProviderRepository providers, NotificationService notifier) {
    this.bookings = bookings;
    this.providers = providers;
    this.notifier = notifier;
  }

  @Scheduled(fixedDelay = 30_000, initialDelay = 10_000)
  @Transactional
  public void run() {
    LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);

    for (Booking b : bookings.findByStatusAndWarningSentFalseAndRequestedAtLessThanEqual(
        "pending", now.minusSeconds((long) (Constants.WARNING_THRESHOLD_MINUTES * 60)))) {
      Provider p = providers.findById(b.getProviderId()).orElse(null);
      if (p == null) continue;
      b.setWarningSent(true);
      notifier.notify(p.getUserId(), b.getId(), "Reminder: you have a pending booking request. It will be auto-rejected in "
          + (Constants.RESPONSE_WINDOW_MINUTES - Constants.WARNING_THRESHOLD_MINUTES) + " minutes if you don't respond.");
    }

    for (Booking b : bookings.findByStatusAndRequestedAtLessThanEqual("pending", now.minusMinutes(Constants.RESPONSE_WINDOW_MINUTES))) {
      Provider p = providers.findById(b.getProviderId()).orElse(null);
      b.setStatus("auto_rejected");
      b.setRespondedAt(now);
      notifier.notify(b.getSeekerId(), b.getId(), "Your booking request wasn't answered in time. Please try another provider.");
      if (p != null) notifier.notify(p.getUserId(), b.getId(), "A booking request expired because you didn't respond in time.");
    }
  }
}
