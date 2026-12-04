package com.worklink.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "providers")
@Getter
@Setter
@NoArgsConstructor
public class Provider {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, unique = true)
  private Long userId;

  @Column(nullable = false)
  private String serviceType;

  @Column(length = 2000)
  private String bio;

  @Column(nullable = false)
  private double pricePerHour;

  @Column(nullable = false)
  private String location;

  private int experienceYears;

  @Column(length = 2000000)
  private String photoUrl;

  @Column(name = "is_available", nullable = false)
  private boolean available = true;

  private double avgRating;
  private int ratingCount;

  // ---- verification ----
  private String verificationType;                       // independent | professional
  @Column(nullable = false)
  private String verificationStatus = "unverified";      // unverified | submitted | approved | rejected
  @Column(length = 1000)
  private String skills;                                 // '|' separated
  private String certificateIssuer;
  private String referenceName;
  private String referencePhone;
  private Integer quizScore;
  private boolean quizPassed;
  private int quizAttempts;
  private LocalDateTime quizLastAt;
  @Column(length = 500)
  private String reviewNote;
  private LocalDateTime submittedAt;
  private LocalDateTime verifiedAt;

  @Column(nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @PrePersist
  void onCreate() { if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC); }
}
