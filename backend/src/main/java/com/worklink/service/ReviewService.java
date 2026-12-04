package com.worklink.service;

import com.worklink.error.ApiException;
import com.worklink.model.Booking;
import com.worklink.model.Provider;
import com.worklink.model.Review;
import com.worklink.model.SeekerReview;
import com.worklink.model.User;
import com.worklink.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {
  public record ReviewRequest(Long bookingId, Integer rating, String comment) {}

  private final BookingRepository bookings;
  private final ProviderRepository providers;
  private final UserRepository users;
  private final ReviewRepository reviews;
  private final SeekerReviewRepository seekerReviews;
  private final NotificationService notifier;

  public ReviewService(BookingRepository bookings, ProviderRepository providers, UserRepository users,
                       ReviewRepository reviews, SeekerReviewRepository seekerReviews, NotificationService notifier) {
    this.bookings = bookings;
    this.providers = providers;
    this.users = users;
    this.reviews = reviews;
    this.seekerReviews = seekerReviews;
    this.notifier = notifier;
  }

  /** Customer rates the provider after a completed job. */
  @Transactional
  public void reviewProvider(long seekerId, ReviewRequest r) {
    if (r.bookingId() == null || r.rating() == null) throw ApiException.badRequest("booking_id and rating are required.");
    if (r.rating() < 1 || r.rating() > 5) throw ApiException.badRequest("rating must be between 1 and 5.");

    Booking b = bookings.findById(r.bookingId()).orElseThrow(() -> ApiException.notFound("Booking not found."));
    if (!b.getSeekerId().equals(seekerId)) throw ApiException.forbidden("You can only review your own bookings.");
    if (!"completed".equals(b.getStatus())) throw ApiException.conflict("You can only review completed bookings.");
    if (reviews.existsByBookingId(b.getId())) throw ApiException.conflict("You already reviewed this booking.");

    Review rev = new Review();
    rev.setBookingId(b.getId());
    rev.setSeekerId(seekerId);
    rev.setProviderId(b.getProviderId());
    rev.setRating(r.rating());
    rev.setComment(r.comment() == null ? "" : r.comment());
    reviews.saveAndFlush(rev);

    // refresh the provider's average rating
    Provider p = providers.findById(b.getProviderId()).orElseThrow();
    Double avg = reviews.averageRating(p.getId());
    p.setAvgRating(avg == null ? 0 : Math.round(avg * 10) / 10.0);
    p.setRatingCount((int) reviews.countByProviderId(p.getId()));

    User seeker = users.findById(seekerId).orElse(null);
    notifier.notify(p.getUserId(), b.getId(),
        (seeker != null ? seeker.getName() : "A seeker") + " gave you a " + r.rating() + "-star review for the " + b.getServiceType() + " service.");
  }

  /** Provider rates the customer after a completed job. */
  @Transactional
  public void reviewSeeker(long providerUserId, ReviewRequest r) {
    if (r.bookingId() == null || r.rating() == null || r.rating() < 1 || r.rating() > 5) {
      throw ApiException.badRequest("booking_id and a rating from 1 to 5 are required.");
    }
    String comment = r.comment() == null ? "" : r.comment().trim();
    if (comment.length() > 500) comment = comment.substring(0, 500);

    Booking b = bookings.findById(r.bookingId()).orElseThrow(() -> ApiException.notFound("Booking not found."));
    Provider p = providers.findById(b.getProviderId()).orElse(null);
    if (p == null || !p.getUserId().equals(providerUserId)) throw ApiException.forbidden("You can only rate customers of your own bookings.");
    if (!"completed".equals(b.getStatus())) throw ApiException.conflict("You can rate the customer only after the work is completed.");
    if (seekerReviews.existsByBookingId(b.getId())) throw ApiException.conflict("You already rated this customer.");

    SeekerReview sr = new SeekerReview();
    sr.setBookingId(b.getId());
    sr.setProviderId(p.getId());
    sr.setSeekerId(b.getSeekerId());
    sr.setRating(r.rating());
    sr.setComment(comment);
    seekerReviews.save(sr);

    User me = users.findById(providerUserId).orElse(null);
    notifier.notify(b.getSeekerId(), b.getId(),
        (me != null ? me.getName() : "Your provider") + " rated you " + r.rating() + " out of 5 stars for your completed booking.");
  }
}
