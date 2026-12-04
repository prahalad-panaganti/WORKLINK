package com.worklink.security;

import com.worklink.error.ApiException;

/** The logged-in caller, rebuilt from the JWT on every request. */
public record AuthUser(long id, String role) {
  public AuthUser requireRole(String expected) {
    if (!expected.equals(role)) throw ApiException.forbidden("Only " + expected + "s can do this.");
    return this;
  }
}
