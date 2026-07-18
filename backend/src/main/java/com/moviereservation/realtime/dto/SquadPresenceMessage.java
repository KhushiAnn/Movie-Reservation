package com.moviereservation.realtime.dto;

/** action is "join" or "leave". */
public record SquadPresenceMessage(String userId, String userName, String colorHex, String action) {
}
