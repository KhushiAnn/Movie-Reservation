import { useEffect, useState } from "react";
import { favoriteApi } from "../api/favoriteApi";
import { MovieCard } from "../components/movies/MovieCard";
import { ErrorBanner, Spinner } from "../components/common/UI";
import { ApiError } from "../lib/apiClient";
import type { Movie } from "../types/movie";

export function FavoritesPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    favoriteApi
      .list()
      .then(setMovies)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your favorites."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-4xl tracking-wide text-on-surface mb-2 flex items-center gap-2">
        <span className="material-symbols-outlined text-primary text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
          favorite
        </span>
        My Favorites
      </h1>
      <p className="text-on-surface-variant mb-8">Movies you've saved for later.</p>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-8 w-8" />
        </div>
      ) : movies.length === 0 ? (
        <p className="text-on-surface-variant text-center py-20">
          You haven't favorited any movies yet — tap the heart on a movie card to save it here.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {movies.map((movie, i) => (
            <MovieCard key={movie.id} movie={movie} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
