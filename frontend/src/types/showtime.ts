export type ShowtimeStatus = "ACTIVE" | "CANCELLED" | "COMPLETED";

export interface Showtime {
  id: number;
  movieId: number;
  movieTitle: string;
  roomId: number;
  roomName: string;
  theaterId: number;
  theaterName: string;
  startTime: string; // LocalDateTime, e.g. "2026-07-20T18:00:00"
  endTime: string;
  basePrice: number;
  status: ShowtimeStatus;
}
