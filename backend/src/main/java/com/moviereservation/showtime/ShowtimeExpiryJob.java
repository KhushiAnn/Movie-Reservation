package com.moviereservation.showtime;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ShowtimeExpiryJob {

    private final ShowtimeService showtimeService;

    // Runs every 60 seconds. Fine-grained enough that showtimes flip to
    // COMPLETED shortly after they end, without hammering the DB.
    // Adjust via a config property later if this needs to be tunable per environment.
    @Scheduled(fixedRate = 60_000)
    public void completeExpiredShowtimes() {
        showtimeService.completeExpiredShowtimes();
    }
}
