-- V1: Bootstrap migration.
-- Purpose: prove Flyway is wired up correctly against Postgres.
-- The real domain schema (movies, theaters, showtimes, reservations, etc.)
-- will be added in Milestone M1 as V2__schema.sql and following files.

CREATE TABLE app_meta (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) NOT NULL UNIQUE,
    value VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO app_meta (key, value) VALUES ('schema_bootstrap', 'ok');
