package com.moviereservation.showtime.dto;

import java.util.List;

public record SeatMapResponse(
        Long showtimeId,
        String movieTitle,
        String theaterName,
        String roomName,
        String showtimeStatus,
        List<SeatMapSeatResponse> seats
) {
}
