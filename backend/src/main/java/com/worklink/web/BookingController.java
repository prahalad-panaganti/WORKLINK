package com.worklink.web;

import com.worklink.model.Booking;
import com.worklink.security.AuthUser;
import com.worklink.service.BookingService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
  public record CancelRequest(String reason) {}

  private final BookingService bookings;

  public BookingController(BookingService bookings) { this.bookings = bookings; }

  @PostMapping
  public ResponseEntity<Map<String, Object>> create(@AuthenticationPrincipal AuthUser me, @RequestBody BookingService.CreateRequest r) {
    me.requireRole("seeker");
    Booking b = bookings.create(me.id(), r);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("booking_id", b.getId()));
  }

  @PatchMapping("/{id}/respond")
  public Map<String, String> respond(@AuthenticationPrincipal AuthUser me, @PathVariable long id, @RequestBody BookingService.RespondRequest r) {
    me.requireRole("provider");
    return Map.of("message", bookings.respond(me.id(), id, r));
  }

  @PatchMapping("/{id}/complete")
  public Map<String, String> complete(@AuthenticationPrincipal AuthUser me, @PathVariable long id) {
    bookings.complete(me.id(), id);
    return Map.of("message", "Booking marked as completed.");
  }

  @PatchMapping("/{id}/cancel")
  public Map<String, String> cancel(@AuthenticationPrincipal AuthUser me, @PathVariable long id, @RequestBody(required = false) CancelRequest r) {
    me.requireRole("seeker");
    bookings.cancel(me.id(), id, r == null ? null : r.reason());
    return Map.of("message", "Booking cancelled. The provider has been told.");
  }

  @GetMapping("/mine")
  public Map<String, Object> mine(@AuthenticationPrincipal AuthUser me) {
    if (me.role() == null) throw com.worklink.error.ApiException.badRequest("Choose a role first.");
    return Map.of("bookings", bookings.mine(me.id(), me.role()));
  }

  @GetMapping("/notifications")
  public Map<String, Object> notifications(@AuthenticationPrincipal AuthUser me) {
    return Map.of("notifications", bookings.notificationsFor(me.id()));
  }
}
