export type SeatType = "STANDARD" | "VIP" | "ACCESSIBLE";
export type SeatMapSeatStatus = "AVAILABLE" | "HELD" | "BOOKED";

export interface SeatMapSeat {
  seatId: number;
  rowLabel: string;
  seatNumber: number;
  seatType: SeatType;
  status: SeatMapSeatStatus;
}

export interface SeatMapResponse {
  showtimeId: number;
  movieTitle: string;
  theaterName: string;
  roomName: string;
  showtimeStatus: string;
  seats: SeatMapSeat[];
}
