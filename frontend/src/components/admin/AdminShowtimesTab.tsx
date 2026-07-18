import { useEffect, useState, type ReactNode } from "react";
import { showtimeApi } from "../../api/showtimeApi";
import { movieApi } from "../../api/movieApi";
import { adminTheaterApi } from "../../api/adminApi";
import { ErrorBanner, GhostButton, GlassCard, PrimaryButton, Spinner } from "../common/UI";
import { ApiError } from "../../lib/apiClient";
import type { Showtime } from "../../types/showtime";
import type { Movie } from "../../types/movie";
import type { Room, Theater } from "../../types/theater";

export function AdminShowtimesTab() {
  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [theaters, setTheaters] = useState<Theater[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [movieId, setMovieId] = useState("");
  const [theaterId, setTheaterId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [basePrice, setBasePrice] = useState("");

  function load() {
    setLoading(true);
    Promise.all([showtimeApi.adminList({ size: 100 }), movieApi.adminList(0, 100), adminTheaterApi.listTheaters()])
      .then(([showtimesRes, moviesRes, theatersRes]) => {
        setShowtimes(showtimesRes.content);
        setMovies(moviesRes.content);
        setTheaters(theatersRes);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load data."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  useEffect(() => {
    if (!theaterId) {
      setRooms([]);
      return;
    }
    adminTheaterApi.listRooms(Number(theaterId)).then(setRooms);
  }, [theaterId]);

  async function handleCreate() {
    setSaving(true);
    setError(null);
    try {
      await showtimeApi.adminCreate({
        movieId: Number(movieId),
        roomId: Number(roomId),
        startTime,
        basePrice: Number(basePrice),
      });
      setMovieId("");
      setRoomId("");
      setStartTime("");
      setBasePrice("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create showtime — check for overlaps.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(id: number) {
    try {
      await showtimeApi.adminCancel(id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel this showtime.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
      <div>
        {error && (
          <div className="mb-4">
            <ErrorBanner message={error} />
          </div>
        )}
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner className="h-7 w-7" />
          </div>
        ) : (
          <div className="space-y-3">
            {showtimes.map((s) => (
              <GlassCard key={s.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-on-surface">{s.movieTitle}</p>
                  <p className="text-xs text-on-surface-variant">
                    {s.theaterName} · {s.roomName} ·{" "}
                    {new Date(s.startTime).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} ·
                    ₹{s.basePrice} ·{" "}
                    <span
                      className={
                        s.status === "ACTIVE" ? "text-tertiary" : s.status === "CANCELLED" ? "text-error" : ""
                      }
                    >
                      {s.status}
                    </span>
                  </p>
                </div>
                {s.status === "ACTIVE" && (
                  <GhostButton className="px-3 py-1.5 text-xs shrink-0" onClick={() => handleCancel(s.id)}>
                    Cancel
                  </GhostButton>
                )}
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      <GlassCard className="p-5 h-fit sticky top-24">
        <h3 className="font-semibold text-on-surface mb-4">Add Showtime</h3>
        <div className="space-y-3">
          <Select label="Movie" value={movieId} onChange={setMovieId}>
            <option value="">Select a movie…</option>
            {movies.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </Select>

          <Select label="Theater" value={theaterId} onChange={setTheaterId}>
            <option value="">Select a theater…</option>
            {theaters.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>

          <Select label="Room" value={roomId} onChange={setRoomId}>
            <option value="">Select a room…</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">Start Time</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">Base Price (₹)</label>
            <input
              type="number"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <PrimaryButton
            className="w-full py-2.5"
            disabled={saving || !movieId || !roomId || !startTime || !basePrice}
            onClick={handleCreate}
          >
            {saving ? <Spinner /> : "Create Showtime"}
          </PrimaryButton>
        </div>
      </GlassCard>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-on-surface-variant mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
      >
        {children}
      </select>
    </div>
  );
}
