package com.moviereservation.showtime.dto;

import com.moviereservation.theater.Seat;
import com.moviereservation.theater.SeatType;

public record SeatMapSeatResponse(
        Long seatId,
        String rowLabel,
        Integer seatNumber,
        SeatType seatType,
        SeatMapSeatStatus status
) {
    public static SeatMapSeatResponse of(Seat seat, SeatMapSeatStatus status) {
        return new SeatMapSeatResponse(seat.getId(), seat.getRowLabel(), seat.getSeatNumber(), seat.getSeatType(), status);
    }
}
