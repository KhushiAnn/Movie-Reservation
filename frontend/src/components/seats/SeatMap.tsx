import { useState } from "react";
import type { SeatMapSeat } from "../../types/seat";
import type { SquadMember } from "../../lib/squad";

interface SeatMapProps {
  seats: SeatMapSeat[];
  selectedSeatIds: Set<number>;
  onToggleSeat: (seat: SeatMapSeat) => void;
  squadCursors?: Map<number, SquadMember[]>;
  onHoverSeat?: (seatId: number | null) => void;
}

function groupByRow(seats: SeatMapSeat[]): Map<string, SeatMapSeat[]> {
  const rows = new Map<string, SeatMapSeat[]>();
  for (const seat of seats) {
    const existing = rows.get(seat.rowLabel) ?? [];
    existing.push(seat);
    rows.set(seat.rowLabel, existing);
  }
  return rows;
}

function seatClasses(seat: SeatMapSeat, selected: boolean, shaking: boolean): string {
  const base =
    "w-8 h-8 md:w-9 md:h-9 rounded flex items-center justify-center text-[10px] font-mono transition-all select-none";
  const shakeClass = shaking ? " animate-shake" : "";

  if (seat.status === "BOOKED") {
    return `${base}${shakeClass} bg-secondary/20 text-secondary/50 cursor-not-allowed border border-transparent`;
  }
  if (seat.status === "HELD") {
    return `${base}${shakeClass} bg-tertiary/25 text-tertiary border border-tertiary/50 cursor-not-allowed seat-pulse`;
  }
  if (selected) {
    return `${base} bg-primary-container text-on-primary-container border border-primary-container cursor-pointer scale-110 shadow-lg shadow-primary-container/30`;
  }
  if (seat.seatType === "VIP") {
    return `${base} bg-transparent border border-tertiary text-tertiary hover:bg-tertiary/10 hover:scale-105 cursor-pointer`;
  }
  return `${base} bg-surface-container border border-hairline text-on-surface-variant hover:bg-surface-variant hover:border-hairline-strong hover:scale-105 cursor-pointer`;
}

export function SeatMap({ seats, selectedSeatIds, onToggleSeat, squadCursors, onHoverSeat }: SeatMapProps) {
  const rows = groupByRow(seats);
  const rowLabels = Array.from(rows.keys()).sort();
  const [shakingSeatId, setShakingSeatId] = useState<number | null>(null);

  function handleClick(seat: SeatMapSeat) {
    if (seat.status !== "AVAILABLE") {
      setShakingSeatId(seat.seatId);
      window.setTimeout(() => setShakingSeatId((current) => (current === seat.seatId ? null : current)), 400);
      return;
    }
    onToggleSeat(seat);
  }

  return (
    <div className="w-full">
      <div className="relative max-w-lg mx-auto mb-10" aria-hidden="true">
        <div className="screen-curve" />
        <span className="absolute inset-x-0 top-[55%] text-center text-[11px] tracking-[0.4em] uppercase text-on-surface-variant">
          Screen
        </span>
      </div>

      <div className="flex flex-col items-center gap-2 mb-6 overflow-x-auto pb-2">
        {rowLabels.map((rowLabel) => (
          <div key={rowLabel} className="flex items-center gap-2">
            <span className="w-4 text-right text-xs font-mono text-on-surface-variant">{rowLabel}</span>
            <div className="flex gap-1.5">
              {rows
                .get(rowLabel)!
                .sort((a, b) => a.seatNumber - b.seatNumber)
                .map((seat) => {
                  const selected = selectedSeatIds.has(seat.seatId);
                  const squadders = squadCursors?.get(seat.seatId) ?? [];
                  return (
                    <div key={seat.seatId} className="relative">
                      <button
                        type="button"
                        onClick={() => handleClick(seat)}
                        onMouseEnter={() => onHoverSeat?.(seat.seatId)}
                        onMouseLeave={() => onHoverSeat?.(null)}
                        title={`${seat.rowLabel}${seat.seatNumber} — ${seat.seatType}${seat.status !== "AVAILABLE" ? ` (${seat.status.toLowerCase()})` : ""}`}
                        className={seatClasses(seat, selected, shakingSeatId === seat.seatId)}
                      >
                        {seat.seatNumber}
                      </button>

                      {squadders.length > 0 && (
                        <div
                          className="absolute -top-1.5 -right-1.5 flex -space-x-1"
                          title={squadders.map((m) => m.userName).join(", ") + " looking here"}
                        >
                          {squadders.slice(0, 3).map((m) => (
                            <span
                              key={m.userId}
                              className="w-3 h-3 rounded-full border border-surface animate-fade-in"
                              style={{ backgroundColor: m.colorHex }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>

      {selectedSeatIds.size > 0 && (
        <p className="text-center text-sm text-primary font-medium mb-6 animate-fade-in">
          {selectedSeatIds.size} seat{selectedSeatIds.size > 1 ? "s" : ""} selected
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs text-on-surface-variant border-t border-hairline pt-5">
        <LegendItem className="bg-surface-container border border-hairline" label="Available" />
        <LegendItem className="bg-transparent border border-tertiary" label="VIP" />
        <LegendItem className="bg-primary-container border border-primary-container" label="Selected" />
        <LegendItem className="bg-tertiary/25 border border-tertiary/50" label="Held" />
        <LegendItem className="bg-secondary/20 border border-transparent" label="Booked" />
      </div>
    </div>
  );
}

function LegendItem({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`w-4 h-4 rounded ${className}`} />
      {label}
    </span>
  );
}
