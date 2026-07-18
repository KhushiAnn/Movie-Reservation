package com.moviereservation.showtime;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ShowtimeRepository extends JpaRepository<Showtime, Long>, JpaSpecificationExecutor<Showtime> {

    List<Showtime> findByMovieIdAndStatusOrderByStartTimeAsc(Long movieId, ShowtimeStatus status);

    /**
     * All ACTIVE showtimes across every room in a given theater, ordered by
     * start time — backs the "click a theater, see what's playing" flow.
     */
    @Query("""
            SELECT s FROM Showtime s
            WHERE s.room.theater.id = :theaterId
              AND s.status = com.moviereservation.showtime.ShowtimeStatus.ACTIVE
            ORDER BY s.startTime ASC
            """)
    List<Showtime> findActiveShowtimesForTheater(@Param("theaterId") Long theaterId);

    /**
     * Replaces the native SQL query that used to live in MovieRepository
     * (M3) — now that the Showtime entity exists, this is a proper,
     * type-safe JPQL join instead of a raw query against the showtimes table.
     */
    @Query("""
            SELECT DISTINCT s.movie.id
            FROM Showtime s
            WHERE s.status = com.moviereservation.showtime.ShowtimeStatus.ACTIVE
              AND s.startTime >= :startOfDay
              AND s.startTime < :endOfDay
            """)
    List<Long> findMovieIdsWithShowtimeBetween(
            @Param("startOfDay") LocalDateTime startOfDay,
            @Param("endOfDay") LocalDateTime endOfDay);

    /**
     * Bulk-completes any ACTIVE showtime whose end_time has already passed.
     * Used by the scheduled auto-expiry job. A bulk update is used instead
     * of fetch-then-save-in-a-loop since this can run over many rows.
     */
    @Modifying
    @Query("""
            UPDATE Showtime s
            SET s.status = com.moviereservation.showtime.ShowtimeStatus.COMPLETED
            WHERE s.status = com.moviereservation.showtime.ShowtimeStatus.ACTIVE
              AND s.endTime < :now
            """)
    int completeExpiredShowtimes(@Param("now") LocalDateTime now);
}
