import { useState } from "react";
import { AdminMoviesTab } from "../components/admin/AdminMoviesTab";
import { AdminTheatersTab } from "../components/admin/AdminTheatersTab";
import { AdminShowtimesTab } from "../components/admin/AdminShowtimesTab";

const TABS = [
  { key: "movies", label: "Movies", icon: "movie" },
  { key: "theaters", label: "Theaters & Seats", icon: "chair" },
  { key: "showtimes", label: "Showtimes", icon: "schedule" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const WORKFLOW_STEPS: Record<TabKey, string> = {
  movies: "Step 1 — Add movies first (title, duration, and metadata). Leave Poster URL blank to get an auto-generated poster.",
  theaters: "Step 2 — Add a theater, then a room inside it, then generate that room's seat grid (rows × seats/row, with optional VIP rows).",
  showtimes: "Step 3 — Once a movie and a room with seats both exist, schedule a showtime linking them at a date/time and price.",
};

export function AdminPage() {
  const [tab, setTab] = useState<TabKey>("movies");

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-display text-4xl tracking-wide text-on-surface mb-2">Admin Console</h1>
      <p className="text-on-surface-variant mb-6">Manage movies, theaters, seats, and showtimes.</p>

      <div className="glass-panel rounded-xl px-5 py-4 mb-8 flex items-start gap-3">
        <span className="material-symbols-outlined text-primary shrink-0 mt-0.5">tips_and_updates</span>
        <p className="text-sm text-on-surface-variant">{WORKFLOW_STEPS[tab]}</p>
      </div>

      <div className="flex gap-2 mb-8 border-b border-hairline">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? "border-primary text-primary"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-lg">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "movies" && <AdminMoviesTab />}
      {tab === "theaters" && <AdminTheatersTab />}
      {tab === "showtimes" && <AdminShowtimesTab />}
    </div>
  );
}
