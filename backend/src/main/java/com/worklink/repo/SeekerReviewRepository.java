package com.worklink.repo;

import com.worklink.model.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SeekerReviewRepository extends JpaRepository<SeekerReview, Long> {
  boolean existsByBookingId(Long bookingId);
}
