package com.moviereservation.theater.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

/**
 * Describes how to auto-generate a rectangular seat grid for a room.
 * Rows are auto-labeled A, B, C, ... up to rowCount (capped at 26 for now —
 * extend the label-generation logic in TheaterService if you need more).
 * Any row label listed in vipRowLabels gets seatType = VIP; everything
 * else defaults to STANDARD.
 */
public record GenerateSeatsRequest(
        @NotNull(message = "rowCount is required")
        @Positive(message = "rowCount must be positive")
        @Max(value = 26, message = "rowCount cannot exceed 26 (single-letter row labels only, for now)")
        Integer rowCount,

        @NotNull(message = "seatsPerRow is required")
        @Positive(message = "seatsPerRow must be positive")
        Integer seatsPerRow,

        // e.g. ["E", "F"] to mark the back two rows as VIP. Optional.
        List<String> vipRowLabels
) {
}
