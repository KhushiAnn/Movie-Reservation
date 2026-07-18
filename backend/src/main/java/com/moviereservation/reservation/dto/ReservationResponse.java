package com.moviereservation.reservation.dto;

import com.moviereservation.reservation.ReservationStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record ReservationResponse(
        Long id,
        Long showtimeId,
        String movieTitle,
        String theaterName,
        String roomName,
        LocalDateTime showtimeStartTime,
        ReservationStatus status,
        BigDecimal totalPrice,
        LocalDateTime expiresAt,
        Instant createdAt,
        List<ReservationSeatInfo> seats
) {
}
