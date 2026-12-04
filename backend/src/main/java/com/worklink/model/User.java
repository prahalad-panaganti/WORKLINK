package com.worklink.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String name;

  @Column(nullable = false, unique = true)
  private String email;

  @Column(nullable = false)
  private String passwordHash;

  /** null until the person picks "seeker" or "provider" after signing up. */
  private String role;

  private String phone;

  @Column(length = 2000000)
  private String profilePhoto;

  private boolean emailVerified;
  private boolean phoneVerified;

  private String pendingCode;
  private LocalDateTime pendingCodeExpires;

  @Column(nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @PrePersist
  void onCreate() { if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC); }
}
