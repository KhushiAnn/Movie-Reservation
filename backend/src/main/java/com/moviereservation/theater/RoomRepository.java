package com.moviereservation.theater;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findByTheaterId(Long theaterId);

    Optional<Room> findByIdAndTheaterId(Long roomId, Long theaterId);

    boolean existsByTheaterIdAndName(Long theaterId, String name);
}
