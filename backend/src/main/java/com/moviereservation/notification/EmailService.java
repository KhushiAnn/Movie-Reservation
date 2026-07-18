package com.moviereservation.notification;

import com.moviereservation.notification.dto.ReservationConfirmationEmailData;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Sends reservation confirmation emails. Deliberately fire-and-forget:
 * @Async so it never blocks the payment webhook's response to Razorpay,
 * and every failure path is caught and logged rather than propagated —
 * a confirmation email failing to send must never roll back or delay the
 * actual reservation confirmation, which is the operation that matters.
 */
@Service
@RequiredArgsConstructor
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("EEEE, MMMM d, yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${app.mail.from}")
    private String fromAddress;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Async
    public void sendReservationConfirmation(ReservationConfirmationEmailData data) {
        if (!mailEnabled) {
            log.info("Email sending disabled (app.mail.enabled=false) - would have sent confirmation for reservation {} to {}",
                    data.reservationId(), data.recipientEmail());
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(data.recipientEmail());
            helper.setSubject("Your CineReserve booking is confirmed — " + data.movieTitle());
            helper.setText(buildHtmlBody(data), true);

            mailSender.send(message);
            log.info("Sent confirmation email for reservation {} to {}", data.reservationId(), data.recipientEmail());
        } catch (Exception ex) {
            log.error("Failed to send confirmation email for reservation {}: {}", data.reservationId(), ex.getMessage());
        }
    }

    private String buildHtmlBody(ReservationConfirmationEmailData data) {
        String seatList = String.join(", ", data.seatLabels());
        String bookingRef = "CR-" + String.format("%05d", data.reservationId());
        String viewBookingUrl = frontendUrl + "/reservations/" + data.reservationId() + "/confirmed";

        return """
                <div style="font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #ffffff; color: #1a1a1a;">
                  <div style="background: #ff5451; padding: 28px 32px; border-radius: 8px 8px 0 0;">
                    <p style="margin: 0; color: #ffffff; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; opacity: 0.85;">Booking Confirmed</p>
                    <h1 style="margin: 6px 0 0; color: #ffffff; font-size: 24px;">%s</h1>
                  </div>

                  <div style="padding: 28px 32px; border: 1px solid #eee; border-top: none;">
                    <p style="margin: 0 0 20px; color: #444; font-size: 14px;">Hi %s, your seats are booked. Here are the details:</p>

                    <table style="width: 100%%; border-collapse: collapse; font-size: 14px;">
                      <tr>
                        <td style="padding: 8px 0; color: #888; width: 140px;">Booking ID</td>
                        <td style="padding: 8px 0; font-weight: 600;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #888;">Theater</td>
                        <td style="padding: 8px 0;">%s, %s</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #888;">Date</td>
                        <td style="padding: 8px 0;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #888;">Time</td>
                        <td style="padding: 8px 0;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #888;">Seats</td>
                        <td style="padding: 8px 0; font-weight: 600;">%s</td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0 0; color: #888; border-top: 1px solid #eee;">Total Paid</td>
                        <td style="padding: 12px 0 0; font-weight: 700; font-size: 18px; color: #ff5451; border-top: 1px solid #eee;">₹%s</td>
                      </tr>
                    </table>

                    <a href="%s" style="display: inline-block; margin-top: 24px; padding: 12px 24px; background: #ff5451; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">View Your Booking</a>

                    <p style="margin-top: 28px; font-size: 12px; color: #aaa;">CineReserve — a movie reservation learning project. This is an automated confirmation email.</p>
                  </div>
                </div>
                """.formatted(
                data.movieTitle(),
                escapeHtml(data.recipientName()),
                bookingRef,
                escapeHtml(data.theaterName()), escapeHtml(data.roomName()),
                data.showtimeStart().format(DATE_FORMAT),
                data.showtimeStart().format(TIME_FORMAT),
                escapeHtml(seatList),
                data.totalPrice().toPlainString(),
                viewBookingUrl
        );
    }

    private String escapeHtml(String input) {
        return input == null ? "" : input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
