package com.moviereservation.movie;

import com.moviereservation.common.PageResponse;
import com.moviereservation.common.exception.ResourceNotFoundException;
import com.moviereservation.movie.dto.MovieRequest;
import com.moviereservation.movie.dto.MovieResponse;
import com.moviereservation.showtime.ShowtimeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MovieService {

    private final MovieRepository movieRepository;
    private final ShowtimeRepository showtimeRepository;

    // ------------------------------------------------------------------
    // Public browse/search/filter — only ever returns active movies.
    // ------------------------------------------------------------------
    public PageResponse<MovieResponse> searchMovies(
            String keyword, String genre, String actor, LocalDate date, Pageable pageable) {

        Specification<Movie> spec = Specification.where(MovieSpecifications.isActive());

        if (keyword != null && !keyword.isBlank()) {
            spec = spec.and(MovieSpecifications.hasKeyword(keyword));
        }
        if (genre != null && !genre.isBlank()) {
            spec = spec.and(MovieSpecifications.hasGenre(genre));
        }
        if (actor != null && !actor.isBlank()) {
            spec = spec.and(MovieSpecifications.hasActor(actor));
        }
        if (date != null) {
            // As of M5, this is a proper JPQL join through the Showtime
            // entity (ShowtimeRepository.findMovieIdsWithShowtimeBetween),
            // replacing the native SQL query this used in M3 before the
            // Showtime entity existed.
            List<Long> movieIds = showtimeRepository.findMovieIdsWithShowtimeBetween(
                    date.atStartOfDay(), date.plusDays(1).atStartOfDay());
            if (movieIds.isEmpty()) {
                // Short-circuit: no showtimes that day means no results,
                // and an empty "IN ()" clause would be invalid SQL anyway.
                return PageResponse.from(Page.empty(pageable));
            }
            spec = spec.and(MovieSpecifications.hasIdIn(movieIds));
        }

        Page<Movie> page = movieRepository.findAll(spec, pageable);
        return PageResponse.from(page.map(MovieResponse::from));
    }

    public MovieResponse getActiveMovieById(Long id) {
        Movie movie = movieRepository.findById(id)
                .filter(Movie::getActive)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + id));
        return MovieResponse.from(movie);
    }

    // ------------------------------------------------------------------
    // Admin management — sees everything, active or not.
    // ------------------------------------------------------------------
    public PageResponse<MovieResponse> listAllMovies(Pageable pageable) {
        Page<Movie> page = movieRepository.findAll(pageable);
        return PageResponse.from(page.map(MovieResponse::from));
    }

    public MovieResponse getMovieByIdForAdmin(Long id) {
        Movie movie = findMovieOrThrow(id);
        return MovieResponse.from(movie);
    }

    @Transactional
    public MovieResponse createMovie(MovieRequest request) {
        Movie movie = Movie.builder()
                .title(request.title())
                .description(request.description())
                .durationMinutes(request.durationMinutes())
                .genre(request.genre())
                .actors(request.actors())
                .posterUrl(request.posterUrl())
                .trailerUrl(request.trailerUrl())
                .releaseDate(request.releaseDate())
                .language(request.language())
                .director(request.director())
                .certification(request.certification())
                .rating(request.rating())
                .active(request.active() == null || request.active())
                .build();

        return MovieResponse.from(movieRepository.save(movie));
    }

    @Transactional
    public MovieResponse updateMovie(Long id, MovieRequest request) {
        Movie movie = findMovieOrThrow(id);

        movie.setTitle(request.title());
        movie.setDescription(request.description());
        movie.setDurationMinutes(request.durationMinutes());
        movie.setGenre(request.genre());
        movie.setActors(request.actors());
        movie.setPosterUrl(request.posterUrl());
        movie.setTrailerUrl(request.trailerUrl());
        movie.setReleaseDate(request.releaseDate());
        movie.setLanguage(request.language());
        movie.setDirector(request.director());
        movie.setCertification(request.certification());
        movie.setRating(request.rating());
        if (request.active() != null) {
            movie.setActive(request.active());
        }

        return MovieResponse.from(movieRepository.save(movie));
    }

    @Transactional
    public void deactivateMovie(Long id) {
        Movie movie = findMovieOrThrow(id);
        movie.setActive(false);
        movieRepository.save(movie);
    }

    @Transactional
    public MovieResponse activateMovie(Long id) {
        Movie movie = findMovieOrThrow(id);
        movie.setActive(true);
        return MovieResponse.from(movieRepository.save(movie));
    }

    private Movie findMovieOrThrow(Long id) {
        return movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + id));
    }
}
