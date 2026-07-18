package com.moviereservation.reservation.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record HoldSeatsRequest(
        @NotNull(message = "showtimeId is required")
        Long showtimeId,

        @NotEmpty(message = "At least one seatId is required")
        List<Long> seatIds
) {
}
