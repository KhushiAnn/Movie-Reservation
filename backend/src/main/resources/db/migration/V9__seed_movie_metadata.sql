-- V9: Backfill the seeded movies with realistic-looking metadata, and
-- clear their placeholder picsum.photos poster URLs — the frontend now
-- renders original, generated poster art by default (see
-- GeneratedPoster.tsx) instead of generic stock photography, which reads
-- as much more "real movie poster"-like. Admins can still set a real
-- posterUrl per movie via the admin panel at any time; this only affects
-- movies where posterUrl is null.

UPDATE movies SET
    release_date = CASE title
        WHEN 'The Last Horizon' THEN DATE '2026-05-15'
        WHEN 'Quiet Streets' THEN DATE '2026-03-22'
        WHEN 'Comedy of Errors Inc.' THEN DATE '2026-06-01'
        WHEN 'Paths We Choose' THEN DATE '2026-01-10'
        WHEN 'Midnight Circuit' THEN DATE '2026-07-04'
    END,
    language = 'English',
    director = CASE title
        WHEN 'The Last Horizon' THEN 'Elena Marsh'
        WHEN 'Quiet Streets' THEN 'Daniel Okoye'
        WHEN 'Comedy of Errors Inc.' THEN 'Priya Nair'
        WHEN 'Paths We Choose' THEN 'Hiroshi Tanaka'
        WHEN 'Midnight Circuit' THEN 'Marcus Ford'
    END,
    certification = CASE title
        WHEN 'The Last Horizon' THEN 'PG-13'
        WHEN 'Quiet Streets' THEN 'R'
        WHEN 'Comedy of Errors Inc.' THEN 'PG'
        WHEN 'Paths We Choose' THEN 'PG-13'
        WHEN 'Midnight Circuit' THEN 'PG-13'
    END,
    rating = CASE title
        WHEN 'The Last Horizon' THEN 8.7
        WHEN 'Quiet Streets' THEN 8.1
        WHEN 'Comedy of Errors Inc.' THEN 7.4
        WHEN 'Paths We Choose' THEN 8.9
        WHEN 'Midnight Circuit' THEN 7.8
    END,
    poster_url = NULL;
