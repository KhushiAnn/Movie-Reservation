package com.moviereservation.payment.dto;

import java.math.BigDecimal;

public record CreateOrderResponse(
        String orderId,
        BigDecimal amount,
        String currency,
        String razorpayKeyId // public key, safe to expose - frontend needs it to open Razorpay Checkout
) {
}
