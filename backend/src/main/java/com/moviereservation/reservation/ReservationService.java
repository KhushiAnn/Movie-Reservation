package com.moviereservation.reservation;

import com.moviereservation.common.exception.ConflictException;
import com.moviereservation.common.exception.ResourceNotFoundException;
import com.moviereservation.notification.EmailService;
import com.moviereservation.notification.dto.ReservationConfirmationEmailData;
import com.moviereservation.realtime.SeatStatusPublisher;
import com.moviereservation.realtime.SeatStatusUpdate;
import com.moviereservation.reservation.dto.HoldSeatsRequest;
import com.moviereservation.reservation.dto.ReservationResponse;
import com.moviereservation.reservation.dto.ReservationSeatInfo;
import com.moviereservation.showtime.Showtime;
import com.moviereservation.showtime.ShowtimeRepository;
import com.moviereservation.showtime.ShowtimeStatus;
import com.moviereservation.theater.Seat;
import com.moviereservation.theater.SeatRepository;
import com.moviereservation.user.User;
import com.moviereservation.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReservationService {

    private static final Logger log = LoggerFactory.getLogger(ReservationService.class);
    private static final String REDIS_HOLD_KEY_PREFIX = "reservation:hold:";

    private final ReservationRepository reservationRepository;
    private final ReservationSeatRepository reservationSeatRepository;
    private final ShowtimeRepository showtimeRepository;
    private final SeatRepository seatRepository;
    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;
    private final SeatStatusPublisher seatStatusPublisher;
    private final EmailService emailService;

    @Value("${app.reservation.hold-minutes:10}")
    private long holdMinutes;

    // ------------------------------------------------------------------
    // Hold seats — the core operation. All-or-nothing: either every
    // requested seat gets HELD, or none do.
    // ------------------------------------------------------------------
    @Transactional
    public ReservationResponse holdSeats(Long userId, HoldSeatsRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        Showtime showtime = showtimeRepository.findById(request.showtimeId())
                .orElseThrow(() -> new ResourceNotFoundException("Showtime not found with id: " + request.showtimeId()));

        if (showtime.getStatus() != ShowtimeStatus.ACTIVE) {
            throw new ConflictException("This showtime is not open for booking (status: " + showtime.getStatus() + ").");
        }
        if (showtime.getStartTime().isBefore(LocalDateTime.now())) {
            throw new ConflictException("This showtime has already started.");
        }

        // De-duplicate in case the client sends the same seat twice.
        Set<Long> seatIds = new LinkedHashSet<>(request.seatIds());

        List<Seat> seats = seatRepository.findAllById(seatIds);
        if (seats.size() != seatIds.size()) {
            throw new ResourceNotFoundException("One or more selected seats do not exist.");
        }
        for (Seat seat : seats) {
            if (!seat.getRoom().getId().equals(showtime.getRoom().getId())) {
                throw new ConflictException(
                        "Seat " + seat.getRowLabel() + seat.getSeatNumber() + " does not belong to this showtime's room.");
            }
        }

        BigDecimal totalPrice = showtime.getBasePrice().multiply(BigDecimal.valueOf(seats.size()));
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(holdMinutes);

        Reservation reservation = Reservation.builder()
                .user(user)
                .showtime(showtime)
                .status(ReservationStatus.HELD)
                .totalPrice(totalPrice)
                .expiresAt(expiresAt)
                .build();
        Reservation savedReservation = reservationRepository.save(reservation);
        // Flush now so the reservation row exists before we insert its seats
        // (reservation_seats.reservation_id is a foreign key to it).
        reservationRepository.flush();

        List<ReservationSeat> reservationSeats = seats.stream()
                .map(seat -> ReservationSeat.builder()
                        .reservation(savedReservation)
                        .showtime(showtime)
                        .seat(seat)
                        .status(ReservationSeatStatus.HELD)
                        .build())
                .toList();

        try {
            reservationSeatRepository.saveAll(reservationSeats);
            // Force the DB to check the partial unique index
            // (showtime_id, seat_id) WHERE status IN ('HELD','CONFIRMED')
            // right here, inside this try block, rather than whenever the
            // transaction happens to flush later.
            reservationSeatRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            // Throwing here rolls back the WHOLE transaction, including the
            // reservation row saved above — the hold is all-or-nothing.
            throw new ConflictException(
                    "One or more selected seats were just taken by someone else. Please choose different seats.");
        }

        // Redis is a fast, auxiliary marker only — NOT the source of truth
        // for expiry (that's reservations.expires_at, checked by the
        // scheduled ReservationExpiryJob against the DB). If Redis is briefly
        // unavailable, the hold still works correctly; it just loses this
        // side-channel marker until Redis comes back.
        try {
            redisTemplate.opsForValue().set(
                    REDIS_HOLD_KEY_PREFIX + savedReservation.getId(), "HELD", Duration.ofMinutes(holdMinutes));
        } catch (Exception ex) {
            log.warn("Could not write hold marker to Redis for reservation {}: {}", savedReservation.getId(), ex.getMessage());
        }

        // Real-time broadcast (M11) - purely a UX nicety, not the
        // correctness guarantee (see SeatStatusPublisher's own comment).
        List<SeatStatusUpdate> updates = seats.stream()
                .map(seat -> new SeatStatusUpdate(seat.getId(), "HELD"))
                .toList();
        seatStatusPublisher.publish(showtime.getId(), updates);

        return toResponse(savedReservation, seats);
    }

    // ------------------------------------------------------------------
    // Confirm — the user-facing, TEMPORARY manual path (kept for testing
    // convenience) and the internal path used by the Razorpay webhook (M8),
    // which is the real source of truth for this transition going forward.
    // ------------------------------------------------------------------
    @Transactional
    public ReservationResponse confirmReservation(Long userId, Long reservationId) {
        Reservation reservation = findOwnedReservationOrThrow(userId, reservationId);
        doConfirm(reservation);
        return toResponse(reservation, seatsFor(reservationId));
    }

    /**
     * No ownership check — only ever called by trusted server-side code
     * (the Razorpay webhook handler in PaymentService), never directly from
     * a user-facing controller.
     */
    @Transactional
    public void confirmReservationInternal(Long reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id: " + reservationId));
        doConfirm(reservation);
    }

    private void doConfirm(Reservation reservation) {
        if (reservation.getStatus() != ReservationStatus.HELD) {
            throw new ConflictException("Only HELD reservations can be confirmed (current status: " + reservation.getStatus() + ").");
        }
        if (reservation.getExpiresAt() != null && reservation.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ConflictException("This hold has expired. Please select seats again.");
        }

        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservation.setExpiresAt(null);
        reservationRepository.save(reservation);
        reservationSeatRepository.confirmSeatsForReservation(reservation.getId());

        deleteRedisHoldMarker(reservation.getId());

        List<Seat> confirmedSeats = seatsFor(reservation.getId());

        List<SeatStatusUpdate> updates = confirmedSeats.stream()
                .map(seat -> new SeatStatusUpdate(seat.getId(), "BOOKED"))
                .toList();
        seatStatusPublisher.publish(reservation.getShowtime().getId(), updates);

        // Built here, INSIDE the transaction, so every lazy-loaded field
        // (user, showtime.movie, showtime.room.theater) resolves cleanly.
        // EmailService.sendReservationConfirmation runs @Async on a
        // separate thread with no Hibernate session, so it must only ever
        // receive this plain, fully-resolved DTO — never the entity itself.
        ReservationConfirmationEmailData emailData = new ReservationConfirmationEmailData(
                reservation.getUser().getEmail(),
                reservation.getUser().getName(),
                reservation.getId(),
                reservation.getShowtime().getMovie().getTitle(),
                reservation.getShowtime().getRoom().getTheater().getName(),
                reservation.getShowtime().getRoom().getName(),
                reservation.getShowtime().getStartTime(),
                confirmedSeats.stream().map(seat -> seat.getRowLabel() + seat.getSeatNumber()).toList(),
                reservation.getTotalPrice()
        );
        emailService.sendReservationConfirmation(emailData);
    }

    // ------------------------------------------------------------------
    // Cancel — releases seats immediately, regardless of whether they were
    // HELD or CONFIRMED (refund handling for paid reservations is out of
    // scope until a real refund flow is needed).
    // ------------------------------------------------------------------
    @Transactional
    public void cancelReservation(Long userId, Long reservationId) {
        Reservation reservation = findOwnedReservationOrThrow(userId, reservationId);
        doCancel(reservation);
    }

    /**
     * No ownership check — only ever called by trusted server-side code
     * (the Razorpay webhook handler, when a payment fails and the seat
     * should be freed immediately rather than waiting for the hold to
     * expire naturally).
     */
    @Transactional
    public void cancelReservationInternal(Long reservationId) {
        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id: " + reservationId));
        doCancel(reservation);
    }

    private void doCancel(Reservation reservation) {
        if (reservation.getStatus() == ReservationStatus.CANCELLED || reservation.getStatus() == ReservationStatus.EXPIRED) {
            throw new ConflictException("This reservation is already " + reservation.getStatus().name().toLowerCase() + ".");
        }

        List<Seat> seats = seatsFor(reservation.getId());

        reservation.setStatus(ReservationStatus.CANCELLED);
        reservationRepository.save(reservation);
        reservationSeatRepository.releaseSeatsForReservation(reservation.getId());

        deleteRedisHoldMarker(reservation.getId());

        List<SeatStatusUpdate> updates = seats.stream()
                .map(seat -> new SeatStatusUpdate(seat.getId(), "AVAILABLE"))
                .toList();
        seatStatusPublisher.publish(reservation.getShowtime().getId(), updates);
    }

    // ------------------------------------------------------------------
    // Reads
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<ReservationResponse> listMyReservations(Long userId) {
        return reservationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(r -> toResponse(r, seatsFor(r.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ReservationResponse getReservation(Long userId, Long reservationId) {
        Reservation reservation = findOwnedReservationOrThrow(userId, reservationId);
        return toResponse(reservation, seatsFor(reservationId));
    }

    /**
     * Exposes the ownership-checked entity lookup to other services (namely
     * PaymentService, which needs the real Reservation entity — total
     * price, status, expiry — to create a Razorpay order) without
     * duplicating the ownership-check logic in two places.
     */
    @Transactional(readOnly = true)
    public Reservation getOwnedReservationEntityOrThrow(Long userId, Long reservationId) {
        return findOwnedReservationOrThrow(userId, reservationId);
    }

    // ------------------------------------------------------------------
    // Auto-expiry (called by ReservationExpiryJob on a schedule)
    // ------------------------------------------------------------------
    @Transactional
    public int expireStaleHolds() {
        List<Long> staleIds = reservationRepository.findStaleHeldReservationIds(LocalDateTime.now());
        if (staleIds.isEmpty()) {
            return 0;
        }

        // Fetch which seats are about to be released, grouped by showtime,
        // BEFORE the bulk update — the bulk UPDATE itself doesn't tell us
        // which rows it touched, and a stale batch can span multiple
        // showtimes at once.
        List<ReservationSeat> seatsBeingReleased = reservationSeatRepository.findHeldSeatsForReservations(staleIds);
        Map<Long, List<SeatStatusUpdate>> updatesByShowtimeId = seatsBeingReleased.stream()
                .collect(Collectors.groupingBy(
                        rs -> rs.getShowtime().getId(),
                        Collectors.mapping(rs -> new SeatStatusUpdate(rs.getSeat().getId(), "AVAILABLE"), Collectors.toList())
                ));

        reservationSeatRepository.releaseSeatsForReservations(staleIds);
        int updated = reservationRepository.markExpired(staleIds);

        for (Long id : staleIds) {
            deleteRedisHoldMarker(id);
        }

        updatesByShowtimeId.forEach(seatStatusPublisher::publish);

        log.info("Expired {} stale HELD reservation(s) and released their seats", updated);
        return updated;
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------
    private void deleteRedisHoldMarker(Long reservationId) {
        try {
            redisTemplate.delete(REDIS_HOLD_KEY_PREFIX + reservationId);
        } catch (Exception ex) {
            log.warn("Could not delete hold marker from Redis for reservation {}: {}", reservationId, ex.getMessage());
        }
    }

    private List<Seat> seatsFor(Long reservationId) {
        return reservationSeatRepository.findByReservationId(reservationId).stream()
                .map(ReservationSeat::getSeat)
                .toList();
    }

    private Reservation findOwnedReservationOrThrow(Long userId, Long reservationId) {
        // Deliberately 404s (not 403) if the reservation belongs to someone
        // else, so we don't reveal that a given reservation ID exists.
        return reservationRepository.findByIdAndUserId(reservationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with id: " + reservationId));
    }

    private ReservationResponse toResponse(Reservation reservation, List<Seat> seats) {
        Showtime showtime = reservation.getShowtime();
        List<ReservationSeatInfo> seatInfos = seats.stream().map(ReservationSeatInfo::from).toList();

        return new ReservationResponse(
                reservation.getId(),
                showtime.getId(),
                showtime.getMovie().getTitle(),
                showtime.getRoom().getTheater().getName(),
                showtime.getRoom().getName(),
                showtime.getStartTime(),
                reservation.getStatus(),
                reservation.getTotalPrice(),
                reservation.getExpiresAt(),
                reservation.getCreatedAt(),
                seatInfos
        );
    }
}
