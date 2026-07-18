-- V10: Expand the catalog so the site feels like a real, populated cinema
-- rather than a sparse test fixture. Adds more movies (with full metadata),
-- a third theater with rooms + seats, and a generous spread of showtimes
-- including several TODAY, so the browse/seat-map flows have plenty to show
-- immediately after a fresh `docker compose down -v`.

-- ============================================================
-- MORE MOVIES (with the V8 metadata columns populated directly)
-- ============================================================
INSERT INTO movies (title, description, duration_minutes, genre, actors, poster_url, trailer_url, release_date, language, director, certification, rating, active) VALUES
    ('Neon Requiem', 'A memory-hacker uncovers a conspiracy buried in her own past.', 134, 'Sci-Fi', 'Ava Lindqvist, Kwame Boateng, Sofia Marchetti', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-04-18', 'English', 'Nadia Rahman', 'PG-13', 8.4, true),
    ('The Salt Coast', 'A widowed fisherman and his estranged daughter rebuild a life by the sea.', 118, 'Drama', 'Eoin Gallagher, Mia Sørensen', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-02-27', 'English', 'Colm Byrne', 'PG', 8.2, true),
    ('Double Booked', 'A wedding planner accidentally books two weddings in the same venue.', 101, 'Comedy', 'Rina Kapoor, Danny Alvarez', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-05-30', 'English', 'Grace Uwimana', 'PG', 7.1, true),
    ('Ironwood', 'A frontier blacksmith takes up arms to defend her town one last time.', 126, 'Action', 'Willa Hunt, Diego Salcedo, Marcus Kane', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-06-20', 'English', 'Theo Larsson', 'R', 7.9, true),
    ('The Glass Orchard', 'A botanist discovers a greenhouse that grows impossible memories.', 121, 'Fantasy', 'Hana Yamamoto, Oliver Reed', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-03-14', 'English', 'Isabelle Moreau', 'PG-13', 8.6, true),
    ('Zero Hour Protocol', 'An analyst has 100 minutes to stop a cascading grid failure.', 109, 'Thriller', 'Sam Okonkwo, Nina Volkova', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-07-10', 'English', 'Ravi Deshpande', 'PG-13', 7.7, true),
    ('Paper Lanterns', 'Two pen pals finally meet during a summer festival.', 96, 'Romance', 'Yuna Park, Leo Bianchi', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-02-14', 'English', 'Mei Lin Chow', 'PG', 8.0, true),
    ('Deep Field', 'Astronomers receive a signal that rewrites everything we know.', 137, 'Sci-Fi', 'Amara Diallo, Henrik Sundqvist', NULL, 'https://www.youtube.com/embed/aqz-KE-bpKQ', DATE '2026-06-05', 'English', 'Julian Vega', 'PG-13', 8.8, true);

-- ============================================================
-- A THIRD THEATER + ROOMS + SEATS
-- ============================================================
INSERT INTO theaters (name, location) VALUES
    ('Grand Palace Cinemas', '900 Hilltop Ave, Springfield');

INSERT INTO rooms (theater_id, name) VALUES
    ((SELECT id FROM theaters WHERE name = 'Grand Palace Cinemas'), 'Auditorium 1'),
    ((SELECT id FROM theaters WHERE name = 'Grand Palace Cinemas'), 'Auditorium 2'),
    ((SELECT id FROM theaters WHERE name = 'Grand Palace Cinemas'), 'IMAX Hall');

-- Seats for the three new rooms: a 6-row (A-F) x 10-seat grid, with rows
-- E and F as VIP. (Slightly bigger than the V3 rooms, befitting a "grand" venue.)
INSERT INTO seats (room_id, row_label, seat_number, seat_type)
SELECT
    r.id,
    row_letter,
    seat_num,
    CASE WHEN row_letter IN ('E', 'F') THEN 'VIP' ELSE 'STANDARD' END
FROM rooms r
JOIN theaters t ON t.id = r.theater_id AND t.name = 'Grand Palace Cinemas'
CROSS JOIN (VALUES ('A'), ('B'), ('C'), ('D'), ('E'), ('F')) AS rows(row_letter)
CROSS JOIN generate_series(1, 10) AS seat_num;

-- ============================================================
-- LOTS MORE SHOWTIMES
--
-- IMPORTANT: V3__seed_data.sql seeds its showtimes using
-- `now() + interval 'N days' + interval 'H hours'` (NOT date-truncated),
-- so its exact clock time shifts depending on what time of day the
-- migration happens to run — it is NOT predictable/alignable against.
-- V3 uses only 4 rooms: Room 1, Room 2, Room A, Room B, on days +1/+2/+3.
--
-- To make this migration collision-proof against that unpredictable
-- V3 timing (rather than guessing at exact offsets and risking the same
-- exclusion-constraint failure again), this migration:
--   - Puts ALL of today's (day+0) showtimes in the OLD rooms — V3 has
--     zero entries on day+0, in any room, guaranteed.
--   - Puts ALL future-day (day+1 onward) showtimes in the NEW rooms only
--     (Auditorium 1/2, IMAX Hall) — V3 never touches these rooms, on any
--     day, so there is no possible overlap regardless of V3's exact timing.
-- ============================================================
INSERT INTO showtimes (movie_id, room_id, start_time, end_time, base_price, status)
SELECT
    m.id,
    r.id,
    s.start_time,
    s.start_time + (m.duration_minutes || ' minutes')::interval,
    s.base_price,
    'ACTIVE'
FROM (VALUES
    -- TODAY — old rooms only (safe: V3 never schedules day+0)
    ('Neon Requiem',         'Room 1', date_trunc('day', now()) + interval '11 hours', 14.00),
    ('Neon Requiem',         'Room 1', date_trunc('day', now()) + interval '20 hours', 15.50),
    ('Double Booked',        'Room 2', date_trunc('day', now()) + interval '13 hours', 9.50),
    ('The Salt Coast',       'Room A', date_trunc('day', now()) + interval '12 hours', 11.00),
    ('Ironwood',              'Room B', date_trunc('day', now()) + interval '18 hours', 12.50),
    -- TODAY — new rooms too (also safe, V3 never touches these at all)
    ('Deep Field',            'IMAX Hall',    date_trunc('day', now()) + interval '10 hours', 16.50),
    ('Deep Field',            'IMAX Hall',    date_trunc('day', now()) + interval '19 hours', 18.00),
    ('The Glass Orchard',     'Auditorium 1', date_trunc('day', now()) + interval '11 hours', 12.50),
    ('Zero Hour Protocol',    'Auditorium 2', date_trunc('day', now()) + interval '14 hours', 11.50),
    -- TOMORROW — new rooms only
    ('Neon Requiem',          'IMAX Hall',    date_trunc('day', now()) + interval '1 day' + interval '14 hours', 15.00),
    ('Ironwood',               'IMAX Hall',    date_trunc('day', now()) + interval '1 day' + interval '21 hours', 17.00),
    ('The Glass Orchard',      'Auditorium 1', date_trunc('day', now()) + interval '1 day' + interval '11 hours', 12.50),
    ('Paper Lanterns',         'Auditorium 2', date_trunc('day', now()) + interval '1 day' + interval '16 hours', 10.00),
    -- DAY AFTER — new rooms only
    ('Zero Hour Protocol',     'IMAX Hall',    date_trunc('day', now()) + interval '2 days' + interval '14 hours', 16.50),
    ('The Salt Coast',         'Auditorium 1', date_trunc('day', now()) + interval '2 days' + interval '15 hours', 11.00),
    ('Double Booked',          'Auditorium 2', date_trunc('day', now()) + interval '2 days' + interval '18 hours', 9.50),
    -- DAY+3 — new rooms only
    ('Deep Field',             'IMAX Hall',    date_trunc('day', now()) + interval '3 days' + interval '13 hours', 16.50),
    ('Paper Lanterns',         'Auditorium 1', date_trunc('day', now()) + interval '3 days' + interval '17 hours', 10.00)
) AS s(movie_title, room_name, start_time, base_price)
JOIN movies m ON m.title = s.movie_title
JOIN rooms r ON r.name = s.room_name;
