import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";
const WS_URL = API_BASE_URL.replace(/^http/, "ws") + "/ws";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

interface SeatStatusUpdate {
  seatId: number;
  status: "AVAILABLE" | "HELD" | "BOOKED";
}

/**
 * Subscribes to /topic/showtimes/{showtimeId}/seats and calls onUpdate
 * whenever the server broadcasts a seat status change (another user
 * holding, confirming, or releasing a seat).
 *
 * This is a UX layer only — the seat map's initial load and any hold
 * attempt always go through the real REST API, which is what actually
 * enforces correctness. If the WebSocket connection drops, the person
 * just stops seeing live updates from other users; nothing about their
 * own ability to book correctly depends on it.
 */
export function useSeatStatusUpdates(showtimeId: number | null, onUpdate: (updates: SeatStatusUpdate[]) => void) {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (!showtimeId) return;

    const client = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 4000,
      onConnect: () => {
        setStatus("connected");
        client.subscribe(`/topic/showtimes/${showtimeId}/seats`, (message) => {
          try {
            const updates: SeatStatusUpdate[] = JSON.parse(message.body);
            onUpdateRef.current(updates);
          } catch {
            // ignore malformed message - purely additive UX feature
          }
        });
      },
      onDisconnect: () => setStatus("disconnected"),
      onWebSocketClose: () => setStatus("disconnected"),
      onStompError: () => setStatus("disconnected"),
    });

    setStatus("connecting");
    client.activate();

    return () => {
      client.deactivate();
    };
  }, [showtimeId]);

  return status;
}
