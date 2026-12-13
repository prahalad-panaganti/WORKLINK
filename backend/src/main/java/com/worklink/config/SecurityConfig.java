package com.worklink.config;

import com.worklink.security.JwtAuthFilter;
import com.worklink.security.JwtService;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

  @Bean
  public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(10); }

  @Bean
  public SecurityFilterChain filterChain(HttpSecurity http, JwtService jwt) throws Exception {
    http
        .csrf(AbstractHttpConfigurer::disable)           // stateless JWT API, no cookies
        .cors(Customizer.withDefaults())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a
            .requestMatchers("/api/health").permitAll()
            .requestMatchers("/api/auth/signup", "/api/auth/check-email", "/api/auth/login",
                "/api/auth/verify-code", "/api/auth/google", "/api/auth/google-status").permitAll()
            .requestMatchers(HttpMethod.GET, "/api/providers/me").authenticated()
            .requestMatchers(HttpMethod.GET, "/api/providers", "/api/providers/*", "/api/reviews/provider/*", "/api/analytics").permitAll()
            // admin endpoints check the x-admin-key header themselves (AdminGuard)
            .requestMatchers("/api/verification/admin/**", "/api/complaints/admin/**").permitAll()
            .requestMatchers("/api/**").authenticated()
            .anyRequest().permitAll())
        .exceptionHandling(e -> e.authenticationEntryPoint((req, res, ex) -> {
          res.setStatus(401);
          res.setContentType(MediaType.APPLICATION_JSON_VALUE);
          res.getWriter().write("{\"error\":\"Not logged in. Please log in first.\"}");
        }))
        .addFilterBefore(new JwtAuthFilter(jwt), UsernamePasswordAuthenticationFilter.class);
    return http.build();
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource(@Value("${worklink.cors-origins}") String origins) {
    CorsConfiguration c = new CorsConfiguration();
    c.setAllowedOrigins(Arrays.asList(origins.split(",")));
    c.setAllowedMethods(List.of("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"));
    c.setAllowedHeaders(List.of("*"));
    UrlBasedCorsConfigurationSource src = new UrlBasedCorsConfigurationSource();
    src.registerCorsConfiguration("/api/**", c);
    return src;
  }
}
