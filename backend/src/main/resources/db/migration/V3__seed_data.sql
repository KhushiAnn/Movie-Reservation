-- V3: Seed data for local development / manual testing.
-- Not meant for production use.

-- ============================================================
-- USERS
-- NOTE: password_hash below is a PLACEHOLDER, not a real bcrypt hash —
-- these two rows exist only so FK constraints on reservations/payments
-- have valid user_id values to reference in later milestones (M5+ testing).
-- Do NOT try to log in as these users; you can't, the hash won't verify.
-- To test login (M2), register a real account via POST /api/auth/register.
-- ============================================================
INSERT INTO users (name, email, password_hash, role) VALUES
    ('Admin User', 'admin@example.com', '$2a$10$7EqJtq98hPqEX7fNZaFWoOa1Ml3M0Q6IuNfF6iPqzYq5o8yV4h0Hy', 'ADMIN'),
    ('Jane Doe',   'jane@example.com',  '$2a$10$7EqJtq98hPqEX7fNZaFWoOa1Ml3M0Q6IuNfF6iPqzYq5o8yV4h0Hy', 'USER');

-- ============================================================
-- THEATERS + ROOMS
-- ============================================================
INSERT INTO theaters (name, location) VALUES
    ('Downtown Cineplex', '123 Main St, Springfield'),
    ('Riverside Multiplex', '45 River Rd, Springfield');

INSERT INTO rooms (theater_id, name) VALUES
    ((SELECT id FROM theaters WHERE name = 'Downtown Cineplex'), 'Room 1'),
    ((SELECT id FROM theaters WHERE name = 'Downtown Cineplex'), 'Room 2'),
    ((SELECT id FROM theaters WHERE name = 'Riverside Multiplex'), 'Room A'),
    ((SELECT id FROM theaters WHERE name = 'Riverside Multiplex'), 'Room B');

-- ============================================================
-- SEATS
-- Generates a 5-row (A-E) x 8-seat grid for every room.
-- Row E is marked VIP, everything else STANDARD, as an example
-- of mixed seat types.
-- ============================================================
INSERT INTO seats (room_id, row_label, seat_number, seat_type)
SELECT
    r.id,
    row_letter,
    seat_num,
    CASE WHEN row_letter = 'E' THEN 'VIP' ELSE 'STANDARD' END
FROM rooms r
CROSS JOIN (VALUES ('A'), ('B'), ('C'), ('D'), ('E')) AS rows(row_letter)
CROSS JOIN generate_series(1, 8) AS seat_num;

-- ============================================================
-- MOVIES
-- ============================================================
INSERT INTO movies (title, description, duration_minutes, genre, actors, poster_url, active) VALUES
    ('The Last Horizon', 'A crew races to stop a collapsing star from destroying Earth.', 128, 'Sci-Fi', 'Maria Chen, Tom Ellery, Priya Nair', NULL, true),
    ('Quiet Streets', 'A detective investigates a string of disappearances in a small town.', 105, 'Thriller', 'James Okafor, Lena Voss', NULL, true),
    ('Comedy of Errors Inc.', 'Two rival startup founders are forced to share an office.', 98, 'Comedy', 'Alicia Ruiz, Ben Foster', NULL, true),
    ('Paths We Choose', 'A family drama spanning three generations.', 142, 'Drama', 'Grace Kim, Robert Hale, Yuki Tanaka', NULL, true),
    ('Midnight Circuit', 'An underground street-racing crew pulls one last job.', 112, 'Action', 'Marcus Reyes, Dana Whitfield', NULL, true);

-- ============================================================
-- SHOWTIMES
-- A handful of showtimes over the next 3 days across different
-- rooms, enough to exercise search/filter and seat-map endpoints later.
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
    ('The Last Horizon',       'Room 1', now() + interval '1 day' + interval '18 hours', 12.50),
    ('The Last Horizon',       'Room A', now() + interval '2 days' + interval '20 hours', 12.50),
    ('Quiet Streets',          'Room 2', now() + interval '1 day' + interval '19 hours', 10.00),
    ('Comedy of Errors Inc.',  'Room B', now() + interval '1 day' + interval '17 hours', 9.50),
    ('Paths We Choose',        'Room 1', now() + interval '2 days' + interval '15 hours', 11.00),
    ('Midnight Circuit',       'Room A', now() + interval '3 days' + interval '21 hours', 13.00)
) AS s(movie_title, room_name, start_time, base_price)
JOIN movies m ON m.title = s.movie_title
JOIN rooms r ON r.name = s.room_name;
