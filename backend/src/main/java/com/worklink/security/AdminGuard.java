package com.worklink.security;

import com.worklink.error.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Admin endpoints are protected by the ADMIN_KEY env var, sent in the x-admin-key header. */
@Component
public class AdminGuard {
  private final String adminKey;

  public AdminGuard(@Value("${worklink.admin-key}") String adminKey) { this.adminKey = adminKey == null ? "" : adminKey.trim(); }
    
  public void check(String provided) {
    if (adminKey == null || adminKey.isBlank()) {
      throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Admin review is disabled. Set ADMIN_KEY on the server.");
    }
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] a = md.digest((provided == null ? "" : provided.trim()).getBytes(StandardCharsets.UTF_8));
      byte[] b = md.digest(adminKey.getBytes(StandardCharsets.UTF_8));
      if (!MessageDigest.isEqual(a, b)) throw ApiException.unauthorized("Wrong admin key.");
    } catch (java.security.NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
