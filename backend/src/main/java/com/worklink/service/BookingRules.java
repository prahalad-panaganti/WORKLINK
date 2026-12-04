package com.worklink.service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

public final class BookingRules {
  private BookingRules() {}

  public static String bookingCode(long id) { return String.format("WL-%06d", id); }

  public static String complaintCode(long id) { return String.format("C-%05d", id); }

  /**
   * Can the customer still cancel?
   *  pending  -> yes (provider has not answered yet)
   *  accepted -> yes, until the arrival time the provider promised (accepted time + ETA minutes)
   *  else     -> no
   */
  public static Map<String, Object> cancelState(String status, Instant respondedAt, Integer etaMinutes) {
    Map<String, Object> m = new LinkedHashMap<>();
    if ("pending".equals(status)) {
      m.put("can_cancel", true);
      m.put("cancel_until", null);
    } else if ("accepted".equals(status) && respondedAt != null && etaMinutes != null && etaMinutes > 0) {
      Instant deadline = respondedAt.plusSeconds(etaMinutes * 60L);
      m.put("can_cancel", !Instant.now().isAfter(deadline));
      m.put("cancel_until", deadline.toString());
    } else {
      m.put("can_cancel", false);
      m.put("cancel_until", null);
    }
    return m;
  }
}
