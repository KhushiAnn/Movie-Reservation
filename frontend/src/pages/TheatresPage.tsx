import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { theaterApi } from "../api/theaterApi";
import { ErrorBanner, GlassCard, Spinner } from "../components/common/UI";
import { ApiError } from "../lib/apiClient";
import type { Room, Theater } from "../types/theater";

export function TheatresPage() {
  const [theaters, setTheaters] = useState<Theater[]>([]);
  const [rooms, setRooms] = useState<Record<number, Room[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    theaterApi
      .list()
      .then(async (data) => {
        setTheaters(data);
        const entries = await Promise.all(data.map(async (t) => [t.id, await theaterApi.listRooms(t.id)] as const));
        setRooms(Object.fromEntries(entries));
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load theatres."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-4xl tracking-wide text-on-surface mb-2">Our Theatres</h1>
      <p className="text-on-surface-variant mb-8">Premium screens near you. Pick one to see what's playing.</p>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-8 w-8" />
        </div>
      ) : theaters.length === 0 ? (
        <p className="text-on-surface-variant text-center py-20">No theatres available yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {theaters.map((t) => (
            <Link key={t.id} to={`/theatres/${t.id}`}>
              <GlassCard className="p-6 animate-fade-in-up opacity-0 hover:border-primary/40 border border-transparent transition-colors cursor-pointer">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-lg text-on-surface mb-1">{t.name}</h3>
                    {t.location && (
                      <p className="text-sm text-on-surface-variant flex items-center gap-1.5 mb-4">
                        <span className="material-symbols-outlined text-base">location_on</span>
                        {t.location}
                      </p>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant">chevron_right</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(rooms[t.id] ?? []).map((r) => (
                    <span
                      key={r.id}
                      className="px-3 py-1.5 rounded-full bg-surface-container-high text-xs text-on-surface-variant"
                    >
                      {r.name} · {r.seatCount} seats
                    </span>
                  ))}
                  {(rooms[t.id] ?? []).length === 0 && (
                    <span className="text-xs text-on-surface-variant">No screens configured yet.</span>
                  )}
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
