package com.moviereservation;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Entry point for the Movie Reservation System backend.
 *
 * EnableScheduling powers the showtime/reservation auto-expiry jobs.
 * EnableAsync powers EmailService's fire-and-forget confirmation emails,
 * so sending one never blocks the request (e.g. the Razorpay webhook)
 * that triggered it.
 */
@SpringBootApplication
@EnableScheduling
@EnableAsync
public class MovieReservationApplication {

    public static void main(String[] args) {
        SpringApplication.run(MovieReservationApplication.class, args);
    }
}
