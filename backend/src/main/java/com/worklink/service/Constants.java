package com.worklink.service;

/** Shared timing config for the booking response window (used by the API messages and the scheduler). */
public final class Constants {
  private Constants() {}

  /** provider must accept/reject within this long */
  public static final int RESPONSE_WINDOW_MINUTES = 5;
  /** halfway point -- send a "please respond" nudge */
  public static final double WARNING_THRESHOLD_MINUTES = 2.5;
}
