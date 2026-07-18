package com.moviereservation.theater.dto;

import com.moviereservation.theater.Seat;
import com.moviereservation.theater.SeatType;

public record SeatResponse(Long id, String rowLabel, Integer seatNumber, SeatType seatType) {
    public static SeatResponse from(Seat seat) {
        return new SeatResponse(seat.getId(), seat.getRowLabel(), seat.getSeatNumber(), seat.getSeatType());
    }
}
