import { apiClient } from "../lib/apiClient";
import type { Movie } from "../types/movie";

export const favoriteApi = {
  toggle: (movieId: number) => apiClient.post<{ favorited: boolean }>(`/api/movies/${movieId}/favorite`),
  list: () => apiClient.get<Movie[]>("/api/favorites"),
  listIds: () => apiClient.get<number[]>("/api/favorites/ids"),
};
