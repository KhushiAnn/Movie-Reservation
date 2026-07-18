package com.moviereservation.theater.dto;

import jakarta.validation.constraints.NotBlank;

public record TheaterRequest(
        @NotBlank(message = "Name is required")
        String name,

        String location
) {
}
