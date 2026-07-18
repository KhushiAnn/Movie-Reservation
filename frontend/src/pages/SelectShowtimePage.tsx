import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { showtimeApi } from "../api/showtimeApi";
import { ErrorBanner, PrimaryButton, Spinner } from "../components/common/UI";
import { BackButton } from "../components/common/BackButton";
import { ApiError } from "../lib/apiClient";
import type { Showtime } from "../types/showtime";

export function SelectShowtimePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    showtimeApi
      .listForMovie(Number(id))
      .then((data) => {
        setShowtimes(data);
        const firstDate = data[0]?.startTime.slice(0, 10) ?? null;
        setSelectedDate(firstDate);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load showtimes."))
      .finally(() => setLoading(false));
  }, [id]);

  const availableDates = useMemo(() => {
    const dates = new Set(showtimes.map((s) => s.startTime.slice(0, 10)));
    return Array.from(dates).sort();
  }, [showtimes]);

  const showtimesForDate = useMemo(
    () => showtimes.filter((s) => s.startTime.slice(0, 10) === selectedDate),
    [showtimes, selectedDate]
  );

  const byTheater = useMemo(() => {
    const map = new Map<string, Showtime[]>();
    for (const s of showtimesForDate) {
      const list = map.get(s.theaterName) ?? [];
      list.push(s);
      map.set(s.theaterName, list);
    }
    return map;
  }, [showtimesForDate]);

  const selectedShowtime = showtimes.find((s) => s.id === selectedShowtimeId) ?? null;

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10 pb-32">
      <BackButton label="Back to movie" />
      <h1 className="font-display text-3xl md:text-4xl tracking-wide text-on-surface mb-2">
        {showtimes[0]?.movieTitle ?? "Select a showtime"}
      </h1>
      <p className="text-on-surface-variant mb-8">Choose a date, theatre, and time.</p>

      {error && <ErrorBanner message={error} />}

      {showtimes.length === 0 && !error && (
        <p className="text-on-surface-variant py-10">No upcoming showtimes for this movie yet.</p>
      )}

      {availableDates.length > 0 && (
        <div className="flex gap-3 mb-8 overflow-x-auto pb-1">
          {availableDates.map((date) => {
            const d = new Date(date + "T00:00:00");
            const active = date === selectedDate;
            return (
              <button
                key={date}
                onClick={() => {
                  setSelectedDate(date);
                  setSelectedShowtimeId(null);
                }}
                className={`flex flex-col items-center px-5 py-3 rounded-lg border min-w-[70px] transition-all ${
                  active
                    ? "bg-primary-container border-primary-container text-on-primary-container"
                    : "bg-surface-container border-hairline text-on-surface hover:bg-surface-variant"
                }`}
              >
                <span className="text-[10px] uppercase tracking-wider">
                  {d.toLocaleDateString(undefined, { month: "short" })}
                </span>
                <span className="text-lg font-bold leading-tight">{d.getDate()}</span>
                <span className="text-[10px] uppercase">{d.toLocaleDateString(undefined, { weekday: "short" })}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-4">
        {Array.from(byTheater.entries()).map(([theaterName, slots]) => (
          <div key={theaterName} className="glass-panel rounded-2xl p-5">
            <h3 className="font-semibold text-on-surface mb-3">{theaterName}</h3>
            <div className="flex flex-wrap gap-3">
              {slots.map((s) => {
                const time = new Date(s.startTime).toLocaleTimeString(undefined, {
                  hour: "numeric",
                  minute: "2-digit",
                });
                const active = s.id === selectedShowtimeId;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelectedShowtimeId(s.id)}
                    className={`px-5 py-3 rounded-lg text-sm font-medium border transition-all ${
                      active
                        ? "bg-primary-container border-primary-container text-on-primary-container"
                        : "bg-surface-container border-hairline text-on-surface hover:bg-surface-variant"
                    }`}
                  >
                    {time}{" "}
                    <span className="opacity-60 text-xs">· {s.roomName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 glass-panel border-t border-hairline px-4 md:px-6 py-4 flex items-center justify-between z-40">
        <p className="text-sm text-on-surface-variant">
          {selectedShowtime
            ? `${selectedShowtime.theaterName} · ${new Date(selectedShowtime.startTime).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
            : "Please select a time slot"}
        </p>
        <PrimaryButton
          disabled={!selectedShowtime}
          onClick={() => selectedShowtime && navigate(`/showtimes/${selectedShowtime.id}/seats`)}
        >
          Proceed to Seats
        </PrimaryButton>
      </div>
    </div>
  );
}
