package com.worklink;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class WorkLinkApplication {
  public static void main(String[] args) {
    // All timestamps are stored and served in UTC (same as the old SQLite datetime('now')).
    TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    SpringApplication.run(WorkLinkApplication.class, args);
  }
}
