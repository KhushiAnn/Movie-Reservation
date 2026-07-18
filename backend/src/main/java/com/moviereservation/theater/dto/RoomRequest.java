package com.moviereservation.theater.dto;

import jakarta.validation.constraints.NotBlank;

public record RoomRequest(
        @NotBlank(message = "Name is required")
        String name
) {
}
