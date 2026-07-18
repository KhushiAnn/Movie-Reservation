package com.moviereservation.movie;

import com.moviereservation.common.PageResponse;
import com.moviereservation.movie.dto.MovieRequest;
import com.moviereservation.movie.dto.MovieResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Admin-only movie management. Requires ROLE_ADMIN, enforced both at the
 * SecurityConfig path-matcher level and here via @PreAuthorize (defense
 * in depth — same philosophy as the DB-level constraints from M1).
 */
@RestController
@RequestMapping("/api/admin/movies")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminMovieController {

    private final MovieService movieService;

    @GetMapping
    public PageResponse<MovieResponse> listAllMovies(@PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return movieService.listAllMovies(pageable);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MovieResponse> getMovie(@PathVariable Long id) {
        return ResponseEntity.ok(movieService.getMovieByIdForAdmin(id));
    }

    @PostMapping
    public ResponseEntity<MovieResponse> createMovie(@Valid @RequestBody MovieRequest request) {
        MovieResponse created = movieService.createMovie(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<MovieResponse> updateMovie(@PathVariable Long id, @Valid @RequestBody MovieRequest request) {
        return ResponseEntity.ok(movieService.updateMovie(id, request));
    }

    // Soft delete: sets active = false rather than removing the row, since
    // movies are referenced by showtimes (and showtimes by reservations).
    // A hard delete would cascade and destroy booking history.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateMovie(@PathVariable Long id) {
        movieService.deactivateMovie(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/activate")
    public ResponseEntity<MovieResponse> activateMovie(@PathVariable Long id) {
        return ResponseEntity.ok(movieService.activateMovie(id));
    }
}
