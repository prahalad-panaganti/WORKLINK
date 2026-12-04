package com.worklink.service;

import com.worklink.model.Notification;
import com.worklink.repo.NotificationRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
  private final NotificationRepository repo;

  public NotificationService(NotificationRepository repo) { this.repo = repo; }

  public void notify(Long userId, Long bookingId, String message) {
    Notification n = new Notification();
    n.setUserId(userId);
    n.setBookingId(bookingId);
    n.setMessage(message);
    repo.save(n);
  }
}
