package com.moviereservation.realtime.dto;

/**
 * seatId is null to mean "not currently considering any seat" (cleared
 * hover). userName/colorHex are supplied by the client rather than looked
 * up server-side — this is a low-stakes, ephemeral presence layer (not
 * persisted, not authenticated beyond the existing WebSocket connection),
 * so trusting the client's display name is an acceptable tradeoff here.
 * See CLAUDE.md Watch Squad decision notes.
 */
public record SquadCursorMessage(String userId, String userName, String colorHex, Long seatId) {
}
