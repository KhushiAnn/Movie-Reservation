package com.moviereservation.showtime;

import com.moviereservation.common.PageResponse;
import com.moviereservation.common.exception.ConflictException;
import com.moviereservation.common.exception.ResourceNotFoundException;
import com.moviereservation.movie.Movie;
import com.moviereservation.movie.MovieRepository;
import com.moviereservation.reservation.ReservationSeatRepository;
import com.moviereservation.reservation.ReservationSeatStatus;
import com.moviereservation.showtime.dto.SeatMapResponse;
import com.moviereservation.showtime.dto.SeatMapSeatResponse;
import com.moviereservation.showtime.dto.SeatMapSeatStatus;
import com.moviereservation.showtime.dto.ShowtimeRequest;
import com.moviereservation.showtime.dto.ShowtimeResponse;
import com.moviereservation.theater.Room;
import com.moviereservation.theater.RoomRepository;
import com.moviereservation.theater.Seat;
import com.moviereservation.theater.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ShowtimeService {

    private static final Logger log = LoggerFactory.getLogger(ShowtimeService.class);

    private final ShowtimeRepository showtimeRepository;
    private final MovieRepository movieRepository;
    private final RoomRepository roomRepository;
    private final SeatRepository seatRepository;
    private final ReservationSeatRepository reservationSeatRepository;

    // ------------------------------------------------------------------
    // Admin CRUD
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public PageResponse<ShowtimeResponse> listShowtimes(
            Long movieId, Long roomId, ShowtimeStatus status, Pageable pageable) {

        Specification<Showtime> spec = Specification.where(null);
        if (movieId != null) {
            spec = spec.and(ShowtimeSpecifications.hasMovieId(movieId));
        }
        if (roomId != null) {
            spec = spec.and(ShowtimeSpecifications.hasRoomId(roomId));
        }
        if (status != null) {
            spec = spec.and(ShowtimeSpecifications.hasStatus(status));
        }

        Page<Showtime> page = showtimeRepository.findAll(spec, pageable);
        return PageResponse.from(page.map(ShowtimeResponse::from));
    }

    @Transactional(readOnly = true)
    public ShowtimeResponse getShowtime(Long id) {
        return ShowtimeResponse.from(findShowtimeOrThrow(id));
    }

    @Transactional
    public ShowtimeResponse createShowtime(ShowtimeRequest request) {
        Movie movie = movieRepository.findById(request.movieId())
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + request.movieId()));
        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + request.roomId()));

        LocalDateTime endTime = request.startTime().plusMinutes(movie.getDurationMinutes());

        Showtime showtime = Showtime.builder()
                .movie(movie)
                .room(room)
                .startTime(request.startTime())
                .endTime(endTime)
                .basePrice(request.basePrice())
                .status(ShowtimeStatus.ACTIVE)
                .build();

        return ShowtimeResponse.from(saveOrThrowOnOverlap(showtime));
    }

    @Transactional
    public ShowtimeResponse updateShowtime(Long id, ShowtimeRequest request) {
        Showtime showtime = findShowtimeOrThrow(id);

        Movie movie = movieRepository.findById(request.movieId())
                .orElseThrow(() -> new ResourceNotFoundException("Movie not found with id: " + request.movieId()));
        Room room = roomRepository.findById(request.roomId())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with id: " + request.roomId()));

        showtime.setMovie(movie);
        showtime.setRoom(room);
        showtime.setStartTime(request.startTime());
        showtime.setEndTime(request.startTime().plusMinutes(movie.getDurationMinutes()));
        showtime.setBasePrice(request.basePrice());

        return ShowtimeResponse.from(saveOrThrowOnOverlap(showtime));
    }

    /**
     * Soft-cancel rather than hard delete: preserves history for any
     * reservations tied to this showtime, and — since the DB's exclusion
     * constraint only applies WHERE status = 'ACTIVE' (see V2 migration) —
     * cancelling immediately frees up the room/time slot for a new showtime.
     */
    @Transactional
    public void cancelShowtime(Long id) {
        Showtime showtime = findShowtimeOrThrow(id);
        showtime.setStatus(ShowtimeStatus.CANCELLED);
        showtimeRepository.save(showtime);
    }

    // ------------------------------------------------------------------
    // Public browsing (used by GET /api/movies/{movieId}/showtimes)
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public java.util.List<ShowtimeResponse> listActiveShowtimesForMovie(Long movieId, java.time.LocalDate date) {
        var showtimes = showtimeRepository.findByMovieIdAndStatusOrderByStartTimeAsc(movieId, ShowtimeStatus.ACTIVE);

        if (date != null) {
            showtimes = showtimes.stream()
                    .filter(s -> s.getStartTime().toLocalDate().equals(date))
                    .toList();
        }

        return showtimes.stream().map(ShowtimeResponse::from).toList();
    }

    // ------------------------------------------------------------------
    // Public browsing (used by GET /api/theaters/{theaterId}/showtimes)
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public java.util.List<ShowtimeResponse> listActiveShowtimesForTheater(Long theaterId) {
        return showtimeRepository.findActiveShowtimesForTheater(theaterId).stream()
                .map(ShowtimeResponse::from)
                .toList();
    }

    // ------------------------------------------------------------------
    // Auto-expiry (called by ShowtimeExpiryJob on a schedule)
    // ------------------------------------------------------------------
    @Transactional
    public int completeExpiredShowtimes() {
        int updated = showtimeRepository.completeExpiredShowtimes(LocalDateTime.now());
        if (updated > 0) {
            log.info("Marked {} showtime(s) as COMPLETED (end_time has passed)", updated);
        }
        return updated;
    }

    // ------------------------------------------------------------------
    // Seat map (M6) — read-only view of every seat in the showtime's room,
    // annotated with its current AVAILABLE / HELD / BOOKED status.
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public SeatMapResponse getSeatMap(Long showtimeId) {
        Showtime showtime = findShowtimeOrThrow(showtimeId);
        Room room = showtime.getRoom();

        List<Seat> seats = seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(room.getId());

        // seatId -> ReservationSeatStatus (HELD or CONFIRMED)
        // As of M7, this is a proper JPQL query through the ReservationSeat
        // entity (see ReservationSeatRepository), replacing the native SQL
        // query this used in M6 before that entity existed.
        Map<Long, ReservationSeatStatus> activeStatusBySeatId = new HashMap<>();
        for (Object[] row : reservationSeatRepository.findActiveSeatStatusesForShowtime(showtimeId)) {
            Long seatId = ((Number) row[0]).longValue();
            ReservationSeatStatus status = (ReservationSeatStatus) row[1];
            activeStatusBySeatId.put(seatId, status);
        }

        List<SeatMapSeatResponse> seatResponses = seats.stream()
                .map(seat -> SeatMapSeatResponse.of(seat, resolveStatus(activeStatusBySeatId.get(seat.getId()))))
                .toList();

        return new SeatMapResponse(
                showtime.getId(),
                showtime.getMovie().getTitle(),
                room.getTheater().getName(),
                room.getName(),
                showtime.getStatus().name(),
                seatResponses
        );
    }

    private SeatMapSeatStatus resolveStatus(ReservationSeatStatus reservationSeatStatus) {
        if (reservationSeatStatus == null) {
            return SeatMapSeatStatus.AVAILABLE;
        }
        return switch (reservationSeatStatus) {
            case CONFIRMED -> SeatMapSeatStatus.BOOKED;
            case HELD -> SeatMapSeatStatus.HELD;
            case RELEASED -> SeatMapSeatStatus.AVAILABLE;
        };
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /**
     * The room/time overlap rule is enforced at the DB level via an
     * EXCLUDE USING gist constraint (see V2__domain_schema.sql), scoped to
     * ACTIVE showtimes only. This just translates that low-level constraint
     * violation into a clear, actionable API error.
     */
    private Showtime saveOrThrowOnOverlap(Showtime showtime) {
        try {
            Showtime saved = showtimeRepository.save(showtime);
            showtimeRepository.flush(); // force the constraint check now, inside this try block
            return saved;
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "This showtime overlaps with another ACTIVE showtime already scheduled in the same room.");
        }
    }

    private Showtime findShowtimeOrThrow(Long id) {
        return showtimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Showtime not found with id: " + id));
    }
}
