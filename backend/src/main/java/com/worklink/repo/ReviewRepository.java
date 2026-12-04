package com.worklink.repo;

import com.worklink.model.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {
  boolean existsByBookingId(Long bookingId);
  long countByProviderId(Long providerId);
  @Query("select avg(r.rating) from Review r where r.providerId = :pid")
  Double averageRating(@Param("pid") Long providerId);
}
