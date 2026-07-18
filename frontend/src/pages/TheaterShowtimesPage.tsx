import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { theaterApi } from "../api/theaterApi";
import { showtimeApi } from "../api/showtimeApi";
import { ErrorBanner, GlassCard, Spinner } from "../components/common/UI";
import { ApiError } from "../lib/apiClient";
import type { Showtime } from "../types/showtime";
import type { Theater } from "../types/theater";

export function TheaterShowtimesPage() {
  const { id } = useParams<{ id: string }>();
  const [theater, setTheater] = useState<Theater | null>(null);
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([theaterApi.getById(Number(id)), showtimeApi.listForTheater(Number(id))])
      .then(([theaterData, showtimeData]) => {
        setTheater(theaterData);
        setShowtimes(showtimeData);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load this theatre."))
      .finally(() => setLoading(false));
  }, [id]);

  const byMovie = useMemo(() => {
    const map = new Map<string, Showtime[]>();
    for (const s of showtimes) {
      const list = map.get(s.movieTitle) ?? [];
      list.push(s);
      map.set(s.movieTitle, list);
    }
    return map;
  }, [showtimes]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error || !theater) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-16">
        <ErrorBanner message={error ?? "Theatre not found."} />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <Link
        to="/theatres"
        className="text-sm text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1 mb-4"
      >
        <span className="material-symbols-outlined text-base">arrow_back</span>
        All Theatres
      </Link>

      <h1 className="font-display text-4xl tracking-wide text-on-surface mb-1">{theater.name}</h1>
      {theater.location && (
        <p className="text-on-surface-variant flex items-center gap-1.5 mb-8">
          <span className="material-symbols-outlined text-base">location_on</span>
          {theater.location}
        </p>
      )}

      {byMovie.size === 0 ? (
        <p className="text-on-surface-variant py-10">Nothing scheduled at this theatre right now.</p>
      ) : (
        <div className="space-y-5">
          {Array.from(byMovie.entries()).map(([movieTitle, slots]) => (
            <GlassCard key={movieTitle} className="p-5 animate-fade-in-up opacity-0">
              <h3 className="font-semibold text-on-surface mb-3">{movieTitle}</h3>
              <div className="flex flex-wrap gap-3">
                {slots.map((s) => {
                  const dt = new Date(s.startTime);
                  return (
                    <Link
                      key={s.id}
                      to={`/showtimes/${s.id}/seats`}
                      className="px-5 py-3 rounded-lg text-sm font-medium border border-hairline bg-surface-container hover:bg-surface-variant hover:border-primary/40 text-on-surface transition-colors"
                    >
                      {dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ·{" "}
                      {dt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}{" "}
                      <span className="opacity-60 text-xs">· {s.roomName}</span>
                    </Link>
                  );
                })}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
