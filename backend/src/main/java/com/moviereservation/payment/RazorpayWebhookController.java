package com.moviereservation.payment;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/**
 * Receives events directly from Razorpay. This is NOT protected by JWT —
 * Razorpay doesn't have a user token — it's protected instead by verifying
 * the "X-Razorpay-Signature" header against our webhook secret inside
 * PaymentService.handleWebhookEvent. See SecurityConfig for why this path
 * is in the public endpoint list.
 *
 * Configure this URL in the Razorpay Dashboard: Settings > Webhooks >
 * Add New Webhook, subscribed to "payment.captured" and "payment.failed".
 */
@RestController
@RequiredArgsConstructor
public class RazorpayWebhookController {

    private final PaymentService paymentService;

    @PostMapping("/webhooks/razorpay")
    public ResponseEntity<Void> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("X-Razorpay-Signature") String signatureHeader) {
        paymentService.handleWebhookEvent(payload, signatureHeader);
        return ResponseEntity.ok().build();
    }
}
