import { apiClient } from "../lib/apiClient";
import type { Reservation } from "../types/reservation";

export const reservationApi = {
  hold: (showtimeId: number, seatIds: number[]) =>
    apiClient.post<Reservation>("/api/reservations/hold", { showtimeId, seatIds }),

  listMine: () => apiClient.get<Reservation[]>("/api/reservations"),

  getById: (id: number) => apiClient.get<Reservation>(`/api/reservations/${id}`),

  cancel: (id: number) => apiClient.delete<void>(`/api/reservations/${id}`),
};
