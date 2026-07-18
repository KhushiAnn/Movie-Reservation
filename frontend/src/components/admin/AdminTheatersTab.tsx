import { useEffect, useState } from "react";
import { adminTheaterApi } from "../../api/adminApi";
import { ErrorBanner, GhostButton, GlassCard, PrimaryButton, Spinner } from "../common/UI";
import { ApiError } from "../../lib/apiClient";
import type { AdminSeat, Room, Theater } from "../../types/theater";

export function AdminTheatersTab() {
  const [theaters, setTheaters] = useState<Theater[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTheaterId, setSelectedTheaterId] = useState<number | null>(null);

  const [newTheaterName, setNewTheaterName] = useState("");
  const [newTheaterLocation, setNewTheaterLocation] = useState("");

  function loadTheaters() {
    setLoading(true);
    adminTheaterApi
      .listTheaters()
      .then((data) => {
        setTheaters(data);
        if (!selectedTheaterId && data.length > 0) setSelectedTheaterId(data[0].id);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load theaters."))
      .finally(() => setLoading(false));
  }

  useEffect(loadTheaters, []);

  async function handleCreateTheater() {
    if (!newTheaterName) return;
    try {
      await adminTheaterApi.createTheater({ name: newTheaterName, location: newTheaterLocation || undefined });
      setNewTheaterName("");
      setNewTheaterLocation("");
      loadTheaters();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create theater.");
    }
  }

  async function handleDeleteTheater(id: number) {
    try {
      await adminTheaterApi.deleteTheater(id);
      if (selectedTheaterId === id) setSelectedTheaterId(null);
      loadTheaters();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete theater — it may have showtimes with bookings.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
      <div>
        <GlassCard className="p-5 mb-4">
          <h3 className="font-semibold text-on-surface mb-3 text-sm">Add Theater</h3>
          <div className="space-y-2">
            <input
              placeholder="Name"
              value={newTheaterName}
              onChange={(e) => setNewTheaterName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
            />
            <input
              placeholder="Location"
              value={newTheaterLocation}
              onChange={(e) => setNewTheaterLocation(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
            />
            <PrimaryButton className="w-full py-2 text-sm" disabled={!newTheaterName} onClick={handleCreateTheater}>
              Add Theater
            </PrimaryButton>
          </div>
        </GlassCard>

        {error && <ErrorBanner message={error} />}

        {loading ? (
          <Spinner />
        ) : (
          <div className="space-y-2">
            {theaters.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedTheaterId(t.id)}
                className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                  selectedTheaterId === t.id
                    ? "bg-primary-container/15 border-primary-container text-on-surface"
                    : "bg-surface-container border-hairline text-on-surface-variant hover:bg-surface-variant"
                }`}
              >
                <p className="font-medium text-sm">{t.name}</p>
                <p className="text-xs opacity-70">{t.location ?? "No location set"}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        {selectedTheaterId ? (
          <RoomsPanel theaterId={selectedTheaterId} onTheaterDeleted={() => handleDeleteTheater(selectedTheaterId)} />
        ) : (
          <p className="text-on-surface-variant">Select or create a theater to manage its rooms.</p>
        )}
      </div>
    </div>
  );
}

function RoomsPanel({ theaterId, onTheaterDeleted }: { theaterId: number; onTheaterDeleted: () => void }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newRoomName, setNewRoomName] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);

  function load() {
    setLoading(true);
    adminTheaterApi
      .listRooms(theaterId)
      .then((data) => {
        setRooms(data);
        setSelectedRoomId(data[0]?.id ?? null);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load rooms."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [theaterId]);

  async function handleCreateRoom() {
    if (!newRoomName) return;
    try {
      await adminTheaterApi.createRoom(theaterId, newRoomName);
      setNewRoomName("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create room.");
    }
  }

  async function handleDeleteRoom(roomId: number) {
    try {
      await adminTheaterApi.deleteRoom(theaterId, roomId);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete room — it may have showtimes with bookings.");
    }
  }

  return (
    <div className="space-y-4">
      <GlassCard className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-on-surface text-sm">Rooms</h3>
          <GhostButton className="px-3 py-1.5 text-xs text-error" onClick={onTheaterDeleted}>
            Delete This Theater
          </GhostButton>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            placeholder="New room name (e.g. Room 3)"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
          />
          <PrimaryButton className="py-2 px-4 text-sm" disabled={!newRoomName} onClick={handleCreateRoom}>
            Add
          </PrimaryButton>
        </div>

        {error && (
          <div className="mb-3">
            <ErrorBanner message={error} />
          </div>
        )}

        {loading ? (
          <Spinner />
        ) : (
          <div className="flex flex-wrap gap-2">
            {rooms.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedRoomId(r.id)}
                className={`px-4 py-2 rounded-lg border text-sm transition-colors ${
                  selectedRoomId === r.id
                    ? "bg-primary-container/15 border-primary-container text-on-surface"
                    : "bg-surface-container border-hairline text-on-surface-variant hover:bg-surface-variant"
                }`}
              >
                {r.name} <span className="opacity-60 text-xs">({r.seatCount} seats)</span>
              </button>
            ))}
          </div>
        )}
      </GlassCard>

      {selectedRoomId && (
        <SeatsPanel
          theaterId={theaterId}
          roomId={selectedRoomId}
          onDeleteRoom={() => handleDeleteRoom(selectedRoomId)}
        />
      )}
    </div>
  );
}

function SeatsPanel({
  theaterId,
  roomId,
  onDeleteRoom,
}: {
  theaterId: number;
  roomId: number;
  onDeleteRoom: () => void;
}) {
  const [seats, setSeats] = useState<AdminSeat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rowCount, setRowCount] = useState("5");
  const [seatsPerRow, setSeatsPerRow] = useState("8");
  const [vipRows, setVipRows] = useState("E");
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    adminTheaterApi
      .listSeats(theaterId, roomId)
      .then(setSeats)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load seats."))
      .finally(() => setLoading(false));
  }

  useEffect(load, [theaterId, roomId]);

  async function handleGenerate() {
    setBusy(true);
    setError(null);
    try {
      await adminTheaterApi.generateSeats(
        theaterId,
        roomId,
        Number(rowCount),
        Number(seatsPerRow),
        vipRows
          .split(",")
          .map((r) => r.trim().toUpperCase())
          .filter(Boolean)
      );
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not generate seats.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClear() {
    setBusy(true);
    setError(null);
    try {
      await adminTheaterApi.clearSeats(theaterId, roomId);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not clear seats — some may have existing reservations.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard className="p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-on-surface text-sm">Seats ({seats.length})</h3>
        <GhostButton className="px-3 py-1.5 text-xs text-error" onClick={onDeleteRoom}>
          Delete This Room
        </GhostButton>
      </div>

      {error && (
        <div className="mb-3">
          <ErrorBanner message={error} />
        </div>
      )}

      {seats.length === 0 && !loading ? (
        <div className="flex flex-wrap items-end gap-2 mb-2">
          <NumField label="Rows" value={rowCount} onChange={setRowCount} />
          <NumField label="Seats/Row" value={seatsPerRow} onChange={setSeatsPerRow} />
          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">VIP Rows (e.g. E,F)</label>
            <input
              value={vipRows}
              onChange={(e) => setVipRows(e.target.value)}
              className="w-24 px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <PrimaryButton className="py-2 px-4 text-sm" disabled={busy} onClick={handleGenerate}>
            {busy ? <Spinner /> : "Generate Seats"}
          </PrimaryButton>
        </div>
      ) : loading ? (
        <Spinner />
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5 mb-4 max-h-48 overflow-y-auto">
            {seats.map((s) => (
              <span
                key={s.id}
                title={s.seatType}
                className={`w-8 h-8 flex items-center justify-center rounded text-[10px] font-mono border ${
                  s.seatType === "VIP"
                    ? "border-tertiary text-tertiary"
                    : "border-hairline text-on-surface-variant bg-surface-container-high"
                }`}
              >
                {s.rowLabel}
                {s.seatNumber}
              </span>
            ))}
          </div>
          <GhostButton className="px-4 py-2 text-xs text-error" disabled={busy} onClick={handleClear}>
            {busy ? <Spinner /> : "Clear All Seats"}
          </GhostButton>
        </>
      )}
    </GlassCard>
  );
}

function NumField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-xs font-medium text-on-surface-variant mb-1">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-20 px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-sm text-on-surface focus:outline-none focus:border-primary"
      />
    </div>
  );
}
