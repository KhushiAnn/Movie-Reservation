package com.moviereservation.theater;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    List<Seat> findByRoomIdOrderByRowLabelAscSeatNumberAsc(Long roomId);

    boolean existsByRoomId(Long roomId);

    long deleteByRoomId(Long roomId);
}
