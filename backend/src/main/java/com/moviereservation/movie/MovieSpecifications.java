package com.moviereservation.movie;

import org.springframework.data.jpa.domain.Specification;

import java.util.List;

public final class MovieSpecifications {

    private MovieSpecifications() {
    }

    public static Specification<Movie> isActive() {
        return (root, query, cb) -> cb.isTrue(root.get("active"));
    }

    public static Specification<Movie> hasKeyword(String keyword) {
        String pattern = "%" + keyword.toLowerCase() + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.get("title")), pattern);
    }

    public static Specification<Movie> hasGenre(String genre) {
        return (root, query, cb) -> cb.equal(cb.lower(root.get("genre")), genre.toLowerCase());
    }

    public static Specification<Movie> hasActor(String actor) {
        String pattern = "%" + actor.toLowerCase() + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.get("actors")), pattern);
    }

    public static Specification<Movie> hasIdIn(List<Long> ids) {
        return (root, query, cb) -> root.get("id").in(ids);
    }
}
