package com.moviereservation.realtime;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Broadcasts seat status changes (AVAILABLE/HELD/BOOKED) to anyone
 * subscribed to a given showtime's seat map, so other users see seats
 * update live without polling or refreshing.
 *
 * This is purely a UX nicety layered on top of the real correctness
 * guarantee — the DB's partial unique index (see V2__domain_schema.sql,
 * ReservationService) is what actually prevents double-booking. If a
 * broadcast is ever missed (e.g. a client was briefly disconnected), the
 * seat map re-fetches the true state from the API on load, so a missed
 * message can never cause a stale/incorrect booking, only a briefly
 * stale-looking display for other viewers.
 */
@Service
@RequiredArgsConstructor
public class SeatStatusPublisher {

    private static final Logger log = LoggerFactory.getLogger(SeatStatusPublisher.class);

    private final SimpMessagingTemplate messagingTemplate;

    public void publish(Long showtimeId, List<SeatStatusUpdate> updates) {
        if (updates.isEmpty()) {
            return;
        }
        try {
            messagingTemplate.convertAndSend("/topic/showtimes/" + showtimeId + "/seats", updates);
        } catch (Exception ex) {
            // Never let a broadcast failure break the actual reservation
            // operation that triggered it.
            log.warn("Failed to broadcast seat status update for showtime {}: {}", showtimeId, ex.getMessage());
        }
    }
}
