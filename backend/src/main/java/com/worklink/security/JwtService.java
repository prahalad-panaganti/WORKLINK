package com.worklink.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
  private final SecretKey key;

  public JwtService(@Value("${worklink.jwt-secret}") String secret) throws Exception {
    // Hash the configured secret so any length works (HS256 needs 32+ bytes).
    byte[] digest = MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
    this.key = Keys.hmacShaKeyFor(digest);
  }

  public String issue(long userId, String role) {
    var b = Jwts.builder().subject(String.valueOf(userId))
        .issuedAt(new Date())
        .expiration(new Date(System.currentTimeMillis() + 7L * 24 * 3600 * 1000));
    if (role != null) b.claim("role", role);
    return b.signWith(key).compact();
  }

  /** Returns null when the token is missing, expired or tampered with. */
  public AuthUser parse(String token) {
    try {
      Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
      return new AuthUser(Long.parseLong(c.getSubject()), c.get("role", String.class));
    } catch (Exception e) {
      return null;
    }
  }
}
