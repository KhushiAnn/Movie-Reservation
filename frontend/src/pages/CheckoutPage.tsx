import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { reservationApi } from "../api/reservationApi";
import { paymentApi } from "../api/paymentApi";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner, GlassCard, PrimaryButton, Spinner } from "../components/common/UI";
import { BackButton } from "../components/common/BackButton";
import { ApiError } from "../lib/apiClient";
import type { Reservation } from "../types/reservation";
import type { RazorpaySuccessResponse } from "../types/payment";

function useCountdown(expiresAt: string | null) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(null);
      return;
    }
    const target = new Date(expiresAt).getTime();
    const tick = () => setRemainingMs(Math.max(0, target - Date.now()));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return remainingMs;
}

export function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingState, setPayingState] = useState<"idle" | "opening" | "confirming">("idle");
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    if (!id) return;
    reservationApi
      .getById(Number(id))
      .then(setReservation)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load this reservation."))
      .finally(() => setLoading(false));
  }, [id]);

  const remainingMs = useCountdown(reservation?.status === "HELD" ? reservation.expiresAt : null);

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  function pollUntilConfirmed(reservationId: number) {
    setPayingState("confirming");
    let attempts = 0;
    pollRef.current = window.setInterval(async () => {
      attempts += 1;
      try {
        const updated = await reservationApi.getById(reservationId);
        if (updated.status === "CONFIRMED") {
          if (pollRef.current) window.clearInterval(pollRef.current);
          navigate(`/reservations/${reservationId}/confirmed`);
        } else if (updated.status === "CANCELLED" || updated.status === "EXPIRED") {
          if (pollRef.current) window.clearInterval(pollRef.current);
          setError("Payment did not complete successfully. Your seats have been released.");
          setPayingState("idle");
        }
      } catch {
        // transient error - keep polling
      }
      if (attempts > 40 && pollRef.current) {
        // ~2 minutes at 3s interval
        window.clearInterval(pollRef.current);
        setError(
          "We're still confirming your payment. Check My Bookings shortly — this page timed out waiting, but your payment may still complete."
        );
        setPayingState("idle");
      }
    }, 3000);
  }

  async function handlePay() {
    if (!reservation) return;
    setError(null);
    setPayingState("opening");

    try {
      const order = await paymentApi.createOrder(reservation.id);

      const razorpay = new window.Razorpay({
        key: order.razorpayKeyId,
        amount: Math.round(order.amount * 100),
        currency: order.currency,
        name: "CineReserve",
        description: `${reservation.movieTitle} — ${reservation.seats.length} seat(s)`,
        order_id: order.orderId,
        prefill: { name: user?.name, email: user?.email },
        theme: { color: "#ff5451" },
        handler: (_response: RazorpaySuccessResponse) => {
          // Do NOT trust this client-side callback as confirmation — the
          // Razorpay webhook (server-to-server) is the real source of
          // truth. This just tells us payment succeeded on the client so
          // we can start polling for the webhook to catch up.
          pollUntilConfirmed(reservation.id);
        },
        modal: {
          ondismiss: () => setPayingState("idle"),
        },
      });

      razorpay.open();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start payment. Please try again.");
      setPayingState("idle");
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-16">
        <ErrorBanner message={error ?? "Reservation not found."} />
      </div>
    );
  }

  const minutes = remainingMs !== null ? Math.floor(remainingMs / 60000) : null;
  const seconds = remainingMs !== null ? Math.floor((remainingMs % 60000) / 1000) : null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <BackButton label="Back to seats" />
      <h1 className="font-display text-3xl md:text-4xl tracking-wide text-on-surface mb-2">Checkout</h1>
      <p className="text-on-surface-variant mb-8">Complete your booking for a premium cinematic experience.</p>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
        <GlassCard className="p-6">
          {reservation.status !== "HELD" ? (
            <ErrorBanner
              message={`This reservation is ${reservation.status.toLowerCase()} and can no longer be paid for.`}
            />
          ) : (
            <>
              <div className="flex items-center gap-2 mb-6">
                <span className="material-symbols-outlined text-primary">account_balance_wallet</span>
                <h2 className="font-semibold text-lg text-on-surface">Payment Method</h2>
              </div>
              <p className="text-sm text-on-surface-variant mb-6">
                You'll be redirected to Razorpay's secure checkout to complete payment via Card, UPI, Netbanking, or
                Wallet.
              </p>

              {minutes !== null && (
                <div
                  className={`rounded-lg px-4 py-3 mb-6 text-sm font-medium ${
                    remainingMs !== null && remainingMs < 60_000
                      ? "bg-error-container/20 text-error"
                      : "bg-tertiary/10 text-tertiary"
                  }`}
                >
                  Seats held for {minutes}:{String(seconds).padStart(2, "0")}
                </div>
              )}

              {error && (
                <div className="mb-6">
                  <ErrorBanner message={error} />
                </div>
              )}

              <PrimaryButton
                className="w-full flex items-center justify-center gap-2"
                disabled={payingState !== "idle"}
                onClick={handlePay}
              >
                {payingState === "opening" && <Spinner />}
                {payingState === "confirming" && <Spinner />}
                {payingState === "idle" && `Pay ₹${reservation.totalPrice.toFixed(2)} Now`}
                {payingState === "opening" && "Opening Razorpay…"}
                {payingState === "confirming" && "Confirming your payment…"}
              </PrimaryButton>
            </>
          )}
        </GlassCard>

        <GlassCard className="p-6 h-fit">
          <h3 className="font-semibold text-lg text-on-surface mb-4">{reservation.movieTitle}</h3>
          <div className="space-y-2 text-sm text-on-surface-variant mb-4">
            <p className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-lg">location_on</span>
              {reservation.theaterName}, {reservation.roomName}
            </p>
            <p className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-lg">schedule</span>
              {new Date(reservation.showtimeStartTime).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
            <p className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-lg">event_seat</span>
              {reservation.seats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(", ")}
            </p>
          </div>

          <div className="border-t border-hairline pt-4 flex justify-between items-baseline">
            <span className="text-on-surface font-medium">Total</span>
            <span className="text-2xl font-bold text-primary">₹{reservation.totalPrice.toFixed(2)}</span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
