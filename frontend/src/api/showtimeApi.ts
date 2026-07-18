import { apiClient } from "../lib/apiClient";
import type { Showtime } from "../types/showtime";
import type { SeatMapResponse } from "../types/seat";

export const showtimeApi = {
  listForMovie: (movieId: number, date?: string) =>
    apiClient.get<Showtime[]>(`/api/movies/${movieId}/showtimes${date ? `?date=${date}` : ""}`),

  listForTheater: (theaterId: number) =>
    apiClient.get<Showtime[]>(`/api/theaters/${theaterId}/showtimes`),

  getSeatMap: (showtimeId: number) =>
    apiClient.get<SeatMapResponse>(`/api/showtimes/${showtimeId}/seat-map`),

  // ---- Admin ----
  adminList: (params: { movieId?: number; roomId?: number; status?: string; page?: number; size?: number } = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && search.set(k, String(v)));
    const qs = search.toString();
    return apiClient.get<{ content: Showtime[] }>(`/api/admin/showtimes${qs ? `?${qs}` : ""}`);
  },

  adminCreate: (data: { movieId: number; roomId: number; startTime: string; basePrice: number }) =>
    apiClient.post<Showtime>("/api/admin/showtimes", data),

  adminUpdate: (id: number, data: { movieId: number; roomId: number; startTime: string; basePrice: number }) =>
    apiClient.put<Showtime>(`/api/admin/showtimes/${id}`, data),

  adminCancel: (id: number) => apiClient.delete<void>(`/api/admin/showtimes/${id}`),
};
