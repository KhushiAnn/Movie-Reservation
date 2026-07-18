import { useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useFavorites } from "../../context/FavoritesContext";
import { useAuth } from "../../context/AuthContext";
import { GeneratedPoster } from "./GeneratedPoster";
import type { Movie } from "../../types/movie";

export function MovieCard({ movie, index = 0 }: { movie: Movie; index?: number }) {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();
  const [popping, setPopping] = useState(false);
  const favorited = isFavorite(movie.id);

  function handleFavoriteClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    setPopping(true);
    toggleFavorite(movie.id);
    setTimeout(() => setPopping(false), 350);
  }

  function handleBookNow(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/movies/${movie.id}/showtimes`);
  }

  return (
    <Link
      to={`/movies/${movie.id}`}
      style={{ animationDelay: `${Math.min(index, 10) * 60}ms` }}
      className="group block rounded-2xl overflow-hidden bg-surface-container border border-hairline hover:border-primary/40 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-primary-container/10 animate-fade-in-up opacity-0"
    >
      <div className="aspect-[2/3] w-full overflow-hidden bg-surface-container-high relative">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
          />
        ) : (
          <GeneratedPoster
            title={movie.title}
            genre={movie.genre}
            className="w-full h-full group-hover:scale-110 transition-transform duration-700 ease-out"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-surface-dim via-transparent to-transparent opacity-70 group-hover:opacity-90 transition-opacity" />

        {movie.rating != null && (
          <span className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-surface-dim/80 backdrop-blur-sm text-xs font-semibold text-tertiary">
            <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
              star
            </span>
            {movie.rating.toFixed(1)}
          </span>
        )}

        {user && (
          <button
            onClick={handleFavoriteClick}
            aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
            className={`absolute ${movie.rating != null ? "top-12" : "top-3"} right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors ${
              favorited ? "bg-primary-container text-on-primary-container" : "bg-surface-dim/70 text-on-surface hover:bg-surface-dim"
            }`}
          >
            <span
              className={`material-symbols-outlined text-lg ${popping ? "animate-heart-pop" : ""}`}
              style={{ fontVariationSettings: favorited ? "'FILL' 1" : "'FILL' 0" }}
            >
              favorite
            </span>
          </button>
        )}

        {movie.certification && (
          <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded bg-surface-dim/80 backdrop-blur-sm text-[10px] font-bold text-on-surface border border-hairline-strong">
            {movie.certification}
          </span>
        )}

        {movie.trailerUrl && (
          <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="w-12 h-12 rounded-full bg-primary-container/90 flex items-center justify-center text-on-primary-container shadow-lg">
              <span className="material-symbols-outlined text-2xl">play_arrow</span>
            </span>
          </span>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-display text-xl tracking-wide text-on-surface leading-tight line-clamp-1">
          {movie.title}
        </h3>
        <p className="text-xs text-on-surface-variant mt-1 mb-3">
          {movie.genre ?? "Movie"} · {movie.durationMinutes} min
        </p>
        <button
          onClick={handleBookNow}
          className="w-full py-2 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 transition-all"
        >
          Book Now
        </button>
      </div>
    </Link>
  );
}
