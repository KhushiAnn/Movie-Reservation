package com.moviereservation.movie.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MovieRequest(
        @NotBlank(message = "Title is required")
        String title,

        String description,

        @Positive(message = "Duration must be a positive number of minutes")
        Integer durationMinutes,

        String genre,

        // Comma-separated actor names, e.g. "Maria Chen, Tom Ellery"
        String actors,

        String posterUrl,

        String trailerUrl,

        LocalDate releaseDate,

        String language,

        String director,

        String certification,

        @DecimalMin(value = "0.0", message = "Rating must be between 0 and 10")
        @DecimalMax(value = "10.0", message = "Rating must be between 0 and 10")
        BigDecimal rating,

        Boolean active
) {
}
