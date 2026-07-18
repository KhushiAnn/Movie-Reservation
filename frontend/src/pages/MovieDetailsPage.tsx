import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { movieApi } from "../api/movieApi";
import { ErrorBanner, GhostButton, PrimaryButton, Spinner } from "../components/common/UI";
import { GeneratedPoster } from "../components/movies/GeneratedPoster";
import { ApiError } from "../lib/apiClient";
import { useFavorites } from "../context/FavoritesContext";
import { useAuth } from "../context/AuthContext";
import type { Movie } from "../types/movie";

export function MovieDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trailerPlaying, setTrailerPlaying] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setTrailerPlaying(false);
    movieApi
      .getById(Number(id))
      .then(setMovie)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load this movie."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-16">
        <ErrorBanner message={error ?? "Movie not found."} />
      </div>
    );
  }

  const releaseYear = movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : null;

  return (
    <div>
      {/* Floating back button - sits over the backdrop hero, so it needs its
          own contrast treatment rather than the plain text BackButton style */}
      <button
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
        aria-label="Go back"
        className="fixed top-20 left-4 md:left-6 z-30 w-10 h-10 rounded-full bg-surface-dim/60 backdrop-blur-sm border border-hairline flex items-center justify-center text-on-surface hover:bg-surface-dim/80 transition-colors"
      >
        <span className="material-symbols-outlined text-xl">arrow_back</span>
      </button>

      {/* Backdrop hero */}
      <div className="relative h-64 md:h-80 w-full overflow-hidden -mt-16">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-top scale-105 blur-md opacity-60 animate-fade-in"
          />
        ) : (
          <div className="absolute inset-0 opacity-50 blur-md scale-105">
            <GeneratedPoster title={movie.title} genre={movie.genre} className="w-full h-full" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-surface/30" />
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 -mt-40 relative pb-16">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-8">
          <div className="aspect-[2/3] rounded-2xl overflow-hidden bg-surface-container-high border border-hairline shadow-2xl animate-fade-in-up opacity-0">
            {movie.posterUrl ? (
              <img src={movie.posterUrl} alt={movie.title} className="w-full h-full object-cover" />
            ) : (
              <GeneratedPoster title={movie.title} genre={movie.genre} className="w-full h-full" />
            )}
          </div>

          <div className="pt-2 md:pt-24 animate-fade-in-up opacity-0 [animation-delay:100ms]">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {movie.genre && (
                <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                  {movie.genre}
                </span>
              )}
              {movie.certification && (
                <span className="px-2.5 py-1 rounded-full border border-hairline-strong text-xs font-bold text-on-surface">
                  {movie.certification}
                </span>
              )}
              {movie.rating != null && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary/10 text-xs font-semibold text-tertiary">
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                  {movie.rating.toFixed(1)}/10
                </span>
              )}
            </div>

            <h1 className="font-display text-4xl md:text-6xl text-on-surface tracking-wide mb-3">{movie.title}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant mb-5">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-base">schedule</span>
                {movie.durationMinutes} min
              </span>
              {releaseYear && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-base">calendar_month</span>
                  {releaseYear}
                </span>
              )}
              {movie.language && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-base">language</span>
                  {movie.language}
                </span>
              )}
              {movie.director && (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-base">movie_filter</span>
                  Dir. {movie.director}
                </span>
              )}
            </div>

            <p className="text-on-surface-variant leading-relaxed max-w-2xl mb-6">
              {movie.description ?? "No description available."}
            </p>
            {movie.actors && (
              <p className="text-sm text-on-surface-variant mb-8">
                <span className="text-on-surface font-medium">Cast: </span>
                {movie.actors}
              </p>
            )}

            <div className="flex items-center gap-3">
              <Link to={`/movies/${movie.id}/showtimes`}>
                <PrimaryButton className="flex items-center gap-2">
                  Select Theatre &amp; Book
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </PrimaryButton>
              </Link>
              {user && (
                <GhostButton
                  onClick={() => toggleFavorite(movie.id)}
                  aria-label={isFavorite(movie.id) ? "Remove from favorites" : "Add to favorites"}
                  className="flex items-center justify-center px-4"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontVariationSettings: isFavorite(movie.id) ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    favorite
                  </span>
                </GhostButton>
              )}
            </div>
          </div>
        </div>

        {movie.trailerUrl && (
          <div className="mt-14 animate-fade-in-up opacity-0 [animation-delay:200ms]">
            <h2 className="flex items-center gap-2 font-semibold text-lg text-on-surface mb-4">
              <span className="material-symbols-outlined text-primary">smart_display</span>
              Official Trailer
            </h2>
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-surface-container-high border border-hairline">
              {trailerPlaying ? (
                <iframe
                  src={`${movie.trailerUrl}?autoplay=1`}
                  title={`${movie.title} trailer`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <button
                  onClick={() => setTrailerPlaying(true)}
                  className="group w-full h-full relative flex items-center justify-center"
                >
                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover object-top opacity-40 group-hover:opacity-50 transition-opacity"
                    />
                  ) : (
                    <div className="absolute inset-0 opacity-40 group-hover:opacity-50 transition-opacity">
                      <GeneratedPoster title={movie.title} genre={movie.genre} className="w-full h-full" />
                    </div>
                  )}
                  <span className="relative w-16 h-16 rounded-full bg-primary-container/90 flex items-center justify-center text-on-primary-container shadow-xl group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-3xl">play_arrow</span>
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
