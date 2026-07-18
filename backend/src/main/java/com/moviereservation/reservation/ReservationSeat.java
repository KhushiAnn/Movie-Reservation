package com.moviereservation.reservation;

import com.moviereservation.showtime.Showtime;
import com.moviereservation.theater.Seat;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * The row that actually prevents double-booking: the DB has a partial
 * unique index on (showtime_id, seat_id) WHERE status IN ('HELD','CONFIRMED')
 * (see V2__domain_schema.sql). Two people can never hold or confirm the
 * same seat for the same showtime at once — Postgres itself rejects it.
 */
@Entity
@Table(name = "reservation_seats")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReservationSeat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reservation_id", nullable = false)
    private Reservation reservation;

    // Denormalized alongside seat_id specifically so the (showtime_id, seat_id)
    // unique index can exist without joining through reservations — matches
    // the schema design from V2__domain_schema.sql.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "showtime_id", nullable = false)
    private Showtime showtime;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seat_id", nullable = false)
    private Seat seat;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ReservationSeatStatus status = ReservationSeatStatus.HELD;
}
