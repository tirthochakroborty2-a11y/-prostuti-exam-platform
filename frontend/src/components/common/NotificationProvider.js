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
      // Refresh notifications list
      qc.invalidateQueries(["notifications"]);

      // Show toast
      toast.custom((t) => (
        <div
          className={`${
            t.visible ? "animate-enter" : "animate-leave"
          } max-w-md w-full bg-white dark:bg-darksurface shadow-lg rounded-2xl pointer-events-auto flex ring-1 ring-slate-200 dark:ring-slate-700 p-4`}
          onClick={() => {
            toast.dismiss(t.id);
            router.push("/notifications");
          }}
        >
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-lg">🔔</span>
              </div>
              <div className="text-sm font-bold text-textprimary dark:text-darktext">
                {notification.title}
              </div>
            </div>
            <div className="text-xs text-textsecondary ml-10">
              {notification.message}
            </div>
          </div>
        </div>
      ), { duration: 6000 });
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
