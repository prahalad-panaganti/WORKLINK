package com.worklink.scheduler;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Render's free plan puts a web service to sleep after ~15 minutes without incoming traffic, and the next
 * visitor then sees Render's "waking up" page. This job requests the app's own public URL every 10 minutes so
 * the service never goes idle. Render sets RENDER_EXTERNAL_URL automatically; locally it is empty, so nothing runs.
 * Turn it off with KEEP_ALIVE=false.
 */
@Component
public class KeepAliveScheduler {
  private static final Logger log = LoggerFactory.getLogger(KeepAliveScheduler.class);

  private final String baseUrl;
  private final boolean enabled;
  private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

  public KeepAliveScheduler(@Value("${worklink.keep-alive-url:}") String baseUrl,
                            @Value("${worklink.keep-alive:true}") boolean enabled) {
    this.baseUrl = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");
    this.enabled = enabled;
    if (enabled && !this.baseUrl.isEmpty()) log.info("Keep-alive ping enabled for {}", this.baseUrl);
  }

  @Scheduled(fixedDelay = 600_000, initialDelay = 120_000)   // every 10 min
  public void ping() {
    if (!enabled || baseUrl.isEmpty()) return;
    try {
      HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/api/health"))
          .timeout(Duration.ofSeconds(20)).GET().build();
      HttpResponse<Void> res = client.send(req, HttpResponse.BodyHandlers.discarding());
      log.debug("Keep-alive ping -> HTTP {}", res.statusCode());
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    } catch (Exception e) {
      log.debug("Keep-alive ping failed: {}", e.toString());
    }
  }
}
