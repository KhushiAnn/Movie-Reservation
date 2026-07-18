export type ReservationStatus = "HELD" | "CONFIRMED" | "CANCELLED" | "EXPIRED";

export interface ReservationSeatInfo {
  seatId: number;
  rowLabel: string;
  seatNumber: number;
  seatType: "STANDARD" | "VIP" | "ACCESSIBLE";
}

export interface Reservation {
  id: number;
  showtimeId: number;
  movieTitle: string;
  theaterName: string;
  roomName: string;
  showtimeStartTime: string;
  status: ReservationStatus;
  totalPrice: number;
  expiresAt: string | null;
  createdAt: string;
  seats: ReservationSeatInfo[];
}
