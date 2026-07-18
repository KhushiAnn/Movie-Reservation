package com.moviereservation.reservation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReservationSeatRepository extends JpaRepository<ReservationSeat, Long> {

    List<ReservationSeat> findByReservationId(Long reservationId);

    @Modifying
    @Query("""
            UPDATE ReservationSeat rs
            SET rs.status = com.moviereservation.reservation.ReservationSeatStatus.CONFIRMED
            WHERE rs.reservation.id = :reservationId
              AND rs.status = com.moviereservation.reservation.ReservationSeatStatus.HELD
            """)
    int confirmSeatsForReservation(@Param("reservationId") Long reservationId);

    @Modifying
    @Query("""
            UPDATE ReservationSeat rs
            SET rs.status = com.moviereservation.reservation.ReservationSeatStatus.RELEASED
            WHERE rs.reservation.id = :reservationId
              AND rs.status IN (
                  com.moviereservation.reservation.ReservationSeatStatus.HELD,
                  com.moviereservation.reservation.ReservationSeatStatus.CONFIRMED
              )
            """)
    int releaseSeatsForReservation(@Param("reservationId") Long reservationId);

    /**
     * Fetches the still-HELD seats for a batch of reservations BEFORE
     * releasing them — used by the expiry job so it knows exactly which
     * (showtimeId, seatId) pairs to broadcast as AVAILABLE afterward,
     * since the bulk release itself doesn't return that detail.
     */
    @Query("""
            SELECT rs FROM ReservationSeat rs
            WHERE rs.reservation.id IN :reservationIds
              AND rs.status = com.moviereservation.reservation.ReservationSeatStatus.HELD
            """)
    List<ReservationSeat> findHeldSeatsForReservations(@Param("reservationIds") List<Long> reservationIds);

    /**
     * Bulk-releases seats for many reservations at once — used by the
     * scheduled expiry job, which finds a batch of stale HELD reservation
     * IDs and needs to free all their seats in one shot.
     */
    @Modifying
    @Query("""
            UPDATE ReservationSeat rs
            SET rs.status = com.moviereservation.reservation.ReservationSeatStatus.RELEASED
            WHERE rs.reservation.id IN :reservationIds
              AND rs.status = com.moviereservation.reservation.ReservationSeatStatus.HELD
            """)
    int releaseSeatsForReservations(@Param("reservationIds") List<Long> reservationIds);

    /**
     * Replaces the native SQL query that used to live in SeatRepository
     * (M6) — now that the ReservationSeat entity exists, this is a proper
     * JPQL query instead of a raw query against the reservation_seats table.
     */
    @Query("""
            SELECT rs.seat.id, rs.status
            FROM ReservationSeat rs
            WHERE rs.showtime.id = :showtimeId
              AND rs.status IN (
                  com.moviereservation.reservation.ReservationSeatStatus.HELD,
                  com.moviereservation.reservation.ReservationSeatStatus.CONFIRMED
              )
            """)
    List<Object[]> findActiveSeatStatusesForShowtime(@Param("showtimeId") Long showtimeId);
}
