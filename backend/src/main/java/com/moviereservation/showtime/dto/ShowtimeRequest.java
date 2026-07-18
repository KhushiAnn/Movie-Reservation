package com.moviereservation.showtime.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record ShowtimeRequest(
        @NotNull(message = "movieId is required")
        Long movieId,

        @NotNull(message = "roomId is required")
        Long roomId,

        @NotNull(message = "startTime is required")
        @Future(message = "startTime must be in the future")
        LocalDateTime startTime,

        @NotNull(message = "basePrice is required")
        @DecimalMin(value = "0.0", message = "basePrice cannot be negative")
        java.math.BigDecimal basePrice
) {
}
