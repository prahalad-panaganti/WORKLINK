package com.worklink.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Delivers the 6-digit login code to the person's inbox (works on any phone or computer).
 *
 * Order of preference:
 *   1. Brevo email API (HTTPS)  -- works on Render's free plan.   Needs BREVO_API_KEY + MAIL_FROM
 *   2. Gmail SMTP               -- works on your own PC only.     Needs EMAIL_USER + EMAIL_APP_PASSWORD
 *   3. Nothing configured       -- the code is printed in the server log (development only).
 */
@Service
public class MailService {
  private static final Logger log = LoggerFactory.getLogger(MailService.class);

  private final JavaMailSender smtp;
  private final String smtpFrom;
  private final String brevoKey;
  private final String fromEmail;
  private final String fromName;
  private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
  private final ObjectMapper json = new ObjectMapper();

  public MailService(JavaMailSender smtp,
                     @Value("${spring.mail.username:}") String smtpFrom,
                     @Value("${worklink.brevo-api-key:}") String brevoKey,
                     @Value("${worklink.mail-from:}") String fromEmail,
                     @Value("${worklink.mail-from-name:WorkLink}") String fromName) {
    this.smtp = smtp;
    this.smtpFrom = smtpFrom;
    this.brevoKey = brevoKey;
    this.fromEmail = fromEmail;
    this.fromName = fromName;
  }

  /** @return true if a real email was handed to the mail provider */
  public boolean sendLoginCode(String to, String code) {
    if (!brevoKey.isBlank() && !fromEmail.isBlank()) return viaBrevo(to, code);
    if (smtpFrom != null && !smtpFrom.isBlank()) return viaSmtp(to, code);
    log.info("\n[mailer] No email service configured -- not sending a real email.\n[mailer] Login code for {}: {}\n", to, code);
    return false;
  }

  private boolean viaBrevo(String to, String code) {
    try {
      String html = "<div style=\"font-family:Arial,sans-serif;max-width:420px\">"
          + "<h2 style=\"color:#1F3A52\">WorkLink</h2>"
          + "<p>Your login code is:</p>"
          + "<p style=\"font-size:32px;letter-spacing:6px;font-weight:bold\">" + code + "</p>"
          + "<p>It expires in 10 minutes. If you didn't try to log in, you can ignore this email.</p></div>";
      Map<String, Object> body = Map.of(
          "sender", Map.of("name", fromName, "email", fromEmail),
          "to", List.of(Map.of("email", to)),
          "subject", "Your WorkLink verification code: " + code,
          "htmlContent", html,
          "textContent", "Your WorkLink login code is " + code + ". It expires in 10 minutes.");

      HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.brevo.com/v3/smtp/email"))
          .timeout(Duration.ofSeconds(15))
          .header("accept", "application/json")
          .header("content-type", "application/json")
          .header("api-key", brevoKey)
          .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
          .build();
      HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
      if (res.statusCode() / 100 == 2) return true;

      log.error("[mailer] Brevo rejected the email ({}): {}", res.statusCode(), res.body());
    } catch (Exception e) {
      log.error("[mailer] Brevo request failed: {}", e.getMessage());
    }
    log.info("[mailer] Login code for {}: {}", to, code);   // fallback so the owner can still log in
    return false;
  }

  private boolean viaSmtp(String to, String code) {
    try {
      SimpleMailMessage m = new SimpleMailMessage();
      m.setFrom(smtpFrom);
      m.setTo(to);
      m.setSubject("Your WorkLink verification code: " + code);
      m.setText("Your WorkLink login code is " + code + ". It expires in 10 minutes. "
          + "If you didn't try to log in, you can ignore this email.");
      smtp.send(m);
      return true;
    } catch (Exception e) {
      log.error("[mailer] Failed to send email: {}", e.getMessage());
      log.info("[mailer] Login code for {}: {}", to, code);
      return false;
    }
  }
}
