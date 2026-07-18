package com.moviereservation.notification.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Deliberately a plain, fully-resolved data carrier (no entity references,
 * no lazy fields) — must be built INSIDE the original @Transactional
 * method, before handing off to EmailService's @Async method. Async
 * methods run on a different thread with no Hibernate session attached,
 * so touching a lazy-loaded entity association there would throw
 * LazyInitializationException. Passing this DTO instead sidesteps that
 * entirely.
 */
public record ReservationConfirmationEmailData(
        String recipientEmail,
        String recipientName,
        Long reservationId,
        String movieTitle,
        String theaterName,
        String roomName,
        LocalDateTime showtimeStart,
        List<String> seatLabels,
        BigDecimal totalPrice
) {
}
