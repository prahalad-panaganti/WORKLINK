package com.worklink.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "complaints")
@Getter
@Setter
@NoArgsConstructor
public class Complaint {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private Long bookingId;

  @Column(nullable = false)
  private Long complainantId;

  @Column(nullable = false)
  private String complainantRole;

  @Column(nullable = false)
  private Long againstUserId;

  @Column(nullable = false)
  private String category;

  @Column(nullable = false, length = 1000)
  private String description;

  /** open | under_review | resolved | dismissed */
  @Column(nullable = false)
  private String status = "open";

  @Column(length = 500)
  private String adminNote;

  private LocalDateTime resolvedAt;

  @Column(nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @PrePersist
  void onCreate() { if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC); }
}
