package com.moviereservation.showtime.dto;

import com.moviereservation.showtime.Showtime;
import com.moviereservation.showtime.ShowtimeStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ShowtimeResponse(
        Long id,
        Long movieId,
        String movieTitle,
        Long roomId,
        String roomName,
        Long theaterId,
        String theaterName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        BigDecimal basePrice,
        ShowtimeStatus status
) {
    public static ShowtimeResponse from(Showtime s) {
        return new ShowtimeResponse(
                s.getId(),
                s.getMovie().getId(),
                s.getMovie().getTitle(),
                s.getRoom().getId(),
                s.getRoom().getName(),
                s.getRoom().getTheater().getId(),
                s.getRoom().getTheater().getName(),
                s.getStartTime(),
                s.getEndTime(),
                s.getBasePrice(),
                s.getStatus()
        );
    }
}
