package com.moviereservation.showtime;

import org.springframework.data.jpa.domain.Specification;

public final class ShowtimeSpecifications {

    private ShowtimeSpecifications() {
    }

    public static Specification<Showtime> hasMovieId(Long movieId) {
        return (root, query, cb) -> cb.equal(root.get("movie").get("id"), movieId);
    }

    public static Specification<Showtime> hasRoomId(Long roomId) {
        return (root, query, cb) -> cb.equal(root.get("room").get("id"), roomId);
    }

    public static Specification<Showtime> hasStatus(ShowtimeStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }
}
