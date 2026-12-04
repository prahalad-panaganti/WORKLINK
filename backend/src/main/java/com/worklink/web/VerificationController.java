package com.worklink.web;

import com.worklink.model.ProviderEvidence;
import com.worklink.security.AdminGuard;
import com.worklink.security.AuthUser;
import com.worklink.service.FileStorageService;
import com.worklink.service.QueryService;
import com.worklink.service.VerificationService;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/verification")
public class VerificationController {
  private final VerificationService verification;
  private final QueryService query;
  private final AdminGuard admin;
  private final FileStorageService files;

  public VerificationController(VerificationService verification, QueryService query, AdminGuard admin, FileStorageService files) {
    this.verification = verification;
    this.query = query;
    this.admin = admin;
    this.files = files;
  }

  // ---- provider ----
  @GetMapping("/me")
  public Map<String, Object> me(@AuthenticationPrincipal AuthUser me) {
    me.requireRole("provider");
    return verification.myVerification(me.id());
  }

  @GetMapping("/quiz")
  public Map<String, Object> quiz(@AuthenticationPrincipal AuthUser me) {
    me.requireRole("provider");
    return verification.quizQuestions(me.id());
  }

  @PostMapping("/quiz")
  public Map<String, Object> submitQuiz(@AuthenticationPrincipal AuthUser me, @RequestBody VerificationService.QuizRequest r) {
    me.requireRole("provider");
    return verification.submitQuiz(me.id(), r);
  }

  @PostMapping("/submit")
  public Map<String, String> submit(@AuthenticationPrincipal AuthUser me, @RequestBody VerificationService.SubmitRequest r) {
    me.requireRole("provider");
    verification.submit(me.id(), r);
    return Map.of("message", "Evidence submitted. A reviewer will check it and you'll be notified.");
  }

  // ---- admin (x-admin-key header) ----
  @GetMapping("/admin/list")
  public Map<String, Object> adminList(@RequestHeader(value = "x-admin-key", required = false) String key,
                                       @RequestParam(defaultValue = "submitted") String status,
                                       @RequestParam(defaultValue = "") String q) {
    admin.check(key);
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("providers", query.adminVerificationList(status, q));
    m.put("counts", query.adminVerificationCounts());
    return m;
  }

  @GetMapping("/admin/provider/{id}")
  public Map<String, Object> adminProvider(@RequestHeader(value = "x-admin-key", required = false) String key, @PathVariable long id) {
    admin.check(key);
    return verification.adminProviderDetail(id, query);
  }

  @GetMapping("/admin/file/{evidenceId}")
  public ResponseEntity<Resource> adminFile(@RequestHeader(value = "x-admin-key", required = false) String key, @PathVariable long evidenceId) throws Exception {
    admin.check(key);
    ProviderEvidence e = verification.evidenceFile(evidenceId);
    Path path = files.resolve(e.getKind(), e.getFileName());
    if (!Files.exists(path)) throw com.worklink.error.ApiException.notFound("File missing.");
    String name = path.getFileName().toString();
    MediaType type = name.endsWith(".pdf") ? MediaType.APPLICATION_PDF
        : name.endsWith(".png") ? MediaType.IMAGE_PNG
        : name.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
    return ResponseEntity.ok().contentType(type).cacheControl(CacheControl.noStore()).body(new FileSystemResource(path));
  }

  @PostMapping("/admin/decision")
  public Map<String, String> decision(@RequestHeader(value = "x-admin-key", required = false) String key, @RequestBody VerificationService.DecisionRequest r) {
    admin.check(key);
    return Map.of("message", verification.decide(r));
  }
}
