import { useState, useRef, useEffect, useCallback } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import { API_BASE_URL } from "../Chat";

// WebSocket URL is constructed dynamically for SockJS

export const useWebSocket = (username, token, onMessageReceived, onTypingUpdate, onCallSignal) => {
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const stompClientRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingTimeRef = useRef(0);

  // Connect to WebSocket
  const connect = useCallback(() => {
    setConnectionError("");
    const socket = new SockJS(`${API_BASE_URL}/ws`);

    const client = new Client({
      webSocketFactory: () => socket,
      connectHeaders: {
        username,
        Authorization: token ? `Bearer ${token}` : undefined,
      },
      onConnect: () => {
        setConnected(true);
        setConnectionError("");

        // Subscribe to private user queue for messages
        client.subscribe("/user/queue/messages", (msg) => {
          try {
            const message = JSON.parse(msg.body);
            console.log("Received message via WebSocket:", message);
            onMessageReceived?.(message);
          } catch (err) {
            console.error("Error processing incoming message:", err);
          }
        });

        // Subscribe to typing indicators
        client.subscribe("/user/queue/typing", (msg) => {
          try {
            const event = JSON.parse(msg.body);
            onTypingUpdate?.(event);
          } catch (err) {
            console.error("Error processing typing event:", err);
          }
        });

        // Subscribe to call signaling
        client.subscribe("/user/queue/call-signal", (msg) => {
          try {
            const signal = JSON.parse(msg.body);
            console.log("📡 WEBSOCKET: Received call signal:", signal.type, "from:", signal.from);
            onCallSignal?.(signal);
          } catch (err) {
            console.error("❌ Error processing call signal:", err);
          }
        });

        // Subscribe to message updates (edit/delete)
        client.subscribe("/user/queue/message-updated", (msg) => {
          try {
            const updatedMessage = JSON.parse(msg.body);
            onMessageReceived?.(updatedMessage);
          } catch (err) {
            console.error("Error processing message update:", err);
          }
        });
      },
      onDisconnect: () => {
        setConnected(false);
      },
      onStompError: (frame) => {
        const message = frame.headers["message"] || "Broker error";
        console.error("Broker reported error:", message);
        setConnectionError(message);
        setConnected(false);
      },
      onWebSocketError: (event) => {
        console.error("WebSocket error:", event);
        setConnectionError("Unable to connect to chat server");
        setConnected(false);
      },
    });

    stompClientRef.current = client;
    client.activate();
  }, [username, token, onMessageReceived, onTypingUpdate, onCallSignal]);

  // Disconnect WebSocket
  const disconnect = useCallback(() => {
    if (stompClientRef.current) {
      stompClientRef.current.deactivate();
      stompClientRef.current = null;
    }
  }, []);

  // Send message
  const sendMessage = useCallback((message) => {
    const client = stompClientRef.current;
    if (!client || !connected) {
      console.error("WebSocket not connected");
      return false;
    }

    try {
      client.publish({
        destination: "/app/chat.private",
        body: JSON.stringify(message),
      });
      return true;
    } catch (error) {
      console.error("Error sending message:", error);
      return false;
    }
  }, [connected]);

  // Send typing indicator
  const sendTypingIndicator = useCallback((receiver, isTyping) => {
    const client = stompClientRef.current;
    if (!client || !connected || !client.connected) {
      return;
    }

    try {
      const now = Date.now();
      // Throttle typing events (send max once per second)
      if (now - lastTypingTimeRef.current > 1000) {
        lastTypingTimeRef.current = now;

        const destination = isTyping ? "/app/typing.start" : "/app/typing.stop";
        client.publish({
          destination,
          body: JSON.stringify({
            receiver,
            typing: isTyping,
          }),
        });
      }

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing after 2 seconds of no input
      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          if (client && connected && client.connected) {
            try {
              client.publish({
                destination: "/app/typing.stop",
                body: JSON.stringify({
                  receiver,
                  typing: false,
                }),
              });
            } catch (err) {
              console.error("Error sending typing stop:", err);
            }
          }
        }, 2000);
      }
    } catch (err) {
      console.error("Error sending typing indicator:", err);
    }
  }, [connected]);

  // Send call signal
  const sendCallSignal = useCallback((signal) => {
    const client = stompClientRef.current;
    if (!client || !connected) {
      console.error("❌ WebSocket not connected for sending signal");
      return false;
    }

    try {
      const destination = `/app/call.${signal.type}`;
      console.log("📡 Publishing to destination:", destination);
      client.publish({
        destination,
        body: JSON.stringify(signal),
      });
      console.log("✅ Signal published successfully");
      return true;
    } catch (error) {
      console.error("❌ Error publishing signal:", error);
      return false;
    }
  }, [connected]);

  // Auto-connect when component mounts
  useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    connected,
    connectionError,
    sendMessage,
    sendTypingIndicator,
    sendCallSignal,
    reconnect: connect,
    disconnect,
  };
};
