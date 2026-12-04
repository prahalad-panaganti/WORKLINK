package com.worklink.web;

import com.worklink.security.AuthUser;
import com.worklink.service.ProviderService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/providers")
public class ProviderController {
  public record AvailabilityRequest(Boolean isAvailable) {}

  private final ProviderService providers;

  public ProviderController(ProviderService providers) { this.providers = providers; }

  @PostMapping("/profile")
  public ResponseEntity<Map<String, String>> saveProfile(@AuthenticationPrincipal AuthUser me, @RequestBody ProviderService.ProfileRequest r) {
    me.requireRole("provider");
    boolean created = providers.saveProfile(me.id(), r);
    return ResponseEntity.status(created ? HttpStatus.CREATED : HttpStatus.OK)
        .body(Map.of("message", created ? "Provider profile created." : "Provider profile updated."));
  }

  @GetMapping("/me")
  public Map<String, Object> mine(@AuthenticationPrincipal AuthUser me) {
    me.requireRole("provider");
    return providers.mine(me.id());
  }

  @PatchMapping("/availability")
  public Map<String, Object> availability(@AuthenticationPrincipal AuthUser me, @RequestBody AvailabilityRequest r) {
    me.requireRole("provider");
    if (r.isAvailable() == null) throw com.worklink.error.ApiException.badRequest("is_available must be true or false.");
    providers.setAvailability(me.id(), r.isAvailable());
    return Map.of("is_available", r.isAvailable());
  }

  @GetMapping
  public Map<String, Object> list(@RequestParam(name = "service_type", required = false) String serviceType,
                                  @RequestParam(required = false) String location) {
    List<Map<String, Object>> list = providers.catalog(serviceType, location);
    return Map.of("providers", list);
  }

  @GetMapping("/{id}")
  public Map<String, Object> detail(@PathVariable long id, @AuthenticationPrincipal AuthUser me) {
    return Map.of("provider", providers.detail(id, me == null ? null : me.id()));
  }
}
