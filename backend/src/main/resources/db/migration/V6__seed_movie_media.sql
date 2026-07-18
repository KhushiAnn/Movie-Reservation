-- V6: Give the seeded movies real (placeholder) poster images and a
-- trailer URL, so the frontend has something to actually render.
--
-- Posters use picsum.photos (freely licensed placeholder photography,
-- seeded per movie title so each one is stable/consistent, not random
-- stock photos of anything resembling an actual film poster - just
-- enough to demonstrate the UI with real images instead of blank icons).
--
-- Trailer uses the Blender Foundation's "Big Buck Bunny" trailer, which
-- is Creative Commons licensed (CC BY 3.0) - safe to embed as placeholder
-- content for every seeded movie, since using real studio trailers for
-- these fictional titles would be misleading and copyright-risky.
--
-- Replace these via the admin UI with real posters/trailers for actual use.

UPDATE movies SET
    poster_url = 'https://picsum.photos/seed/' || replace(lower(title), ' ', '-') || '/500/750',
    trailer_url = 'https://www.youtube.com/embed/aqz-KE-bpKQ';
