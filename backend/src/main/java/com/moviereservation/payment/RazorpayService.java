package com.moviereservation.payment;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import jakarta.annotation.PostConstruct;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * Thin wrapper around the Razorpay SDK. Keeping all direct com.razorpay.*
 * calls in this one class means the rest of the app (PaymentService)
 * never touches the SDK directly, which makes it easy to mock in tests
 * or swap providers later without touching business logic.
 */
@Service
public class RazorpayService {

    @Value("${razorpay.key-id}")
    private String keyId;

    @Value("${razorpay.key-secret}")
    private String keySecret;

    @Value("${razorpay.webhook-secret}")
    private String webhookSecret;

    private RazorpayClient client;

    @PostConstruct
    public void init() {
        try {
            client = new RazorpayClient(keyId, keySecret);
        } catch (RazorpayException ex) {
            throw new IllegalStateException("Failed to initialize Razorpay client - check razorpay.key-id/key-secret", ex);
        }
    }

    public String getPublicKeyId() {
        return keyId;
    }

    /**
     * Creates a Razorpay Order — the upfront step before the user pays.
     * Razorpay amounts are in the smallest currency unit (paise for INR),
     * same idea as Stripe's cents.
     */
    public Order createOrder(BigDecimal amount, String currency, Long reservationId) throws RazorpayException {
        long amountInSmallestUnit = amount.movePointRight(2).longValueExact();

        JSONObject orderRequest = new JSONObject();
        orderRequest.put("amount", amountInSmallestUnit);
        orderRequest.put("currency", currency);
        orderRequest.put("receipt", "reservation_" + reservationId);
        orderRequest.put("payment_capture", 1); // auto-capture on successful payment

        return client.orders.create(orderRequest);
    }

    /**
     * Verifies the webhook payload's signature (X-Razorpay-Signature header)
     * against the configured webhook secret. Returns false for a
     * tampered/invalid payload — callers must treat that as untrusted and
     * reject the request (HTTP 400), never process it.
     */
    public boolean verifyWebhookSignature(String payload, String signatureHeader) {
        try {
            return Utils.verifyWebhookSignature(payload, signatureHeader, webhookSecret);
        } catch (RazorpayException ex) {
            return false;
        }
    }
}
