"use client";
import { createContext, useContext, useEffect, useState } from "react";
import api from "@/lib/api";
import { connectSocket, disconnectSocket } from "@/lib/socket";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function fetchProfile() {
    try {
      const res = await api.get("/user/profile");
      setUser(res.data.data);
      // Connect socket after auth
      const sock = connectSocket();
      return res.data.data;
    } catch (e) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("access_token");
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
    return () => disconnectSocket();
  }, []);

  function login(userData, access_token, refresh_token) {
    localStorage.setItem("access_token", access_token);
    localStorage.setItem("refresh_token", refresh_token);
    setUser(userData);
    // Connect socket
    setTimeout(() => connectSocket(), 100);
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (e) {}
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    disconnectSocket();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, refresh: fetchProfile, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
