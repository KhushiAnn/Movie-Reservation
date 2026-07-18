package com.moviereservation.theater.dto;

import com.moviereservation.theater.Theater;

public record TheaterResponse(Long id, String name, String location) {
    public static TheaterResponse from(Theater theater) {
        return new TheaterResponse(theater.getId(), theater.getName(), theater.getLocation());
    }
}
