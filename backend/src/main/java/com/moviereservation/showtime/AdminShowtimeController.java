package com.moviereservation.showtime;

import com.moviereservation.common.PageResponse;
import com.moviereservation.showtime.dto.ShowtimeRequest;
import com.moviereservation.showtime.dto.ShowtimeResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/showtimes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminShowtimeController {

    private final ShowtimeService showtimeService;

    @GetMapping
    public PageResponse<ShowtimeResponse> listShowtimes(
            @RequestParam(required = false) Long movieId,
            @RequestParam(required = false) Long roomId,
            @RequestParam(required = false) ShowtimeStatus status,
            @PageableDefault(size = 20, sort = "startTime") Pageable pageable) {
        return showtimeService.listShowtimes(movieId, roomId, status, pageable);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ShowtimeResponse> getShowtime(@PathVariable Long id) {
        return ResponseEntity.ok(showtimeService.getShowtime(id));
    }

    @PostMapping
    public ResponseEntity<ShowtimeResponse> createShowtime(@Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(showtimeService.createShowtime(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ShowtimeResponse> updateShowtime(
            @PathVariable Long id, @Valid @RequestBody ShowtimeRequest request) {
        return ResponseEntity.ok(showtimeService.updateShowtime(id, request));
    }

    // Soft-cancel (sets status = CANCELLED) rather than a hard delete —
    // see ShowtimeService.cancelShowtime for why.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelShowtime(@PathVariable Long id) {
        showtimeService.cancelShowtime(id);
        return ResponseEntity.noContent().build();
    }
}
