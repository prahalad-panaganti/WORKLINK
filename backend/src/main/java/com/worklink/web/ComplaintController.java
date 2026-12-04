package com.worklink.web;

import com.worklink.model.Complaint;
import com.worklink.security.AdminGuard;
import com.worklink.security.AuthUser;
import com.worklink.service.BookingRules;
import com.worklink.service.ComplaintService;
import com.worklink.service.QueryService;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {
  private final ComplaintService complaints;
  private final QueryService query;
  private final AdminGuard admin;

  public ComplaintController(ComplaintService complaints, QueryService query, AdminGuard admin) {
    this.complaints = complaints;
    this.query = query;
    this.admin = admin;
  }

  @GetMapping("/options")
  public Map<String, Object> options(@AuthenticationPrincipal AuthUser me) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("categories", me.role() == null ? java.util.List.of() : ComplaintService.CATEGORIES.get(me.role()));
    m.put("cancel_reasons", ComplaintService.CANCEL_REASONS);
    return m;
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> file(@AuthenticationPrincipal AuthUser me, @RequestBody ComplaintService.ComplaintRequest r) {
    Complaint c = complaints.file(me.id(), me.role(), r);
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("message", "Your complaint was submitted. Our team will review it.");
    m.put("complaint_id", c.getId());
    m.put("ref", BookingRules.complaintCode(c.getId()));
    return ResponseEntity.status(HttpStatus.CREATED).body(m);
  }

  // ---- admin (x-admin-key header) ----
  @GetMapping("/admin/list")
  public Map<String, Object> adminList(@RequestHeader(value = "x-admin-key", required = false) String key,
                                       @RequestParam(defaultValue = "open") String status,
                                       @RequestParam(defaultValue = "") String q) {
    admin.check(key);
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("complaints", query.adminComplaints(status, q));
    m.put("counts", query.adminComplaintCounts());
    return m;
  }

  @PostMapping("/admin/{id}/decision")
  public Map<String, String> decision(@RequestHeader(value = "x-admin-key", required = false) String key,
                                      @PathVariable long id, @RequestBody ComplaintService.DecisionRequest r) {
    admin.check(key);
    complaints.decide(id, r);
    return Map.of("message", "Complaint updated and the complainant was notified.");
  }
}
