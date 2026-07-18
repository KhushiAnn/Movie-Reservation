package com.moviereservation.showtime;

import com.moviereservation.showtime.dto.SeatMapResponse;
import com.moviereservation.showtime.dto.ShowtimeResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * Public, unauthenticated endpoints for browsing a movie's upcoming
 * showtimes and viewing a showtime's seat map — the two things a user
 * needs before moving on to reserving seats (M7).
 */
@RestController
@RequiredArgsConstructor
public class ShowtimeController {

    private final ShowtimeService showtimeService;

    @GetMapping("/api/movies/{movieId}/showtimes")
    public List<ShowtimeResponse> listShowtimesForMovie(
            @PathVariable Long movieId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return showtimeService.listActiveShowtimesForMovie(movieId, date);
    }

    @GetMapping("/api/showtimes/{id}/seat-map")
    public SeatMapResponse getSeatMap(@PathVariable Long id) {
        return showtimeService.getSeatMap(id);
    }
}

