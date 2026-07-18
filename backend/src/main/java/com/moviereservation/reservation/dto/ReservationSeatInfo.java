package com.moviereservation.reservation.dto;

import com.moviereservation.theater.Seat;
import com.moviereservation.theater.SeatType;

public record ReservationSeatInfo(
        Long seatId,
        String rowLabel,
        Integer seatNumber,
        SeatType seatType
) {
    public static ReservationSeatInfo from(Seat seat) {
        return new ReservationSeatInfo(seat.getId(), seat.getRowLabel(), seat.getSeatNumber(), seat.getSeatType());
    }
}
