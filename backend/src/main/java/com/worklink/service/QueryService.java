package com.worklink.service;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Read-only reporting queries that join several tables. Kept as plain SQL on purpose:
 * the result rows keep the exact snake_case shape the Angular app expects.
 */
@Service
public class QueryService {
  private final NamedParameterJdbcTemplate jdbc;

  public QueryService(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

  /** H2 returns upper-case column labels; the API contract is lower-case snake_case. */
  public List<Map<String, Object>> rows(String sql, Map<String, Object> params) {
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> raw : jdbc.queryForList(sql, new MapSqlParameterSource(params))) {
      Map<String, Object> row = new LinkedHashMap<>();
      raw.forEach((k, v) -> row.put(k.toLowerCase(), v));
      out.add(row);
    }
    return out;
  }

  public Map<String, Object> one(String sql, Map<String, Object> params) {
    List<Map<String, Object>> r = rows(sql, params);
    return r.isEmpty() ? null : r.get(0);
  }

  public static Timestamp ts(java.time.LocalDateTime t) { return Timestamp.valueOf(t); }

  public static String like(String s) { return "%" + s.toLowerCase() + "%"; }

  // ------------------------------------------------------------------ catalog / providers

  public List<Map<String, Object>> catalog(String serviceType, String location) {
    StringBuilder sql = new StringBuilder("""
        SELECT p.id, p.service_type, p.bio, p.price_per_hour, p.location, p.experience_years, p.photo_url,
               p.is_available, p.avg_rating, p.rating_count, u.name, u.id AS user_id, u.phone,
               p.verification_type, p.verification_status,
               (SELECT COUNT(*) FROM bookings b WHERE b.provider_id = p.id AND b.status = 'completed') AS completed_jobs
        FROM providers p JOIN users u ON u.id = p.user_id
        WHERE p.verification_status = 'approved'
        """);
    Map<String, Object> params = new LinkedHashMap<>();
    if (serviceType != null && !serviceType.isBlank()) { sql.append(" AND LOWER(p.service_type) LIKE :st"); params.put("st", like(serviceType)); }
    if (location != null && !location.isBlank()) { sql.append(" AND LOWER(p.location) LIKE :loc"); params.put("loc", like(location)); }
    sql.append(" ORDER BY p.avg_rating DESC, p.rating_count DESC");
    return rows(sql.toString(), params);
  }

  public Map<String, Object> providerWithUser(Long providerId) {
    return one("""
        SELECT p.*, u.name, u.phone FROM providers p JOIN users u ON u.id = p.user_id WHERE p.id = :id
        """, Map.of("id", providerId));
  }

  public Map<String, Object> providerByUser(Long userId) {
    return one("SELECT p.*, u.phone FROM providers p JOIN users u ON u.id = p.user_id WHERE p.user_id = :uid", Map.of("uid", userId));
  }

  public long repeatCustomers(Long providerId) {
    Object n = one("""
        SELECT COUNT(*) AS n FROM (
          SELECT seeker_id FROM bookings WHERE provider_id = :pid AND status = 'completed'
          GROUP BY seeker_id HAVING COUNT(*) > 1) t
        """, Map.of("pid", providerId)).get("n");
    return ((Number) n).longValue();
  }

  public List<Map<String, Object>> reviewsForProvider(Long providerId) {
    return rows("""
        SELECT r.rating, r.comment, r.created_at, u.name AS seeker_name
        FROM reviews r JOIN users u ON u.id = r.seeker_id
        WHERE r.provider_id = :pid ORDER BY r.created_at DESC, r.id DESC
        """, Map.of("pid", providerId));
  }

  // ------------------------------------------------------------------ bookings

  private static final String BOOKING_COMMON = """
      b.*,
      (SELECT rating  FROM reviews        WHERE booking_id = b.id) AS review_rating,
      (SELECT comment FROM reviews        WHERE booking_id = b.id) AS review_comment,
      (SELECT rating  FROM seeker_reviews WHERE booking_id = b.id) AS seeker_rating,
      (SELECT comment FROM seeker_reviews WHERE booking_id = b.id) AS seeker_rating_comment,
      (SELECT id          FROM complaints WHERE booking_id = b.id AND complainant_id = :uid) AS my_complaint_id,
      (SELECT status      FROM complaints WHERE booking_id = b.id AND complainant_id = :uid) AS my_complaint_status,
      (SELECT category    FROM complaints WHERE booking_id = b.id AND complainant_id = :uid) AS my_complaint_category,
      (SELECT admin_note  FROM complaints WHERE booking_id = b.id AND complainant_id = :uid) AS my_complaint_note
      """;

  public List<Map<String, Object>> myBookingsAsSeeker(Long userId) {
    return rows("SELECT " + BOOKING_COMMON + """
        , p.price_per_hour, u.name AS provider_name
        FROM bookings b JOIN providers p ON p.id = b.provider_id JOIN users u ON u.id = p.user_id
        WHERE b.seeker_id = :uid ORDER BY b.requested_at DESC, b.id DESC
        """, Map.of("uid", userId));
  }

  public List<Map<String, Object>> myBookingsAsProvider(Long userId) {
    return rows("SELECT " + BOOKING_COMMON + """
        , u.name AS seeker_name, u.phone AS seeker_phone,
          (SELECT ROUND(AVG(rating), 1) FROM seeker_reviews WHERE seeker_id = b.seeker_id) AS seeker_avg_rating,
          (SELECT COUNT(*)              FROM seeker_reviews WHERE seeker_id = b.seeker_id) AS seeker_rating_count,
          pu.name AS provider_name
        FROM bookings b JOIN providers p ON p.id = b.provider_id
        JOIN users u ON u.id = b.seeker_id JOIN users pu ON pu.id = p.user_id
        WHERE p.user_id = :uid ORDER BY b.requested_at DESC, b.id DESC
        """, Map.of("uid", userId));
  }

  // ------------------------------------------------------------------ analytics

  public Map<String, Object> analytics() {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("popularServices", rows("SELECT service_type, COUNT(*) AS bookings FROM bookings GROUP BY service_type ORDER BY bookings DESC LIMIT 5", Map.of()));
    out.put("topProviders", rows("""
        SELECT u.name, p.service_type, p.avg_rating, p.rating_count
        FROM providers p JOIN users u ON u.id = p.user_id
        WHERE p.rating_count > 0 AND p.verification_status = 'approved'
        ORDER BY p.avg_rating DESC, p.rating_count DESC LIMIT 5
        """, Map.of()));
    out.put("satisfaction", one("""
        SELECT (SELECT COUNT(*) FROM bookings) AS total_bookings,
               (SELECT COUNT(*) FROM bookings WHERE status = 'completed') AS completed,
               (SELECT COUNT(*) FROM bookings WHERE status IN ('rejected','auto_rejected')) AS declined,
               (SELECT ROUND(AVG(rating), 2) FROM reviews) AS avg_rating_overall
        """, Map.of()));
    return out;
  }

  // ------------------------------------------------------------------ admin

  public List<Map<String, Object>> adminVerificationList(String status, String q) {
    StringBuilder sql = new StringBuilder("""
        SELECT p.id, u.name, p.service_type, p.location, p.verification_type, p.verification_status,
               p.submitted_at, p.verified_at
        FROM providers p JOIN users u ON u.id = p.user_id
        WHERE p.verification_status <> 'unverified'
        """);
    Map<String, Object> params = new LinkedHashMap<>();
    if (!"all".equals(status)) { sql.append(" AND p.verification_status = :status"); params.put("status", status); }
    if (q != null && !q.isBlank()) {
      sql.append(" AND (LOWER(u.name) LIKE :q OR LOWER(p.service_type) LIKE :q OR LOWER(p.location) LIKE :q)");
      params.put("q", like(q));
    }
    sql.append(" ORDER BY p.submitted_at DESC");
    return rows(sql.toString(), params);
  }

  public Map<String, Long> adminVerificationCounts() {
    Map<String, Long> counts = new LinkedHashMap<>();
    rows("SELECT verification_status AS s, COUNT(*) AS n FROM providers WHERE verification_status <> 'unverified' GROUP BY verification_status", Map.of())
        .forEach((r) -> counts.put((String) r.get("s"), ((Number) r.get("n")).longValue()));
    return counts;
  }

  public Map<String, Object> adminProvider(Long id) {
    return one("""
        SELECT p.id, u.name, u.phone, p.service_type, p.location, p.experience_years, p.verification_type,
               p.verification_status, p.skills, p.certificate_issuer, p.reference_name, p.reference_phone,
               p.quiz_score, p.quiz_passed, p.review_note, p.submitted_at, p.verified_at
        FROM providers p JOIN users u ON u.id = p.user_id WHERE p.id = :id
        """, Map.of("id", id));
  }

  public List<Map<String, Object>> adminComplaints(String status, String q) {
    StringBuilder sql = new StringBuilder("""
        SELECT c.*, b.service_type, b.status AS booking_status, b.scheduled_for, b.seeker_location,
               b.completed_at, b.cancelled_at, b.cancel_reason,
               su.id AS seeker_user_id, su.name AS seeker_name, su.phone AS seeker_phone,
               p.id AS provider_id, pu.name AS provider_name, pu.phone AS provider_phone,
               p.verification_status AS provider_verification,
               au.name AS against_name,
               (SELECT COUNT(*) FROM complaints x WHERE x.against_user_id = c.against_user_id) AS against_total,
               (SELECT rating FROM reviews WHERE booking_id = b.id) AS customer_rating,
               (SELECT rating FROM seeker_reviews WHERE booking_id = b.id) AS provider_rating
        FROM complaints c
        JOIN bookings b ON b.id = c.booking_id
        JOIN users su ON su.id = b.seeker_id
        JOIN providers p ON p.id = b.provider_id
        JOIN users pu ON pu.id = p.user_id
        JOIN users au ON au.id = c.against_user_id
        WHERE 1 = 1
        """);
    Map<String, Object> params = new LinkedHashMap<>();
    if (!"all".equals(status)) { sql.append(" AND c.status = :status"); params.put("status", status); }
    if (q != null && !q.isBlank()) {
      sql.append(" AND (LOWER(su.name) LIKE :q OR LOWER(pu.name) LIKE :q OR LOWER(c.category) LIKE :q OR LOWER(c.description) LIKE :q)");
      params.put("q", like(q));
    }
    sql.append(" ORDER BY c.created_at DESC LIMIT 200");
    List<Map<String, Object>> list = rows(sql.toString(), params);
    for (Map<String, Object> c : list) {
      c.put("ref", BookingRules.complaintCode(((Number) c.get("id")).longValue()));
      c.put("booking_code", BookingRules.bookingCode(((Number) c.get("booking_id")).longValue()));
      // the other side's complaint on the same booking (if any), so the admin sees both stories
      c.put("counter", one("SELECT category, description, status FROM complaints WHERE booking_id = :b AND id <> :id",
          Map.of("b", c.get("booking_id"), "id", c.get("id"))));
    }
    return list;
  }

  public Map<String, Long> adminComplaintCounts() {
    Map<String, Long> counts = new LinkedHashMap<>();
    rows("SELECT status AS s, COUNT(*) AS n FROM complaints GROUP BY status", Map.of())
        .forEach((r) -> counts.put((String) r.get("s"), ((Number) r.get("n")).longValue()));
    return counts;
  }
}
