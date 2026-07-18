import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { favoriteApi } from "../api/favoriteApi";
import { useAuth } from "./AuthContext";

interface FavoritesContextValue {
  favoriteIds: Set<number>;
  isFavorite: (movieId: number) => boolean;
  toggleFavorite: (movieId: number) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    favoriteApi
      .listIds()
      .then((ids) => setFavoriteIds(new Set(ids)))
      .catch(() => {
        /* non-critical - favorites just won't be pre-marked */
      });
  }, [user]);

  async function toggleFavorite(movieId: number) {
    if (!user) return;

    // Optimistic update for instant feedback, reconciled with the real
    // response right after.
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(movieId)) next.delete(movieId);
      else next.add(movieId);
      return next;
    });

    try {
      const { favorited } = await favoriteApi.toggle(movieId);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (favorited) next.add(movieId);
        else next.delete(movieId);
        return next;
      });
    } catch {
      // revert optimistic update on failure
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (next.has(movieId)) next.delete(movieId);
        else next.add(movieId);
        return next;
      });
    }
  }

  return (
    <FavoritesContext.Provider value={{ favoriteIds, isFavorite: (id) => favoriteIds.has(id), toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within a FavoritesProvider");
  return ctx;
}
