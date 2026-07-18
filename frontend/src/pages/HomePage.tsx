import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { movieApi } from "../api/movieApi";
import { MovieCard } from "../components/movies/MovieCard";
import { GeneratedPoster } from "../components/movies/GeneratedPoster";
import { ErrorBanner, PrimaryButton, Spinner } from "../components/common/UI";
import { ApiError } from "../lib/apiClient";
import type { Movie } from "../types/movie";

const HERO_ROTATE_MS = 6000;
const FEATURED_COUNT = 5;

function useHeroCarousel(featured: Movie[]) {
  const [index, setIndex] = useState(0);
  const timerRef = useRef<number | null>(null);

  function resetTimer() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (featured.length <= 1) return;
    timerRef.current = window.setInterval(() => {
      setIndex((i) => (i + 1) % featured.length);
    }, HERO_ROTATE_MS);
  }

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featured.length]);

  function goTo(i: number) {
    setIndex(i);
    resetTimer();
  }

  return { index, goTo };
}

export function HomePage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [featured, setFeatured] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [genre, setGenre] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Featured carousel data is fetched once, independent of the filterable
  // grid below, so searching/filtering doesn't disturb the rotating hero.
  useEffect(() => {
    movieApi
      .search({ size: FEATURED_COUNT })
      .then((res) => setFeatured(res.content))
      .catch(() => {
        /* hero is decorative - fail silently, grid below still works */
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    movieApi
      .search({ keyword: keyword || undefined, genre: genre || undefined, date: date || undefined, page, size: 12 })
      .then((res) => {
        if (cancelled) return;
        setMovies(res.content);
        setTotalPages(res.totalPages);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Could not load movies.");
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, genre, date, page]);

  const { index: heroIndex, goTo: goToHero } = useHeroCarousel(featured);
  const activeHero = featured[heroIndex];

  const genres = ["", "Sci-Fi", "Thriller", "Comedy", "Drama", "Action"];

  return (
    <div>
      {/* Rotating cinematic hero */}
      <div className="relative h-[420px] md:h-[480px] w-full overflow-hidden -mt-16">
        {featured.map((movie, i) => (
          <div
            key={movie.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              i === heroIndex ? "opacity-100" : "opacity-0"
            }`}
          >
            {movie.posterUrl ? (
              <img
                src={movie.posterUrl}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover object-top scale-105 blur-sm"
              />
            ) : (
              <div className="w-full h-full scale-105 blur-sm">
                <GeneratedPoster title={movie.title} genre={movie.genre} className="w-full h-full" />
              </div>
            )}
          </div>
        ))}
        {featured.length === 0 && <div className="absolute inset-0 bg-gradient-to-b from-surface-container to-surface" />}

        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-surface/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface/90 via-surface/40 to-transparent" />

        <div className="relative max-w-[1280px] mx-auto px-4 md:px-6 h-full flex flex-col justify-end pb-12 pt-32">
          <span
            key={`eyebrow-${heroIndex}`}
            className="text-xs uppercase tracking-[0.3em] text-primary font-semibold mb-3 animate-fade-in-up opacity-0"
          >
            Now Showing
          </span>
          <h1
            key={`title-${heroIndex}`}
            className="font-display text-5xl md:text-7xl text-on-surface tracking-wide mb-3 max-w-2xl animate-fade-in-up opacity-0 [animation-delay:100ms]"
          >
            {activeHero ? activeHero.title : "Your next cinematic escape awaits"}
          </h1>
          <p
            key={`desc-${heroIndex}`}
            className="text-on-surface-variant max-w-xl mb-6 line-clamp-2 animate-fade-in-up opacity-0 [animation-delay:200ms]"
          >
            {activeHero?.description ?? "Book premium seats for the best movies playing near you."}
          </p>
          {activeHero && (
            <div className="flex items-center gap-6 animate-fade-in-up opacity-0 [animation-delay:300ms]">
              <Link to={`/movies/${activeHero.id}`}>
                <PrimaryButton className="flex items-center gap-2 w-fit">
                  <span className="material-symbols-outlined text-lg">confirmation_number</span>
                  Book Now
                </PrimaryButton>
              </Link>

              {featured.length > 1 && (
                <div className="flex items-center gap-2">
                  {featured.map((m, i) => (
                    <button
                      key={m.id}
                      onClick={() => goToHero(i)}
                      aria-label={`Show ${m.title}`}
                      className={`h-1.5 rounded-full transition-all ${
                        i === heroIndex ? "w-6 bg-primary" : "w-1.5 bg-on-surface-variant/30 hover:bg-on-surface-variant/60"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
        <div className="flex flex-wrap gap-3 mb-8">
          <div className="flex-1 min-w-[200px] relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg pointer-events-none">
              search
            </span>
            <input
              value={keyword}
              onChange={(e) => {
                setPage(0);
                setKeyword(e.target.value);
              }}
              placeholder="Search movies…"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-container border border-hairline text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary transition-colors font-poppins text-sm"
            />
          </div>
          <select
            value={genre}
            onChange={(e) => {
              setPage(0);
              setGenre(e.target.value);
            }}
            className="px-4 py-2.5 rounded-lg bg-surface-container border border-hairline text-on-surface focus:outline-none focus:border-primary transition-colors font-poppins text-sm"
          >
            {genres.map((g) => (
              <option key={g} value={g}>
                {g || "All genres"}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setPage(0);
              setDate(e.target.value);
            }}
            className="px-4 py-2.5 rounded-lg bg-surface-container border border-hairline text-on-surface focus:outline-none focus:border-primary transition-colors font-poppins text-sm"
          />
        </div>

        {error && <ErrorBanner message={error} />}

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-8 w-8" />
          </div>
        ) : movies.length === 0 ? (
          <p className="text-on-surface-variant text-center py-20">No movies match your search.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {movies.map((movie, i) => (
                <MovieCard key={movie.id} movie={movie} index={i} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 mt-10">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-2 rounded-lg border border-hairline text-on-surface disabled:opacity-40 hover:bg-fill-subtle transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">chevron_left</span>
                </button>
                <span className="text-sm text-on-surface-variant">
                  Page {page + 1} of {totalPages}
                </span>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-2 rounded-lg border border-hairline text-on-surface disabled:opacity-40 hover:bg-fill-subtle transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">chevron_right</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
