package com.worklink.web;

import com.worklink.service.QueryService;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {
  private final QueryService query;

  public AnalyticsController(QueryService query) { this.query = query; }

  @GetMapping
  public Map<String, Object> analytics() { return query.analytics(); }
}
