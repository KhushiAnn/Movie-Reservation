package com.moviereservation.theater.dto;

import com.moviereservation.theater.Room;

public record RoomResponse(Long id, Long theaterId, String theaterName, String name, long seatCount) {
    public static RoomResponse from(Room room, long seatCount) {
        return new RoomResponse(
                room.getId(),
                room.getTheater().getId(),
                room.getTheater().getName(),
                room.getName(),
                seatCount
        );
    }
}
