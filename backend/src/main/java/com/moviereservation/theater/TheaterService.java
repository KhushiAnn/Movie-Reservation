package com.moviereservation.theater;

import com.moviereservation.common.exception.ConflictException;
import com.moviereservation.common.exception.ResourceNotFoundException;
import com.moviereservation.theater.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class TheaterService {

    private final TheaterRepository theaterRepository;
    private final RoomRepository roomRepository;
    private final SeatRepository seatRepository;

    // ------------------------------------------------------------------
    // THEATERS
    // ------------------------------------------------------------------
    public List<TheaterResponse> listTheaters() {
        return theaterRepository.findAll().stream().map(TheaterResponse::from).toList();
    }

    public TheaterResponse getTheater(Long theaterId) {
        return TheaterResponse.from(findTheaterOrThrow(theaterId));
    }

    @Transactional
    public TheaterResponse createTheater(TheaterRequest request) {
        Theater theater = Theater.builder()
                .name(request.name())
                .location(request.location())
                .build();
        return TheaterResponse.from(theaterRepository.save(theater));
    }

    @Transactional
    public TheaterResponse updateTheater(Long theaterId, TheaterRequest request) {
        Theater theater = findTheaterOrThrow(theaterId);
        theater.setName(request.name());
        theater.setLocation(request.location());
        return TheaterResponse.from(theaterRepository.save(theater));
    }

    @Transactional
    public void deleteTheater(Long theaterId) {
        Theater theater = findTheaterOrThrow(theaterId);
        try {
            // Rooms cascade-delete at the DB level (ON DELETE CASCADE), and
            // showtimes cascade from rooms too — but reservations do NOT
            // cascade from showtimes, so Postgres itself will reject this
            // delete with a FK violation if any booking exists downstream.
            theaterRepository.delete(theater);
            theaterRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "Cannot delete theater '" + theater.getName() +
                    "': one or more of its rooms has showtimes with existing reservations.");
        }
    }

    // ------------------------------------------------------------------
    // ROOMS
    // ------------------------------------------------------------------
    @Transactional(readOnly = true)
    public List<RoomResponse> listRooms(Long theaterId) {
        findTheaterOrThrow(theaterId); // 404 early if the theater itself doesn't exist
        return roomRepository.findByTheaterId(theaterId).stream()
                .map(room -> RoomResponse.from(room, seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(room.getId()).size()))
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse getRoom(Long theaterId, Long roomId) {
        Room room = findRoomOrThrow(theaterId, roomId);
        long seatCount = seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(roomId).size();
        return RoomResponse.from(room, seatCount);
    }

    @Transactional
    public RoomResponse createRoom(Long theaterId, RoomRequest request) {
        Theater theater = findTheaterOrThrow(theaterId);

        if (roomRepository.existsByTheaterIdAndName(theaterId, request.name())) {
            throw new ConflictException(
                    "Theater '" + theater.getName() + "' already has a room named '" + request.name() + "'");
        }

        Room room = Room.builder()
                .theater(theater)
                .name(request.name())
                .build();
        Room saved = roomRepository.save(room);
        return RoomResponse.from(saved, 0);
    }

    @Transactional
    public RoomResponse updateRoom(Long theaterId, Long roomId, RoomRequest request) {
        Room room = findRoomOrThrow(theaterId, roomId);
        room.setName(request.name());
        Room saved = roomRepository.save(room);
        long seatCount = seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(roomId).size();
        return RoomResponse.from(saved, seatCount);
    }

    @Transactional
    public void deleteRoom(Long theaterId, Long roomId) {
        Room room = findRoomOrThrow(theaterId, roomId);
        try {
            // Same DB-level safety net as deleteTheater: showtimes cascade
            // from the room, but reservations do not cascade from showtimes,
            // so an existing booking blocks this delete automatically.
            roomRepository.delete(room);
            roomRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "Cannot delete room '" + room.getName() + "': it has showtimes with existing reservations.");
        }
    }

    // ------------------------------------------------------------------
    // SEATS — generation logic
    // ------------------------------------------------------------------
    public List<SeatResponse> listSeats(Long theaterId, Long roomId) {
        findRoomOrThrow(theaterId, roomId);
        return seatRepository.findByRoomIdOrderByRowLabelAscSeatNumberAsc(roomId).stream()
                .map(SeatResponse::from)
                .toList();
    }

    @Transactional
    public List<SeatResponse> generateSeats(Long theaterId, Long roomId, GenerateSeatsRequest request) {
        Room room = findRoomOrThrow(theaterId, roomId);

        if (seatRepository.existsByRoomId(roomId)) {
            throw new ConflictException(
                    "Room '" + room.getName() + "' already has seats. Clear them first (DELETE the seats endpoint) before regenerating.");
        }

        Set<String> vipRows = request.vipRowLabels() == null
                ? Set.of()
                : Set.copyOf(request.vipRowLabels().stream().map(String::toUpperCase).toList());

        List<Seat> seats = new ArrayList<>();
        for (int rowIndex = 0; rowIndex < request.rowCount(); rowIndex++) {
            String rowLabel = toRowLabel(rowIndex);
            SeatType seatType = vipRows.contains(rowLabel) ? SeatType.VIP : SeatType.STANDARD;

            for (int seatNumber = 1; seatNumber <= request.seatsPerRow(); seatNumber++) {
                seats.add(Seat.builder()
                        .room(room)
                        .rowLabel(rowLabel)
                        .seatNumber(seatNumber)
                        .seatType(seatType)
                        .build());
            }
        }

        List<Seat> saved = seatRepository.saveAll(seats);
        return saved.stream().map(SeatResponse::from).toList();
    }

    @Transactional
    public void clearSeats(Long theaterId, Long roomId) {
        Room room = findRoomOrThrow(theaterId, roomId);
        try {
            // seats.id is referenced by reservation_seats without ON DELETE
            // CASCADE (see V2__domain_schema.sql), so Postgres blocks this
            // if any seat in the room has ever been part of a reservation.
            seatRepository.deleteByRoomId(roomId);
            seatRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    "Cannot clear seats for room '" + room.getName() + "': some seats have existing reservations.");
        }
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /** 0 -> "A", 1 -> "B", ..., 25 -> "Z". Capped at 26 rows via @Max on the request DTO. */
    private String toRowLabel(int index) {
        return String.valueOf((char) ('A' + index));
    }

    private Theater findTheaterOrThrow(Long theaterId) {
        return theaterRepository.findById(theaterId)
                .orElseThrow(() -> new ResourceNotFoundException("Theater not found with id: " + theaterId));
    }

    private Room findRoomOrThrow(Long theaterId, Long roomId) {
        return roomRepository.findByIdAndTheaterId(roomId, theaterId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room not found with id " + roomId + " in theater " + theaterId));
    }
}
