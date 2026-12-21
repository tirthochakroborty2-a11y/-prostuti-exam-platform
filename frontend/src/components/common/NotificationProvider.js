"use client";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { getSocket } from "@/lib/socket";
import { useAuth } from "@/contexts/AuthContext";

export default function NotificationProvider({ children }) {
  const qc = useQueryClient();
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    if (!socket) return;

    function onNewNotification(notification) {
      qc.invalidateQueries(["notifications"]);
      toast.success(notification.title || "নতুন নোটিফিকেশন", { duration: 5000 });
    }

    function onBroadcast(data) {
      qc.invalidateQueries(["notifications"]);
      qc.invalidateQueries(["notices"]);
      toast.success(`📢 ${data.title}`, { duration: 5000 });
    }

    socket.on("notification:new", onNewNotification);
    socket.on("notification:broadcast", onBroadcast);

    return () => {
      socket.off("notification:new", onNewNotification);
      socket.off("notification:broadcast", onBroadcast);
    };
  }, [user, qc, router]);

  return children;
}
