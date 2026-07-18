package com.moviereservation.theater;

import com.moviereservation.showtime.ShowtimeService;
import com.moviereservation.showtime.dto.ShowtimeResponse;
import com.moviereservation.theater.dto.RoomResponse;
import com.moviereservation.theater.dto.TheaterResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Public, unauthenticated theater browsing — separate from
 * AdminTheaterController (which requires ROLE_ADMIN and allows full CRUD).
 * This only ever exposes read-only listings, reusing TheaterService's and
 * ShowtimeService's existing query methods.
 */
@RestController
@RequiredArgsConstructor
public class TheaterController {

    private final TheaterService theaterService;
    private final ShowtimeService showtimeService;

    @GetMapping("/api/theaters")
    public List<TheaterResponse> listTheaters() {
        return theaterService.listTheaters();
    }

    @GetMapping("/api/theaters/{theaterId}")
    public TheaterResponse getTheater(@PathVariable Long theaterId) {
        return theaterService.getTheater(theaterId);
    }

    @GetMapping("/api/theaters/{theaterId}/rooms")
    public List<RoomResponse> listRooms(@PathVariable Long theaterId) {
        return theaterService.listRooms(theaterId);
    }

    // Backs the "click a theater, see what's playing there" flow -
    // every ACTIVE showtime across every room in this theater.
    @GetMapping("/api/theaters/{theaterId}/showtimes")
    public List<ShowtimeResponse> listShowtimesForTheater(@PathVariable Long theaterId) {
        return showtimeService.listActiveShowtimesForTheater(theaterId);
    }
}
