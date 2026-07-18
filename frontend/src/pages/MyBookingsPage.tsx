import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { reservationApi } from "../api/reservationApi";
import { ErrorBanner, GhostButton, GlassCard, Spinner } from "../components/common/UI";
import { ApiError } from "../lib/apiClient";
import type { Reservation, ReservationStatus } from "../types/reservation";

const TABS: { label: string; statuses: ReservationStatus[] | null }[] = [
  { label: "All", statuses: null },
  { label: "Upcoming (Held)", statuses: ["HELD"] },
  { label: "Confirmed", statuses: ["CONFIRMED"] },
  { label: "Cancelled / Expired", statuses: ["CANCELLED", "EXPIRED"] },
];

export function MyBookingsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  function load() {
    setLoading(true);
    reservationApi
      .listMine()
      .then(setReservations)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your bookings."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleCancel(id: number) {
    setCancellingId(id);
    try {
      await reservationApi.cancel(id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel this reservation.");
    } finally {
      setCancellingId(null);
    }
  }

  const filtered = TABS[tab].statuses
    ? reservations.filter((r) => TABS[tab].statuses!.includes(r.status))
    : reservations;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-4xl tracking-wide text-on-surface mb-2">My Bookings</h1>
      <p className="text-on-surface-variant mb-8">Keep track of your cinematic journeys and upcoming premieres.</p>

      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            onClick={() => setTab(i)}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              tab === i
                ? "bg-primary-container border-primary-container text-on-primary-container"
                : "bg-surface-container border-hairline text-on-surface-variant hover:bg-surface-variant"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-8 w-8" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-on-surface-variant text-center py-20">No bookings in this category yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((r) => (
            <GlassCard key={r.id} className="p-5">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-semibold text-on-surface">{r.movieTitle}</h3>
                <StatusPill status={r.status} />
              </div>
              <div className="space-y-1 text-sm text-on-surface-variant mb-4">
                <p className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">calendar_month</span>
                  {new Date(r.showtimeStartTime).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">chair</span>
                  {r.roomName}: {r.seats.map((s) => `${s.rowLabel}${s.seatNumber}`).join(", ")}
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">confirmation_number</span>
                  ID: CR-{String(r.id).padStart(5, "0")}
                </p>
              </div>

              <div className="flex gap-2">
                {r.status === "HELD" && (
                  <>
                    <Link to={`/reservations/${r.id}/checkout`} className="flex-1">
                      <GhostButton className="w-full">Complete Payment</GhostButton>
                    </Link>
                    <GhostButton disabled={cancellingId === r.id} onClick={() => handleCancel(r.id)}>
                      {cancellingId === r.id ? <Spinner /> : "Cancel"}
                    </GhostButton>
                  </>
                )}
                {r.status === "CONFIRMED" && (
                  <>
                    <Link to={`/reservations/${r.id}/confirmed`} className="flex-1">
                      <GhostButton className="w-full">View Ticket</GhostButton>
                    </Link>
                    <GhostButton disabled={cancellingId === r.id} onClick={() => handleCancel(r.id)}>
                      {cancellingId === r.id ? <Spinner /> : "Cancel"}
                    </GhostButton>
                  </>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: ReservationStatus }) {
  const styles: Record<ReservationStatus, string> = {
    HELD: "bg-tertiary/15 text-tertiary",
    CONFIRMED: "bg-primary-container/20 text-primary",
    CANCELLED: "bg-secondary/20 text-secondary",
    EXPIRED: "bg-secondary/20 text-secondary",
  };
  return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${styles[status]}`}>{status}</span>;
}
