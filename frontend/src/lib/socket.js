"use client";
import { io } from "socket.io-client";

let socket = null;

export function connectSocket() {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem("access_token");
  if (!token) return null;

  // Already connected
  if (socket && socket.connected) return socket;

  // Already exists but disconnected — reconnect
  if (socket && !socket.connected) {
    socket.auth = { token };
    socket.connect();
    return socket;
  }

  const API_URL =
    process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ||
    "http://localhost:5000";

  socket = io(API_URL, {
    path: "/socket.io",
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
    autoConnect: true,
  });

  socket.on("connect", () => console.log("🔌 Socket connected"));
  socket.on("disconnect", () => console.log("❌ Socket disconnected"));
  socket.on("connect_error", (err) => console.warn("Socket error:", err.message));

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket() {
  return socket;
}
