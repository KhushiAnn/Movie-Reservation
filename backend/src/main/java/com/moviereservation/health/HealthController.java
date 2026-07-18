package com.moviereservation.health;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

/**
 * A simple, custom liveness endpoint separate from Spring Actuator's
 * /actuator/health, so we have a plain example REST controller to
 * confirm the app is wired up correctly end-to-end.
 */
@RestController
public class HealthController {

    @GetMapping("/api/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "OK",
                "service", "movie-reservation-system",
                "timestamp", Instant.now().toString()
        );
    }
}
