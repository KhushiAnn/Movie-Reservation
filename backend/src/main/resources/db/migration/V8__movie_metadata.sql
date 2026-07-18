-- V8: Richer movie metadata so listings feel like a real catalog rather
-- than bare-bones test data.

ALTER TABLE movies ADD COLUMN release_date DATE;
ALTER TABLE movies ADD COLUMN language VARCHAR(50);
ALTER TABLE movies ADD COLUMN director VARCHAR(150);
ALTER TABLE movies ADD COLUMN certification VARCHAR(20);
ALTER TABLE movies ADD COLUMN rating NUMERIC(3, 1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10));
