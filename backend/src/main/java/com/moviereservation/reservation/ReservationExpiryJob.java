package com.moviereservation.reservation;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ReservationExpiryJob {

    private final ReservationService reservationService;

    // Runs every 30 seconds — more frequent than ShowtimeExpiryJob (60s)
    // since a stale hold blocks a real seat from being booked by someone
    // else, so it's worth releasing it promptly.
    @Scheduled(fixedRate = 30_000)
    public void expireStaleHolds() {
        reservationService.expireStaleHolds();
    }
}
