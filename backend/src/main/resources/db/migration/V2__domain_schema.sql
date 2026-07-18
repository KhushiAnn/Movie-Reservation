-- V2: Core domain schema.
-- Covers Milestone M1 from CLAUDE.md.

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    created_at    TIMESTAMP    NOT NULL DEFAULT now()
);

-- ============================================================
-- MOVIES
-- ============================================================
CREATE TABLE movies (
    id                BIGSERIAL PRIMARY KEY,
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    duration_minutes  INT          NOT NULL CHECK (duration_minutes > 0),
    genre             VARCHAR(100),
    actors            TEXT,                 -- comma-separated for now; normalize into its own table later if needed
    poster_url        VARCHAR(500),
    active            BOOLEAN      NOT NULL DEFAULT true,
    created_at        TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE INDEX idx_movies_genre  ON movies (genre);
CREATE INDEX idx_movies_active ON movies (active);

-- ============================================================
-- THEATERS / ROOMS / SEATS
-- ============================================================
CREATE TABLE theaters (
    id       BIGSERIAL PRIMARY KEY,
    name     VARCHAR(255) NOT NULL,
    location VARCHAR(255)
);

CREATE TABLE rooms (
    id         BIGSERIAL PRIMARY KEY,
    theater_id BIGINT NOT NULL REFERENCES theaters (id) ON DELETE CASCADE,
    name       VARCHAR(100) NOT NULL,
    UNIQUE (theater_id, name)
);

CREATE TABLE seats (
    id           BIGSERIAL PRIMARY KEY,
    room_id      BIGINT NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
    row_label    VARCHAR(5)  NOT NULL,
    seat_number  INT         NOT NULL,
    seat_type    VARCHAR(20) NOT NULL DEFAULT 'STANDARD'
                 CHECK (seat_type IN ('STANDARD', 'VIP', 'ACCESSIBLE')),
    UNIQUE (room_id, row_label, seat_number)
);

CREATE INDEX idx_seats_room ON seats (room_id);

-- ============================================================
-- SHOWTIMES (the recurring schedule instances)
-- ============================================================
CREATE TABLE showtimes (
    id          BIGSERIAL PRIMARY KEY,
    movie_id    BIGINT NOT NULL REFERENCES movies (id) ON DELETE CASCADE,
    room_id     BIGINT NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
    start_time  TIMESTAMP NOT NULL,
    end_time    TIMESTAMP NOT NULL,
    base_price  NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0),
    status      VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                CHECK (status IN ('ACTIVE', 'CANCELLED', 'COMPLETED')),
    created_at  TIMESTAMP NOT NULL DEFAULT now(),
    CHECK (end_time > start_time)
);

CREATE INDEX idx_showtimes_movie      ON showtimes (movie_id);
CREATE INDEX idx_showtimes_room       ON showtimes (room_id);
CREATE INDEX idx_showtimes_start_time ON showtimes (start_time);

-- Prevent two showtimes from overlapping in the same room.
-- Requires btree_gist for the exclusion constraint on a range type.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE showtimes
    ADD CONSTRAINT no_overlapping_showtimes_per_room
    EXCLUDE USING gist (
        room_id WITH =,
        tsrange(start_time, end_time) WITH &&
    ) WHERE (status = 'ACTIVE');

-- ============================================================
-- RESERVATIONS
-- ============================================================
CREATE TABLE reservations (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users (id),
    showtime_id  BIGINT NOT NULL REFERENCES showtimes (id),
    status       VARCHAR(20) NOT NULL DEFAULT 'HELD'
                 CHECK (status IN ('HELD', 'CONFIRMED', 'CANCELLED', 'EXPIRED')),
    total_price  NUMERIC(10, 2) NOT NULL DEFAULT 0,
    created_at   TIMESTAMP NOT NULL DEFAULT now(),
    expires_at   TIMESTAMP          -- only relevant while status = HELD
);

CREATE INDEX idx_reservations_user      ON reservations (user_id);
CREATE INDEX idx_reservations_showtime  ON reservations (showtime_id);
CREATE INDEX idx_reservations_status    ON reservations (status);

-- ============================================================
-- RESERVATION_SEATS (the actual seat locks — this is the table
-- that prevents double-booking)
-- ============================================================
CREATE TABLE reservation_seats (
    id              BIGSERIAL PRIMARY KEY,
    reservation_id  BIGINT NOT NULL REFERENCES reservations (id) ON DELETE CASCADE,
    showtime_id     BIGINT NOT NULL REFERENCES showtimes (id),
    seat_id         BIGINT NOT NULL REFERENCES seats (id),
    status          VARCHAR(20) NOT NULL DEFAULT 'HELD'
                    CHECK (status IN ('HELD', 'CONFIRMED', 'RELEASED'))
);

CREATE INDEX idx_reservation_seats_reservation ON reservation_seats (reservation_id);

-- THE key constraint: only one active (HELD or CONFIRMED) row per
-- (showtime_id, seat_id) is allowed at a time. This is what actually
-- guarantees no double-booking, regardless of application-level bugs.
CREATE UNIQUE INDEX uq_active_seat_per_showtime
    ON reservation_seats (showtime_id, seat_id)
    WHERE (status IN ('HELD', 'CONFIRMED'));

-- ============================================================
-- PAYMENTS
-- ============================================================
CREATE TABLE payments (
    id                        BIGSERIAL PRIMARY KEY,
    reservation_id            BIGINT NOT NULL REFERENCES reservations (id),
    stripe_payment_intent_id  VARCHAR(255),
    amount                    NUMERIC(10, 2) NOT NULL,
    status                    VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                              CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED')),
    paid_at                   TIMESTAMP
);

CREATE INDEX idx_payments_reservation ON payments (reservation_id);
