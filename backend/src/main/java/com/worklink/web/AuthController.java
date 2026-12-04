package com.worklink.web;

import com.worklink.security.AuthUser;
import com.worklink.service.AuthService;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  public record SignupRequest(String name, String email, String password, String phone) {}
  public record EmailRequest(String email) {}
  public record LoginRequest(String email, String password) {}
  public record CodeRequest(String email, String code) {}
  public record RoleRequest(String role, String phone) {}
  public record GoogleRequest(String credential) {}

  private final AuthService auth;

  public AuthController(AuthService auth) { this.auth = auth; }

  @PostMapping("/signup")
  public ResponseEntity<AuthService.AuthResponse> signup(@RequestBody SignupRequest r) {
    return ResponseEntity.status(HttpStatus.CREATED).body(auth.signup(r.name(), r.email(), r.password(), r.phone()));
  }

  @PostMapping("/check-email")
  public Map<String, Boolean> checkEmail(@RequestBody EmailRequest r) { return Map.of("exists", auth.emailExists(r.email())); }

  @PostMapping("/login")
  public AuthService.LoginResult login(@RequestBody LoginRequest r) { return auth.login(r.email(), r.password()); }

  @PostMapping("/verify-code")
  public AuthService.AuthResponse verifyCode(@RequestBody CodeRequest r) { return auth.verifyCode(r.email(), r.code()); }

  @PatchMapping("/role")
  public AuthService.AuthResponse role(@AuthenticationPrincipal AuthUser me, @RequestBody RoleRequest r) {
    return auth.setRole(me.id(), r.role(), r.phone());
  }

  @GetMapping("/me")
  public Map<String, Object> me(@AuthenticationPrincipal AuthUser me) { return Map.of("user", auth.me(me.id())); }

  @GetMapping("/google-status")
  public Map<String, Object> googleStatus() {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("enabled", auth.googleEnabled());
    m.put("client_id", auth.googleEnabled() ? auth.googleClientId() : null);
    return m;
  }

  @PostMapping("/google")
  public AuthService.AuthResponse google(@RequestBody GoogleRequest r) { return auth.googleLogin(r.credential()); }
}
