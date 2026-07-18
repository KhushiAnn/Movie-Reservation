import { useCallback, useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import { colorForName } from "./avatarColor";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";
const WS_URL = API_BASE_URL.replace(/^http/, "ws") + "/ws";
const CURSOR_THROTTLE_MS = 200;

export interface SquadMember {
  userId: string;
  userName: string;
  colorHex: string;
}

export interface SquadChatEntry {
  userId: string;
  userName: string;
  text: string;
  timestamp: string;
}

/**
 * "Watch Squad" — live collaborative seat picking. A room is just a
 * client-generated UUID shared via the URL; nothing is persisted
 * server-side. This hook manages joining/leaving presence, broadcasting
 * which seat the current person is hovering, and a lightweight chat log.
 *
 * This never touches actual seat holds — it's a coordination layer on
 * top of the real booking flow, not a replacement for it.
 */
export function useSquad(roomId: string | null, currentUserId: string, currentUserName: string) {
  const [members, setMembers] = useState<Map<string, SquadMember>>(new Map());
  const [cursors, setCursors] = useState<Map<number, SquadMember[]>>(new Map()); // seatId -> who's considering it
  const [messages, setMessages] = useState<SquadChatEntry[]>([]);
  const [connected, setConnected] = useState(false);

  const clientRef = useRef<Client | null>(null);
  const lastSeatSentRef = useRef<number | null>(null);
  const throttleRef = useRef<number | null>(null);
  const myColor = colorForName(currentUserName);

  useEffect(() => {
    if (!roomId) return;

    const client = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 4000,
      onConnect: () => {
        setConnected(true);

        client.subscribe(`/topic/squad/${roomId}/presence`, (msg) => {
          const payload = JSON.parse(msg.body) as SquadMember & { action: "join" | "leave" };
          setMembers((prev) => {
            const next = new Map(prev);
            if (payload.action === "join") next.set(payload.userId, payload);
            else next.delete(payload.userId);
            return next;
          });
        });

        client.subscribe(`/topic/squad/${roomId}/cursor`, (msg) => {
          const payload = JSON.parse(msg.body) as SquadMember & { seatId: number | null };
          setCursors((prev) => {
            const next = new Map(prev);
            for (const [seatId, occupants] of next) {
              next.set(seatId, occupants.filter((o) => o.userId !== payload.userId));
              if (next.get(seatId)!.length === 0) next.delete(seatId);
            }
            if (payload.seatId != null) {
              const existing = next.get(payload.seatId) ?? [];
              next.set(payload.seatId, [...existing, payload]);
            }
            return next;
          });
        });

        client.subscribe(`/topic/squad/${roomId}/chat`, (msg) => {
          const payload = JSON.parse(msg.body) as SquadChatEntry;
          setMessages((prev) => [...prev, payload]);
        });

        client.publish({
          destination: `/app/squad/${roomId}/presence`,
          body: JSON.stringify({ userId: currentUserId, userName: currentUserName, colorHex: myColor, action: "join" }),
        });
      },
      onDisconnect: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
    });

    clientRef.current = client;
    client.activate();

    return () => {
      if (client.connected) {
        client.publish({
          destination: `/app/squad/${roomId}/presence`,
          body: JSON.stringify({ userId: currentUserId, userName: currentUserName, colorHex: myColor, action: "leave" }),
        });
      }
      client.deactivate();
      clientRef.current = null;
      setMembers(new Map());
      setCursors(new Map());
      setMessages([]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, currentUserId, currentUserName]);

  const announceHoveredSeat = useCallback(
    (seatId: number | null) => {
      if (!roomId || !clientRef.current?.connected) return;
      if (seatId === lastSeatSentRef.current) return;

      if (throttleRef.current) window.clearTimeout(throttleRef.current);
      throttleRef.current = window.setTimeout(() => {
        lastSeatSentRef.current = seatId;
        clientRef.current?.publish({
          destination: `/app/squad/${roomId}/cursor`,
          body: JSON.stringify({ userId: currentUserId, userName: currentUserName, colorHex: myColor, seatId }),
        });
      }, CURSOR_THROTTLE_MS);
    },
    [roomId, currentUserId, currentUserName, myColor]
  );

  const sendChatMessage = useCallback(
    (text: string) => {
      if (!roomId || !clientRef.current?.connected || !text.trim()) return;
      clientRef.current.publish({
        destination: `/app/squad/${roomId}/chat`,
        body: JSON.stringify({ userId: currentUserId, userName: currentUserName, text: text.trim() }),
      });
    },
    [roomId, currentUserId, currentUserName]
  );

  return { members: Array.from(members.values()), cursors, messages, connected, announceHoveredSeat, sendChatMessage };
}
