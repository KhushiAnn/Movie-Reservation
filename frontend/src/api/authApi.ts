import { apiClient } from "../lib/apiClient";
import type { AuthResponse } from "../types/auth";

export const authApi = {
  register: (name: string, email: string, password: string) =>
    apiClient.post<AuthResponse>("/api/auth/register", { name, email, password }),

  login: (email: string, password: string) =>
    apiClient.post<AuthResponse>("/api/auth/login", { email, password }),

  me: () => apiClient.get<{ id: number; name: string; email: string; role: string }>("/api/auth/me"),
};
