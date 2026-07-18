package com.moviereservation.movie.dto;

import com.moviereservation.movie.Movie;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record MovieResponse(
        Long id,
        String title,
        String description,
        Integer durationMinutes,
        String genre,
        String actors,
        String posterUrl,
        String trailerUrl,
        LocalDate releaseDate,
        String language,
        String director,
        String certification,
        BigDecimal rating,
        Boolean active,
        Instant createdAt
) {
    public static MovieResponse from(Movie movie) {
        return new MovieResponse(
                movie.getId(),
                movie.getTitle(),
                movie.getDescription(),
                movie.getDurationMinutes(),
                movie.getGenre(),
                movie.getActors(),
                movie.getPosterUrl(),
                movie.getTrailerUrl(),
                movie.getReleaseDate(),
                movie.getLanguage(),
                movie.getDirector(),
                movie.getCertification(),
                movie.getRating(),
                movie.getActive(),
                movie.getCreatedAt()
        );
    }
}
