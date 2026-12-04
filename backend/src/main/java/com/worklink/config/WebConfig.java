package com.worklink.config;

import java.io.IOException;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

@Configuration
public class WebConfig implements WebMvcConfigurer {
  private final String uploadDir;

  public WebConfig(@Value("${worklink.upload-dir}") String uploadDir) { this.uploadDir = uploadDir; }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    // Approved work-sample photos are public.
    String workDir = Path.of(uploadDir, "uploads", "work").toAbsolutePath().toUri().toString();
    if (!workDir.endsWith("/")) workDir += "/";
    registry.addResourceHandler("/uploads/work/**").addResourceLocations(workDir);

    // Serve the built Angular app; unknown paths fall back to index.html so Angular routes work on refresh.
    registry.addResourceHandler("/**")
        .addResourceLocations("classpath:/static/")
        .resourceChain(true)
        .addResolver(new PathResourceResolver() {
          @Override
          protected Resource getResource(String resourcePath, Resource location) throws IOException {
            Resource requested = location.createRelative(resourcePath);
            if (requested.exists() && requested.isReadable()) return requested;
            if (resourcePath.startsWith("api/") || resourcePath.startsWith("uploads/")) return null;
            Resource index = new ClassPathResource("/static/index.html");
            return index.exists() ? index : null;
          }
        });
  }
}
