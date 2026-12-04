package com.worklink.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.worklink.error.ApiException;
import com.worklink.model.User;
import com.worklink.repo.UserRepository;
import com.worklink.security.JwtService;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
  public record UserDto(Long id, String name, String email, String role, boolean hasPhone) {}
  public record AuthResponse(String token, UserDto user) {}
  public record LoginResult(boolean requiresCode, boolean emailSent, String message) {}

  private static final int CODE_EXPIRY_MINUTES = 10;
  private static final java.util.regex.Pattern PHONE = java.util.regex.Pattern.compile("^\\+?[0-9]{10,13}$");

  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final JwtService jwt;
  private final MailService mail;
  private final String googleClientId;
  private final SecureRandom random = new SecureRandom();

  public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, MailService mail,
                     @Value("${worklink.google-client-id}") String googleClientId) {
    this.users = users;
    this.encoder = encoder;
    this.jwt = jwt;
    this.mail = mail;
    this.googleClientId = googleClientId;
  }

  public static String normalizeEmail(String email) { return email == null ? "" : email.trim().toLowerCase(); }

  public static String cleanPhone(String phone) { return phone == null ? "" : phone.replaceAll("[\\s-]", ""); }

  public UserDto dto(User u) { return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getPhone() != null && !u.getPhone().isBlank()); }

  public AuthResponse respond(User u) { return new AuthResponse(jwt.issue(u.getId(), u.getRole()), dto(u)); }

  public AuthResponse signup(String name, String rawEmail, String password, String phone) {
    String email = normalizeEmail(rawEmail);
    if (name == null || name.isBlank() || email.isEmpty() || password == null || password.isEmpty()) {
      throw ApiException.badRequest("name, email, and password are required.");
    }
    String p = cleanPhone(phone);
    if (!PHONE.matcher(p).matches()) throw ApiException.badRequest("Please enter a valid phone number (10 to 13 digits).");
    if (password.length() < 6) throw ApiException.badRequest("Password must be at least 6 characters.");
    if (users.existsByEmail(email)) throw ApiException.conflict("An account with that email already exists.");

    User u = new User();
    u.setName(name.trim());
    u.setEmail(email);
    u.setPasswordHash(encoder.encode(password));
    u.setPhone(p);
    return respond(users.save(u)); // role stays null until /role is called
  }

  public boolean emailExists(String email) { return users.existsByEmail(normalizeEmail(email)); }

  /** Login step 1: check the password, then email a 6-digit code. */
  public LoginResult login(String rawEmail, String password) {
    String email = normalizeEmail(rawEmail);
    if (email.isEmpty() || password == null || password.isEmpty()) throw ApiException.badRequest("email and password are required.");
    User u = users.findByEmail(email).orElse(null);
    if (u == null || !encoder.matches(password, u.getPasswordHash())) throw ApiException.unauthorized("Invalid email or password.");

    String code = String.valueOf(100000 + random.nextInt(900000));
    u.setPendingCode(code);
    u.setPendingCodeExpires(LocalDateTime.now(ZoneOffset.UTC).plusMinutes(CODE_EXPIRY_MINUTES));
    users.save(u);

    boolean sent = mail.sendLoginCode(email, code);
    return new LoginResult(true, sent, sent
        ? "We sent a 6-digit code to " + email + ". It can take a minute; check your Spam folder too."
        : "Email isn't configured on this server, so check the terminal running the backend for your code.");
  }

  /** Login step 2: verify the code and issue the session token. */
  public AuthResponse verifyCode(String rawEmail, String code) {
    String email = normalizeEmail(rawEmail);
    if (email.isEmpty() || code == null || code.isBlank()) throw ApiException.badRequest("email and code are required.");
    User u = users.findByEmail(email).orElse(null);
    if (u == null || u.getPendingCode() == null) throw ApiException.badRequest("No login attempt in progress for this email. Please start over.");
    if (u.getPendingCodeExpires().isBefore(LocalDateTime.now(ZoneOffset.UTC))) throw ApiException.badRequest("This code has expired. Please log in again to get a new one.");
    if (!u.getPendingCode().equals(code.trim())) throw ApiException.badRequest("Incorrect code. Please check your email and try again.");
    u.setPendingCode(null);
    u.setPendingCodeExpires(null);
    return respond(users.save(u));
  }

  public AuthResponse setRole(long userId, String role, String phone) {
    if (!"seeker".equals(role) && !"provider".equals(role)) throw ApiException.badRequest("role must be 'seeker' or 'provider'.");
    User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found."));
    // Every account needs a phone number. Google sign-ups arrive without one, so ask here.
    if (u.getPhone() == null || u.getPhone().isBlank()) {
      String p = cleanPhone(phone);
      if (!PHONE.matcher(p).matches()) throw ApiException.badRequest("Phone number is required. Please enter a valid phone number (10 to 13 digits).");
      u.setPhone(p);
    }
    u.setRole(role);
    return respond(users.save(u));
  }

  public UserDto me(long userId) {
    return dto(users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found.")));
  }

  public boolean googleEnabled() { return googleClientId != null && !googleClientId.isBlank(); }

  public String googleClientId() { return googleClientId; }

  /** "Sign in with Google": the browser sends Google's ID token; we verify it and sign the person in. */
  public AuthResponse googleLogin(String credential) {
    if (!googleEnabled()) throw ApiException.badRequest("Google sign-in is not configured on this server.");
    try {
      GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
          .setAudience(Collections.singletonList(googleClientId)).build();
      GoogleIdToken token = verifier.verify(credential);
      if (token == null) throw ApiException.unauthorized("Google sign-in failed.");
      var payload = token.getPayload();
      if (!Boolean.TRUE.equals(payload.getEmailVerified())) throw ApiException.unauthorized("Your Google email is not verified.");
      String email = normalizeEmail(payload.getEmail());
      User u = users.findByEmail(email).orElseGet(() -> {
        User n = new User();
        Object nm = payload.get("name");
        n.setName(nm != null ? nm.toString() : email);
        n.setEmail(email);
        n.setPasswordHash(encoder.encode(UUID.randomUUID() + UUID.randomUUID().toString())); // never usable
        return users.save(n);
      });
      return respond(u);
    } catch (ApiException e) {
      throw e;
    } catch (Exception e) {
      throw ApiException.unauthorized("Google sign-in failed.");
    }
  }
}
