package com.worklink.repo;

import com.worklink.model.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {
  List<Booking> findByStatusAndWarningSentFalseAndRequestedAtLessThanEqual(String status, LocalDateTime cutoff);
  List<Booking> findByStatusAndRequestedAtLessThanEqual(String status, LocalDateTime cutoff);
  long countByProviderIdAndStatus(Long providerId, String status);
}
