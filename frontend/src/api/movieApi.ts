import { apiClient } from "../lib/apiClient";
import type { Movie, PageResponse } from "../types/movie";

export interface MovieSearchParams {
  keyword?: string;
  genre?: string;
  actor?: string;
  date?: string; // yyyy-MM-dd
  page?: number;
  size?: number;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const movieApi = {
  search: (params: MovieSearchParams) =>
    apiClient.get<PageResponse<Movie>>(`/api/movies${buildQuery(params)}`),

  getById: (id: number) => apiClient.get<Movie>(`/api/movies/${id}`),

  // ---- Admin ----
  adminList: (page = 0, size = 20) =>
    apiClient.get<PageResponse<Movie>>(`/api/admin/movies${buildQuery({ page, size })}`),

  adminCreate: (data: Partial<Movie>) => apiClient.post<Movie>("/api/admin/movies", data),

  adminUpdate: (id: number, data: Partial<Movie>) => apiClient.put<Movie>(`/api/admin/movies/${id}`, data),

  adminDeactivate: (id: number) => apiClient.delete<void>(`/api/admin/movies/${id}`),

  adminActivate: (id: number) => apiClient.patch<Movie>(`/api/admin/movies/${id}/activate`),
};
