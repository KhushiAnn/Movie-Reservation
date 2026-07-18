package com.moviereservation.reservation;

import com.moviereservation.common.exception.ConflictException;
import com.moviereservation.reservation.dto.HoldSeatsRequest;
import com.moviereservation.reservation.dto.ReservationResponse;
import com.moviereservation.showtime.Showtime;
import com.moviereservation.showtime.ShowtimeRepository;
import com.moviereservation.theater.Seat;
import com.moviereservation.theater.SeatRepository;
import com.moviereservation.user.Role;
import com.moviereservation.user.User;
import com.moviereservation.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * The single most important test in this project: proves that when two
 * users try to hold the exact same seat for the exact same showtime at
 * the exact same time, exactly one of them succeeds — no matter how the
 * application-level race plays out — because the DB's partial unique
 * index on (showtime_id, seat_id) is the actual source of truth, not any
 * in-memory check.
 *
 * Requires Docker running locally (spins up real Postgres + Redis
 * containers). Skip with: mvn clean install -DskipTests
 */
@Testcontainers
@SpringBootTest
class ReservationConcurrencyIT {

    @Container
    static PostgreSQLContainer<?> postgres =
            new PostgreSQLContainer<>("postgres:16-alpine")
                    .withDatabaseName("movie_reservation")
                    .withUsername("movie_user")
                    .withPassword("movie_pass");

    @Container
    static GenericContainer<?> redis =
            new GenericContainer<>(DockerImageName.parse("redis:7-alpine"))
                    .withExposedPorts(6379);

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
    }

    @Autowired
    private ReservationService reservationService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ShowtimeRepository showtimeRepository;
    @Autowired
    private SeatRepository seatRepository;
    @Autowired
    private ReservationSeatRepository reservationSeatRepository;

    @Test
    void onlyOneOfTwoSimultaneousHoldsOnTheSameSeatSucceeds() throws Exception {
        // Arrange: two distinct users, one showtime + seat from the V3 seed data.
        User userA = userRepository.save(testUser());
        User userB = userRepository.save(testUser());

        Showtime showtime = showtimeRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No seeded showtimes found — did Flyway migrations run?"));
        Seat seat = seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(showtime.getRoom().getId())
                .stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No seeded seats found for this room."));

        HoldSeatsRequest request = new HoldSeatsRequest(showtime.getId(), List.of(seat.getId()));

        // Act: fire both hold attempts as close to simultaneously as possible.
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch readyLatch = new CountDownLatch(2);
        CountDownLatch startLatch = new CountDownLatch(1);

        Future<Outcome> futureA = executor.submit(callableFor(userA.getId(), request, readyLatch, startLatch));
        Future<Outcome> futureB = executor.submit(callableFor(userB.getId(), request, readyLatch, startLatch));

        readyLatch.await(5, TimeUnit.SECONDS);
        startLatch.countDown(); // release both threads at once

        Outcome outcomeA = futureA.get(10, TimeUnit.SECONDS);
        Outcome outcomeB = futureB.get(10, TimeUnit.SECONDS);
        executor.shutdown();

        // Assert: exactly one succeeded, exactly one hit the conflict path.
        List<Outcome> outcomes = List.of(outcomeA, outcomeB);
        long successCount = outcomes.stream().filter(o -> o.success).count();
        long conflictCount = outcomes.stream().filter(o -> !o.success).count();

        assertEquals(1, successCount, "Expected exactly one hold to succeed, got: " + outcomes);
        assertEquals(1, conflictCount, "Expected exactly one hold to be rejected as a conflict, got: " + outcomes);

        // Assert at the DB level too: only one active reservation_seats row
        // exists for this (showtime, seat) pair — the real proof, since this
        // is exactly what the partial unique index guarantees.
        long activeRowsForSeat = reservationSeatRepository.findActiveSeatStatusesForShowtime(showtime.getId())
                .stream()
                .filter(row -> ((Number) row[0]).longValue() == seat.getId())
                .count();
        assertEquals(1, activeRowsForSeat, "Expected exactly one active reservation_seats row for the contested seat");
    }

    private Callable<Outcome> callableFor(Long userId, HoldSeatsRequest request, CountDownLatch readyLatch, CountDownLatch startLatch) {
        return () -> {
            readyLatch.countDown();
            startLatch.await();
            try {
                ReservationResponse response = reservationService.holdSeats(userId, request);
                return Outcome.success(response);
            } catch (ConflictException ex) {
                return Outcome.conflict(ex.getMessage());
            }
        };
    }

    private User testUser() {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        return User.builder()
                .name("Concurrency Test User " + unique)
                .email("concurrency-" + unique + "@example.com")
                .passwordHash("not-used-in-this-test")
                .role(Role.USER)
                .build();
    }

    private record Outcome(boolean success, String message) {
        static Outcome success(ReservationResponse response) {
            return new Outcome(true, "reservationId=" + response.id());
        }

        static Outcome conflict(String message) {
            return new Outcome(false, message);
        }
    }
}
