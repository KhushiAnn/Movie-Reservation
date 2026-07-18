package com.moviereservation.reservation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Reservation> findByIdAndUserId(Long id, Long userId);

    @Query("""
            SELECT r.id FROM Reservation r
            WHERE r.status = com.moviereservation.reservation.ReservationStatus.HELD
              AND r.expiresAt < :now
            """)
    List<Long> findStaleHeldReservationIds(@Param("now") LocalDateTime now);

    @Modifying
    @Query("""
            UPDATE Reservation r
            SET r.status = com.moviereservation.reservation.ReservationStatus.EXPIRED
            WHERE r.id IN :ids
            """)
    int markExpired(@Param("ids") List<Long> ids);
}
