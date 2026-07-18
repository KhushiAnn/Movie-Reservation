import { apiClient } from "../lib/apiClient";
import type { AdminSeat, Room, Theater } from "../types/theater";

export const adminTheaterApi = {
  listTheaters: () => apiClient.get<Theater[]>("/api/admin/theaters"),
  createTheater: (data: { name: string; location?: string }) =>
    apiClient.post<Theater>("/api/admin/theaters", data),
  updateTheater: (id: number, data: { name: string; location?: string }) =>
    apiClient.put<Theater>(`/api/admin/theaters/${id}`, data),
  deleteTheater: (id: number) => apiClient.delete<void>(`/api/admin/theaters/${id}`),

  listRooms: (theaterId: number) => apiClient.get<Room[]>(`/api/admin/theaters/${theaterId}/rooms`),
  createRoom: (theaterId: number, name: string) =>
    apiClient.post<Room>(`/api/admin/theaters/${theaterId}/rooms`, { name }),
  deleteRoom: (theaterId: number, roomId: number) =>
    apiClient.delete<void>(`/api/admin/theaters/${theaterId}/rooms/${roomId}`),

  listSeats: (theaterId: number, roomId: number) =>
    apiClient.get<AdminSeat[]>(`/api/admin/theaters/${theaterId}/rooms/${roomId}/seats`),
  generateSeats: (theaterId: number, roomId: number, rowCount: number, seatsPerRow: number, vipRowLabels: string[]) =>
    apiClient.post<AdminSeat[]>(`/api/admin/theaters/${theaterId}/rooms/${roomId}/seats/generate`, {
      rowCount,
      seatsPerRow,
      vipRowLabels,
    }),
  clearSeats: (theaterId: number, roomId: number) =>
    apiClient.delete<void>(`/api/admin/theaters/${theaterId}/rooms/${roomId}/seats`),
};
