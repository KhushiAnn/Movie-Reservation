import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { showtimeApi } from "../api/showtimeApi";
import { reservationApi } from "../api/reservationApi";
import { useAuth } from "../context/AuthContext";
import { useSeatStatusUpdates } from "../lib/realtime";
import { useSquad } from "../lib/squad";
import { SeatMap } from "../components/seats/SeatMap";
import { SquadPanel } from "../components/squad/SquadPanel";
import { ErrorBanner, GhostButton, GlassCard, PrimaryButton, Spinner } from "../components/common/UI";
import { BackButton } from "../components/common/BackButton";
import { ApiError } from "../lib/apiClient";
import type { SeatMapResponse, SeatMapSeat } from "../types/seat";

export function SelectSeatsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [seatMap, setSeatMap] = useState<SeatMapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Map<number, SeatMapSeat>>(new Map());
  const [submitting, setSubmitting] = useState(false);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);

  const squadRoomId = searchParams.get("squad");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    showtimeApi
      .getSeatMap(Number(id))
      .then(setSeatMap)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load the seat map."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleLiveUpdate = useCallback(
    (updates: { seatId: number; status: "AVAILABLE" | "HELD" | "BOOKED" }[]) => {
      setSeatMap((prev) => {
        if (!prev) return prev;
        const updateMap = new Map(updates.map((u) => [u.seatId, u.status]));
        return {
          ...prev,
          seats: prev.seats.map((seat) =>
            updateMap.has(seat.seatId) ? { ...seat, status: updateMap.get(seat.seatId)! } : seat
          ),
        };
      });

      setSelected((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const u of updates) {
          if (u.status !== "AVAILABLE" && next.has(u.seatId)) {
            next.delete(u.seatId);
            changed = true;
          }
        }
        if (changed) {
          setLiveNotice("Someone else just grabbed a seat you had selected — it's been removed from your selection.");
          window.setTimeout(() => setLiveNotice(null), 5000);
        }
        return changed ? next : prev;
      });
    },
    []
  );

  const connectionStatus = useSeatStatusUpdates(seatMap ? Number(id) : null, handleLiveUpdate);

  // Watch Squad — live collaborative seat picking. Requires login (keeps
  // presence identity simple and consistent with the rest of the app).
  const squad = useSquad(squadRoomId, user ? String(user.id) : "", user?.name ?? "");
  const inviteUrl = squadRoomId ? `${window.location.origin}${window.location.pathname}?squad=${squadRoomId}` : "";

  function startSquad() {
    const newRoomId = crypto.randomUUID();
    const next = new URLSearchParams(searchParams);
    next.set("squad", newRoomId);
    setSearchParams(next);
  }

  function toggleSeat(seat: SeatMapSeat) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(seat.seatId)) next.delete(seat.seatId);
      else next.set(seat.seatId, seat);
      return next;
    });
  }

  const selectedList = useMemo(() => Array.from(selected.values()).sort((a, b) => a.seatId - b.seatId), [selected]);

  async function handleContinue() {
    if (!id || selected.size === 0) return;

    if (!user) {
      navigate("/login", { state: { from: { pathname: `/showtimes/${id}/seats` } } });
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const reservation = await reservationApi.hold(Number(id), Array.from(selected.keys()));
      navigate(`/reservations/${reservation.id}/checkout`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not hold these seats. Please try again.");
      showtimeApi.getSeatMap(Number(id)).then(setSeatMap);
      setSelected(new Map());
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error && !seatMap) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-16">
        <ErrorBanner message={error} />
      </div>
    );
  }

  if (!seatMap) return null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <BackButton label="Back to showtimes" />
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        {user && !squadRoomId ? (
          <GhostButton onClick={startSquad} className="flex items-center gap-2 py-2 px-4 text-sm">
            <span className="material-symbols-outlined text-lg">group_add</span>
            Start a Watch Squad
          </GhostButton>
        ) : (
          <div />
        )}

        <span
          className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
            connectionStatus === "connected" ? "bg-tertiary/10 text-tertiary" : "bg-secondary/15 text-secondary"
          }`}
          title={
            connectionStatus === "connected"
              ? "Live seat updates active"
              : "Live updates unavailable — seat map still accurate on load/refresh"
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${connectionStatus === "connected" ? "bg-tertiary animate-pulse" : "bg-secondary"}`}
          />
          {connectionStatus === "connected" ? "Live" : connectionStatus === "connecting" ? "Connecting…" : "Offline"}
        </span>
      </div>

      {squadRoomId && user && (
        <SquadPanel
          members={squad.members}
          messages={squad.messages}
          connected={squad.connected}
          onSendMessage={squad.sendChatMessage}
          inviteUrl={inviteUrl}
        />
      )}

      {squadRoomId && !user && (
        <div className="mb-6">
          <ErrorBanner message="Log in to join this Watch Squad and see your friends' live picks." />
        </div>
      )}

      {liveNotice && (
        <div className="mb-4 animate-fade-in">
          <ErrorBanner message={liveNotice} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8">
        <div className="animate-fade-in-up opacity-0">
          {seatMap.showtimeStatus !== "ACTIVE" && (
            <div className="mb-6">
              <ErrorBanner message={`This showtime is ${seatMap.showtimeStatus.toLowerCase()} and can't be booked.`} />
            </div>
          )}
          <SeatMap
            seats={seatMap.seats}
            selectedSeatIds={new Set(selected.keys())}
            onToggleSeat={toggleSeat}
            squadCursors={squadRoomId ? squad.cursors : undefined}
            onHoverSeat={squadRoomId && user ? squad.announceHoveredSeat : undefined}
          />
        </div>

        <GlassCard className="p-6 h-fit sticky top-24">
          <h2 className="font-semibold text-lg text-on-surface mb-1">Order Summary</h2>
          <p className="text-sm text-on-surface-variant mb-4">Finalize your cinematic journey.</p>

          <div className="rounded-lg bg-surface-container-high p-4 mb-4">
            <p className="font-medium text-on-surface">{seatMap.movieTitle}</p>
            <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">location_on</span>
              {seatMap.theaterName}, {seatMap.roomName}
            </p>
          </div>

          <div className="flex justify-between text-sm mb-2">
            <span className="text-on-surface-variant">Selected Seats</span>
            <span className="font-medium text-on-surface">
              {selectedList.length === 0
                ? "None selected"
                : selectedList.map((s) => `${s.rowLabel}${s.seatNumber}`).join(", ")}
            </span>
          </div>

          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} />
            </div>
          )}

          <PrimaryButton
            className="w-full mt-2 flex items-center justify-center gap-2"
            disabled={selectedList.length === 0 || submitting || seatMap.showtimeStatus !== "ACTIVE"}
            onClick={handleContinue}
          >
            {submitting ? <Spinner /> : "Continue to Checkout"}
          </PrimaryButton>
          <p className="text-[11px] text-on-surface-variant mt-3 text-center">
            Seats are held for a limited time once you continue.
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
