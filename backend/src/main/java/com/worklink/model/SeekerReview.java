package com.worklink.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "seeker_reviews")
@Getter
@Setter
@NoArgsConstructor
public class SeekerReview {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, unique = true)
  private Long bookingId;

  @Column(nullable = false)
  private Long seekerId;

  @Column(nullable = false)
  private Long providerId;

  @Column(nullable = false)
  private int rating;

  @Column(length = 1000)
  private String comment;

  @Column(nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @PrePersist
  void onCreate() { if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC); }
}
