package com.moviereservation.reservation;

import com.moviereservation.reservation.dto.HoldSeatsRequest;
import com.moviereservation.reservation.dto.ReservationResponse;
import com.moviereservation.security.SecurityUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Every endpoint here requires a logged-in user (enforced by SecurityConfig's
 * default anyRequest().authenticated() rule — nothing under /api/reservations
 * is in the public endpoint lists). Not admin-only: any authenticated user
 * manages their own reservations.
 */
@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping("/hold")
    public ResponseEntity<ReservationResponse> holdSeats(
            @AuthenticationPrincipal SecurityUser principal, @Valid @RequestBody HoldSeatsRequest request) {
        ReservationResponse response = reservationService.holdSeats(principal.getUser().getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<ReservationResponse> listMyReservations(@AuthenticationPrincipal SecurityUser principal) {
        return reservationService.listMyReservations(principal.getUser().getId());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponse> getReservation(
            @AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.getReservation(principal.getUser().getId(), id));
    }

    // TEMPORARY: manual confirm endpoint so reservations can be tested
    // end-to-end before M8 wires up real Razorpay payment confirmation via
    // webhook. Once that exists, the webhook becomes the sole path to
    // CONFIRMED and this endpoint should be removed or restricted.
    @PostMapping("/{id}/confirm")
    public ResponseEntity<ReservationResponse> confirmReservation(
            @AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.confirmReservation(principal.getUser().getId(), id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelReservation(
            @AuthenticationPrincipal SecurityUser principal, @PathVariable Long id) {
        reservationService.cancelReservation(principal.getUser().getId(), id);
        return ResponseEntity.noContent().build();
    }
}
