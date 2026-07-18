import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { reservationApi } from "../api/reservationApi";
import { ErrorBanner, GhostButton, GlassCard, Spinner } from "../components/common/UI";
import { Confetti } from "../components/common/Confetti";
import { ApiError } from "../lib/apiClient";
import type { Reservation } from "../types/reservation";

export function BookingConfirmedPage() {
  const { id } = useParams<{ id: string }>();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    reservationApi
      .getById(Number(id))
      .then(setReservation)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load this booking."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error || !reservation) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-16">
        <ErrorBanner message={error ?? "Booking not found."} />
      </div>
    );
  }

  const confirmed = reservation.status === "CONFIRMED";

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-6 py-16 text-center">
      {confirmed && <Confetti />}
      <div
        className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 animate-fade-in-up opacity-0 ${
          confirmed ? "bg-tertiary/15 text-tertiary" : "bg-error-container/20 text-error"
        }`}
      >
        <span className="material-symbols-outlined text-4xl">{confirmed ? "check_circle" : "hourglass_top"}</span>
      </div>

      <h1 className="font-display text-4xl tracking-wide text-on-surface mb-2">
        {confirmed ? "Booking Confirmed!" : `Reservation ${reservation.status}`}
      </h1>
      <p className="text-on-surface-variant mb-10">
        {confirmed ? "Your cinematic journey starts soon. Enjoy the show!" : "This reservation is not confirmed."}
      </p>

      <GlassCard className="p-6 text-left">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant">Booking ID</p>
            <p className="font-mono text-on-surface">CR-{String(reservation.id).padStart(5, "0")}</p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              confirmed ? "bg-tertiary/15 text-tertiary" : "bg-secondary/20 text-secondary"
            }`}
          >
            {reservation.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm border-t border-hairline pt-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-1">Movie</p>
            <p className="text-on-surface">{reservation.movieTitle}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-1">Theater</p>
            <p className="text-on-surface">
              {reservation.theaterName} · {reservation.roomName}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-1">Date &amp; Time</p>
            <p className="text-on-surface">
              {new Date(reservation.showtimeStartTime).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-on-surface-variant mb-1">Seats</p>
            <p className="text-on-surface">{reservation.seats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(", ")}</p>
          </div>
        </div>

        <div className="border-t border-hairline mt-4 pt-4 flex justify-between items-baseline">
          <span className="text-on-surface font-medium">Total Paid</span>
          <span className="text-xl font-bold text-primary">₹{reservation.totalPrice.toFixed(2)}</span>
        </div>
      </GlassCard>

      <div className="flex justify-center gap-3 mt-8">
        <Link to="/my-bookings">
          <GhostButton>View My Bookings</GhostButton>
        </Link>
        <Link to="/">
          <GhostButton>Back to Home</GhostButton>
        </Link>
      </div>
    </div>
  );
}
