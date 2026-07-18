package com.moviereservation.payment;

import com.moviereservation.payment.dto.CreateOrderResponse;
import com.moviereservation.security.SecurityUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/api/reservations/{reservationId}/payment-order")
    public CreateOrderResponse createOrder(
            @AuthenticationPrincipal SecurityUser principal, @PathVariable Long reservationId) {
        return paymentService.createOrder(principal.getUser().getId(), reservationId);
    }
}
