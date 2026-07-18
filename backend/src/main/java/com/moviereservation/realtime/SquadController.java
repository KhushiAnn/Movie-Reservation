package com.moviereservation.realtime;

import com.moviereservation.realtime.dto.SquadChatMessage;
import com.moviereservation.realtime.dto.SquadCursorMessage;
import com.moviereservation.realtime.dto.SquadPresenceMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.time.Instant;

/**
 * "Watch Squad" — live collaborative seat picking. A squad "room" is
 * entirely ephemeral: it's just a client-generated UUID shared via URL
 * (e.g. /showtimes/5/seats?squad=abc123), with no DB table and no
 * persistence. This controller is a pure relay — clients publish to
 * /app/squad/{roomId}/... and everyone subscribed to
 * /topic/squad/{roomId}/... receives it. There is no server-side
 * validation of room membership or message authenticity beyond the
 * existing public WebSocket connection (see SecurityConfig's /ws/**
 * entry) — this is a low-stakes, fun coordination layer, not a trusted
 * channel, and it never touches reservation/seat-hold logic directly.
 */
@Controller
@RequiredArgsConstructor
public class SquadController {

    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/squad/{roomId}/presence")
    public void handlePresence(@DestinationVariable String roomId, SquadPresenceMessage message) {
        messagingTemplate.convertAndSend("/topic/squad/" + roomId + "/presence", message);
    }

    @MessageMapping("/squad/{roomId}/cursor")
    public void handleCursor(@DestinationVariable String roomId, SquadCursorMessage message) {
        messagingTemplate.convertAndSend("/topic/squad/" + roomId + "/cursor", message);
    }

    @MessageMapping("/squad/{roomId}/chat")
    public void handleChat(@DestinationVariable String roomId, SquadChatMessage message) {
        SquadChatMessage stamped = new SquadChatMessage(
                message.userId(), message.userName(), message.text(), Instant.now().toString());
        messagingTemplate.convertAndSend("/topic/squad/" + roomId + "/chat", stamped);
    }
}
