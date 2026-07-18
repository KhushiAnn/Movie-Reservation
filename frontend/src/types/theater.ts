export interface Theater {
  id: number;
  name: string;
  location: string | null;
}

export interface Room {
  id: number;
  theaterId: number;
  theaterName: string;
  name: string;
  seatCount: number;
}

export type SeatType = "STANDARD" | "VIP" | "ACCESSIBLE";

export interface AdminSeat {
  id: number;
  rowLabel: string;
  seatNumber: number;
  seatType: SeatType;
}
