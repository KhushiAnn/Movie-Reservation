package com.moviereservation.payment;

import com.moviereservation.common.exception.ConflictException;
import com.moviereservation.common.exception.ResourceNotFoundException;
import com.moviereservation.payment.dto.CreateOrderResponse;
import com.moviereservation.reservation.Reservation;
import com.moviereservation.reservation.ReservationService;
import com.moviereservation.reservation.ReservationStatus;
import com.razorpay.Order;
import com.razorpay.RazorpayException;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final String CURRENCY = "INR";

    private final PaymentRepository paymentRepository;
    private final ReservationService reservationService;
    private final RazorpayService razorpayService;

    // ------------------------------------------------------------------
    // Called by the authenticated user when they're ready to pay for a
    // HELD reservation. Creates a Razorpay Order — the frontend then opens
    // Razorpay Checkout with this orderId + the public key to collect
    // payment (card, UPI, netbanking, etc.).
    // ------------------------------------------------------------------
    @Transactional
    public CreateOrderResponse createOrder(Long userId, Long reservationId) {
        Reservation reservation = reservationService.getOwnedReservationEntityOrThrow(userId, reservationId);

        if (reservation.getStatus() != ReservationStatus.HELD) {
            throw new ConflictException(
                    "Only HELD reservations can be paid for (current status: " + reservation.getStatus() + ").");
        }
        if (reservation.getExpiresAt() != null && reservation.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ConflictException("This hold has expired. Please select seats again.");
        }

        // Reuse an existing PENDING order for this reservation if one
        // already exists, rather than creating a duplicate on every page
        // reload / retry.
        Optional<Payment> existingPending = paymentRepository.findByReservationId(reservationId)
                .filter(p -> p.getStatus() == PaymentStatus.PENDING);

        if (existingPending.isPresent()) {
            Payment payment = existingPending.get();
            return new CreateOrderResponse(
                    payment.getRazorpayOrderId(), reservation.getTotalPrice(), CURRENCY, razorpayService.getPublicKeyId());
        }

        try {
            Order order = razorpayService.createOrder(reservation.getTotalPrice(), CURRENCY, reservationId);
            String orderId = order.get("id");

            Payment payment = Payment.builder()
                    .reservation(reservation)
                    .razorpayOrderId(orderId)
                    .amount(reservation.getTotalPrice())
                    .status(PaymentStatus.PENDING)
                    .build();
            paymentRepository.save(payment);

            return new CreateOrderResponse(orderId, reservation.getTotalPrice(), CURRENCY, razorpayService.getPublicKeyId());
        } catch (RazorpayException ex) {
            log.error("Razorpay order creation failed for reservation {}: {}", reservationId, ex.getMessage());
            throw new ConflictException("Could not initiate payment. Please try again in a moment.");
        }
    }

    // ------------------------------------------------------------------
    // Webhook handling — this is the actual source of truth for payment
    // confirmation, per the project's original design decision (never
    // trust a frontend redirect for this).
    //
    // Configure this URL in the Razorpay Dashboard (Settings > Webhooks) or
    // via API, subscribed to "payment.captured" and "payment.failed".
    // ------------------------------------------------------------------
    @Transactional
    public void handleWebhookEvent(String payload, String signatureHeader) {
        if (!razorpayService.verifyWebhookSignature(payload, signatureHeader)) {
            // Untrusted/invalid payload — reject outright, don't process it.
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay webhook signature");
        }

        JSONObject json = new JSONObject(payload);
        String event = json.getString("event");

        switch (event) {
            case "payment.captured" -> handleCaptured(json);
            case "payment.failed" -> handleFailed(json);
            default -> log.info("Ignoring unhandled Razorpay event type: {}", event);
        }
    }

    private void handleCaptured(JSONObject json) {
        JSONObject paymentEntity = extractPaymentEntity(json);
        String razorpayPaymentId = paymentEntity.getString("id");
        String razorpayOrderId = paymentEntity.getString("order_id");

        Payment payment = paymentRepository.findByRazorpayOrderId(razorpayOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("No Payment found for Razorpay order: " + razorpayOrderId));

        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setPaidAt(Instant.now());
        paymentRepository.save(payment);

        reservationService.confirmReservationInternal(payment.getReservation().getId());
        log.info("Payment captured for reservation {} (Razorpay payment {})",
                payment.getReservation().getId(), razorpayPaymentId);
    }

    private void handleFailed(JSONObject json) {
        JSONObject paymentEntity = extractPaymentEntity(json);
        String razorpayOrderId = paymentEntity.getString("order_id");

        Payment payment = paymentRepository.findByRazorpayOrderId(razorpayOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("No Payment found for Razorpay order: " + razorpayOrderId));

        payment.setStatus(PaymentStatus.FAILED);
        paymentRepository.save(payment);

        // Free the seat immediately rather than waiting for the hold to
        // expire naturally — no point holding a seat hostage for a payment
        // that has already definitively failed.
        try {
            reservationService.cancelReservationInternal(payment.getReservation().getId());
        } catch (ConflictException ex) {
            // Already cancelled/expired by some other path — fine, not an error.
            log.info("Reservation {} was already cancelled/expired when payment failed: {}",
                    payment.getReservation().getId(), ex.getMessage());
        }

        log.info("Payment failed for reservation {} (Razorpay order {})", payment.getReservation().getId(), razorpayOrderId);
    }

    private JSONObject extractPaymentEntity(JSONObject webhookJson) {
        return webhookJson.getJSONObject("payload").getJSONObject("payment").getJSONObject("entity");
    }
}
