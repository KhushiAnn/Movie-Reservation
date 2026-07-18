-- V5: Add trailer support to movies, for the movie details page's
-- embedded trailer player (M10 frontend enhancement).

ALTER TABLE movies ADD COLUMN trailer_url VARCHAR(500);
