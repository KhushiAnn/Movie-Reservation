package com.moviereservation.showtime.dto;

/**
 * Public-facing seat status for the seat map. Deliberately distinct from
 * the internal reservation_seats.status column values (HELD/CONFIRMED/RELEASED)
 * — CONFIRMED is renamed to BOOKED here since that's the clearer term for
 * an end user looking at a seat map, and RELEASED/expired rows are simply
 * absent, which this enum represents as AVAILABLE.
 */
public enum SeatMapSeatStatus {
    AVAILABLE,
    HELD,
    BOOKED
}
