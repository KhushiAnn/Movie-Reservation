-- V7: User favorites (wishlist) — lets a logged-in user save movies
-- they're interested in. Real engagement feature, not frontend-only state.

CREATE TABLE favorites (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    movie_id   BIGINT NOT NULL REFERENCES movies (id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    UNIQUE (user_id, movie_id)
);

CREATE INDEX idx_favorites_user ON favorites (user_id);
