package com.worklink.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
public class Booking {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private Long seekerId;

  @Column(nullable = false)
  private Long providerId;

  @Column(nullable = false)
  private String serviceType;

  private String seekerLocation;

  /** Wall-clock time the customer picked, e.g. "2026-12-05 10:00:00". */
  private String scheduledFor;

  /** pending | accepted | rejected | auto_rejected | completed | cancelled */
  @Column(nullable = false)
  private String status = "pending";

  private boolean warningSent;
  private Integer etaMinutes;

  @Column(nullable = false, updatable = false)
  private LocalDateTime requestedAt;

  private LocalDateTime respondedAt;
  private LocalDateTime completedAt;
  private LocalDateTime cancelledAt;
  private String cancelledBy;
  private String cancelReason;

  @PrePersist
  void onCreate() { if (requestedAt == null) requestedAt = LocalDateTime.now(ZoneOffset.UTC); }
}
