package com.moviereservation;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Verifies the Spring context loads with a real (throwaway) Postgres
 * container, so we don't need a local DB running just to run tests.
 *
 * Requires Docker to be running locally. If you don't want to run
 * Testcontainers-based tests yet, skip with: mvn clean install -DskipTests
 */
@Testcontainers
@SpringBootTest
class MovieReservationApplicationTests {

    @Container
    static PostgreSQLContainer<?> postgres =
            new PostgreSQLContainer<>("postgres:16-alpine")
                    .withDatabaseName("movie_reservation")
                    .withUsername("movie_user")
                    .withPassword("movie_pass");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Test
    void contextLoads() {
        // If the Spring context fails to start, this test fails.
    }
}
