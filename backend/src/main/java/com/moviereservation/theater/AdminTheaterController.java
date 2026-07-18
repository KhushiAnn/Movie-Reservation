package com.moviereservation.theater;

import com.moviereservation.theater.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin-only management of theaters, their rooms, and each room's seat map.
 * Nested resource style: /theaters/{id}/rooms/{id}/seats.
 */
@RestController
@RequestMapping("/api/admin/theaters")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminTheaterController {

    private final TheaterService theaterService;

    // ---------------- Theaters ----------------

    @GetMapping
    public List<TheaterResponse> listTheaters() {
        return theaterService.listTheaters();
    }

    @GetMapping("/{theaterId}")
    public ResponseEntity<TheaterResponse> getTheater(@PathVariable Long theaterId) {
        return ResponseEntity.ok(theaterService.getTheater(theaterId));
    }

    @PostMapping
    public ResponseEntity<TheaterResponse> createTheater(@Valid @RequestBody TheaterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(theaterService.createTheater(request));
    }

    @PutMapping("/{theaterId}")
    public ResponseEntity<TheaterResponse> updateTheater(
            @PathVariable Long theaterId, @Valid @RequestBody TheaterRequest request) {
        return ResponseEntity.ok(theaterService.updateTheater(theaterId, request));
    }

    @DeleteMapping("/{theaterId}")
    public ResponseEntity<Void> deleteTheater(@PathVariable Long theaterId) {
        theaterService.deleteTheater(theaterId);
        return ResponseEntity.noContent().build();
    }

    // ---------------- Rooms ----------------

    @GetMapping("/{theaterId}/rooms")
    public List<RoomResponse> listRooms(@PathVariable Long theaterId) {
        return theaterService.listRooms(theaterId);
    }

    @GetMapping("/{theaterId}/rooms/{roomId}")
    public ResponseEntity<RoomResponse> getRoom(@PathVariable Long theaterId, @PathVariable Long roomId) {
        return ResponseEntity.ok(theaterService.getRoom(theaterId, roomId));
    }

    @PostMapping("/{theaterId}/rooms")
    public ResponseEntity<RoomResponse> createRoom(
            @PathVariable Long theaterId, @Valid @RequestBody RoomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(theaterService.createRoom(theaterId, request));
    }

    @PutMapping("/{theaterId}/rooms/{roomId}")
    public ResponseEntity<RoomResponse> updateRoom(
            @PathVariable Long theaterId, @PathVariable Long roomId, @Valid @RequestBody RoomRequest request) {
        return ResponseEntity.ok(theaterService.updateRoom(theaterId, roomId, request));
    }

    @DeleteMapping("/{theaterId}/rooms/{roomId}")
    public ResponseEntity<Void> deleteRoom(@PathVariable Long theaterId, @PathVariable Long roomId) {
        theaterService.deleteRoom(theaterId, roomId);
        return ResponseEntity.noContent().build();
    }

    // ---------------- Seats ----------------

    @GetMapping("/{theaterId}/rooms/{roomId}/seats")
    public List<SeatResponse> listSeats(@PathVariable Long theaterId, @PathVariable Long roomId) {
        return theaterService.listSeats(theaterId, roomId);
    }

    @PostMapping("/{theaterId}/rooms/{roomId}/seats/generate")
    public ResponseEntity<List<SeatResponse>> generateSeats(
            @PathVariable Long theaterId, @PathVariable Long roomId,
            @Valid @RequestBody GenerateSeatsRequest request) {
        List<SeatResponse> seats = theaterService.generateSeats(theaterId, roomId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(seats);
    }

    @DeleteMapping("/{theaterId}/rooms/{roomId}/seats")
    public ResponseEntity<Void> clearSeats(@PathVariable Long theaterId, @PathVariable Long roomId) {
        theaterService.clearSeats(theaterId, roomId);
        return ResponseEntity.noContent().build();
    }
}
