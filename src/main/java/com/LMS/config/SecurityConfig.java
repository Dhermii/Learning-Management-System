
package com.LMS.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())

                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                org.springframework.http.HttpMethod.POST,
                                "/api/users"
                        ).hasRole("DIRECTOR")
                        .requestMatchers(HttpMethod.GET, "/api/users").hasRole("DIRECTOR")
                        .requestMatchers(
                                org.springframework.http.HttpMethod.POST,
                                "/api/courses"
                        ).hasRole("TEACHER")
                        .requestMatchers(
                                org.springframework.http.HttpMethod.GET,
                                "/api/courses"
                        ).authenticated()
                        .requestMatchers("/api/users/**").hasRole("DIRECTOR")

                        .requestMatchers(
                                org.springframework.http.HttpMethod.POST,
                                "/api/enrollments/**"
                        ).hasRole("STUDENT")
                        .requestMatchers(
                                org.springframework.http.HttpMethod.GET,
                                "/api/enrollments/my"
                        ).hasRole("STUDENT")

                        .requestMatchers(HttpMethod.POST, "/api/courses/*/modules").hasRole("TEACHER")
                        .requestMatchers(HttpMethod.GET, "/api/courses/*/modules").authenticated()


                        .requestMatchers(HttpMethod.POST, "/api/modules/*/assignments").hasRole("TEACHER")
                        .requestMatchers(HttpMethod.GET, "/api/modules/*/assignments").authenticated()


                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/assignments/*/submissions"
                        ).hasRole("STUDENT")

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/assignments/*/submissions/my"
                        ).hasRole("STUDENT")

                        .requestMatchers(HttpMethod.GET, "/api/assignments/*/submissions").hasRole("TEACHER")

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/submissions/*/grade"
                        ).hasRole("TEACHER")

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/submissions/*/file"
                        ).authenticated()


                        .anyRequest().authenticated()
                )

                .httpBasic(Customizer.withDefaults())
                .formLogin(form -> form.disable());

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of("http://localhost:5173")
        );

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PATCH", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type")
        );

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
