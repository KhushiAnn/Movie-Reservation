import { apiClient } from "../lib/apiClient";
import type { Room, Theater } from "../types/theater";

export const theaterApi = {
  list: () => apiClient.get<Theater[]>("/api/theaters"),
  getById: (theaterId: number) => apiClient.get<Theater>(`/api/theaters/${theaterId}`),
  listRooms: (theaterId: number) => apiClient.get<Room[]>(`/api/theaters/${theaterId}/rooms`),
};
