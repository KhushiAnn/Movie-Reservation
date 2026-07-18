import { apiClient } from "../lib/apiClient";
import type { CreateOrderResponse } from "../types/payment";

export const paymentApi = {
  createOrder: (reservationId: number) =>
    apiClient.post<CreateOrderResponse>(`/api/reservations/${reservationId}/payment-order`),
};
