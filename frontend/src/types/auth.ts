export type Role = "USER" | "ADMIN";

export interface AuthResponse {
  token: string;
  userId: number;
  name: string;
  email: string;
  role: Role;
}

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}
