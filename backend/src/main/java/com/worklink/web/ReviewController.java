package com.worklink.web;

import com.worklink.security.AuthUser;
import com.worklink.service.QueryService;
import com.worklink.service.ReviewService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {
  private final ReviewService reviews;
  private final QueryService query;

  public ReviewController(ReviewService reviews, QueryService query) {
    this.reviews = reviews;
    this.query = query;
  }

  @PostMapping
  public ResponseEntity<Map<String, String>> review(@AuthenticationPrincipal AuthUser me, @RequestBody ReviewService.ReviewRequest r) {
    me.requireRole("seeker");
    reviews.reviewProvider(me.id(), r);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Review submitted."));
  }

  @PostMapping("/seeker")
  public ResponseEntity<Map<String, String>> reviewSeeker(@AuthenticationPrincipal AuthUser me, @RequestBody ReviewService.ReviewRequest r) {
    me.requireRole("provider");
    reviews.reviewSeeker(me.id(), r);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Thanks! Your rating of the customer was saved."));
  }

  @GetMapping("/provider/{id}")
  public Map<String, Object> forProvider(@PathVariable long id) { return Map.of("reviews", query.reviewsForProvider(id)); }
}
