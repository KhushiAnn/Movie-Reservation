import { useEffect, useState } from "react";
import { movieApi } from "../../api/movieApi";
import { ErrorBanner, GhostButton, GlassCard, PrimaryButton, Spinner } from "../common/UI";
import { GeneratedPoster } from "../movies/GeneratedPoster";
import { ApiError } from "../../lib/apiClient";
import type { Movie } from "../../types/movie";

const emptyForm = {
  title: "",
  description: "",
  durationMinutes: "",
  genre: "",
  actors: "",
  posterUrl: "",
  trailerUrl: "",
  releaseDate: "",
  language: "",
  director: "",
  certification: "",
  rating: "",
};

export function AdminMoviesTab() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    movieApi
      .adminList(0, 100)
      .then((res) => setMovies(res.content))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load movies."))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function startEdit(movie: Movie) {
    setEditingId(movie.id);
    setForm({
      title: movie.title,
      description: movie.description ?? "",
      durationMinutes: String(movie.durationMinutes),
      genre: movie.genre ?? "",
      actors: movie.actors ?? "",
      posterUrl: movie.posterUrl ?? "",
      trailerUrl: movie.trailerUrl ?? "",
      releaseDate: movie.releaseDate ?? "",
      language: movie.language ?? "",
      director: movie.director ?? "",
      certification: movie.certification ?? "",
      rating: movie.rating != null ? String(movie.rating) : "",
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const payload = {
      title: form.title,
      description: form.description || undefined,
      durationMinutes: Number(form.durationMinutes),
      genre: form.genre || undefined,
      actors: form.actors || undefined,
      posterUrl: form.posterUrl || undefined,
      trailerUrl: form.trailerUrl || undefined,
      releaseDate: form.releaseDate || undefined,
      language: form.language || undefined,
      director: form.director || undefined,
      certification: form.certification || undefined,
      rating: form.rating ? Number(form.rating) : undefined,
    };
    try {
      if (editingId) {
        await movieApi.adminUpdate(editingId, payload);
      } else {
        await movieApi.adminCreate(payload);
      }
      resetForm();
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save this movie.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(movie: Movie) {
    try {
      if (movie.active) await movieApi.adminDeactivate(movie.id);
      else await movieApi.adminActivate(movie.id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update this movie.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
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
            {movies.map((m) => (
              <GlassCard key={m.id} className="p-4 flex items-center gap-4">
                <div className="w-12 h-16 shrink-0 rounded-md overflow-hidden bg-surface-container-high border border-hairline">
                  {m.posterUrl ? (
                    <img src={m.posterUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <GeneratedPoster title={m.title} genre={m.genre} className="w-full h-full" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-on-surface">
                    {m.title} {!m.active && <span className="text-xs text-secondary ml-2">(inactive)</span>}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {m.genre ?? "—"} · {m.durationMinutes} min
                    {m.certification && ` · ${m.certification}`}
                    {m.rating != null && ` · ★ ${m.rating.toFixed(1)}`}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <GhostButton className="px-3 py-1.5 text-xs" onClick={() => startEdit(m)}>
                    Edit
                  </GhostButton>
                  <GhostButton className="px-3 py-1.5 text-xs" onClick={() => toggleActive(m)}>
                    {m.active ? "Deactivate" : "Activate"}
                  </GhostButton>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      <GlassCard className="p-5 h-fit sticky top-24">
        <h3 className="font-semibold text-on-surface mb-4">{editingId ? "Edit Movie" : "Add Movie"}</h3>
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="flex-1 space-y-3">
              <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
              <Input label="Genre" value={form.genre} onChange={(v) => setForm({ ...form, genre: v })} />
            </div>
            <div className="w-16 aspect-[2/3] rounded-lg overflow-hidden bg-surface-container-high border border-hairline shrink-0">
              {form.posterUrl ? (
                <img
                  src={form.posterUrl}
                  alt="Poster preview"
                  className="w-full h-full object-cover"
                  onError={(e) => (e.currentTarget.style.opacity = "0.2")}
                />
              ) : (
                <GeneratedPoster title={form.title || "Untitled"} genre={form.genre} className="w-full h-full" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Duration (min)"
              type="number"
              value={form.durationMinutes}
              onChange={(v) => setForm({ ...form, durationMinutes: v })}
            />
            <Input
              label="Rating (0-10)"
              type="number"
              value={form.rating}
              onChange={(v) => setForm({ ...form, rating: v })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Release Date"
              type="date"
              value={form.releaseDate}
              onChange={(v) => setForm({ ...form, releaseDate: v })}
            />
            <Input
              label="Certification"
              value={form.certification}
              onChange={(v) => setForm({ ...form, certification: v })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Language" value={form.language} onChange={(v) => setForm({ ...form, language: v })} />
            <Input label="Director" value={form.director} onChange={(v) => setForm({ ...form, director: v })} />
          </div>

          <Input label="Actors (comma-separated)" value={form.actors} onChange={(v) => setForm({ ...form, actors: v })} />
          <Input label="Poster URL (leave blank for generated art)" value={form.posterUrl} onChange={(v) => setForm({ ...form, posterUrl: v })} />

          <div>
            <Input
              label="Trailer URL (YouTube embed format)"
              value={form.trailerUrl}
              onChange={(v) => setForm({ ...form, trailerUrl: v })}
            />
            <p className="text-[11px] text-on-surface-variant mt-1">e.g. https://www.youtube.com/embed/VIDEO_ID</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <PrimaryButton
              className="flex-1 py-2.5"
              disabled={saving || !form.title || !form.durationMinutes}
              onClick={handleSubmit}
            >
              {saving ? <Spinner /> : editingId ? "Save Changes" : "Create Movie"}
            </PrimaryButton>
            {editingId && (
              <GhostButton className="py-2.5" onClick={resetForm}>
                Cancel
              </GhostButton>
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-on-surface-variant mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
      />
    </div>
  );
}
