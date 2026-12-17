"use client";
import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";

export default function Header({ title, showSearch = true, showNotif = true, showLogo = true }) {
  const { user } = useAuth();
  const initials = user?.name ? user.name.charAt(0).toUpperCase() : "U";

  const { data: notifications } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await api.get("/notifications")).data.data,
    enabled: !!user,
    refetchInterval: 30000, // refresh every 30s as fallback
  });

  const unreadCount = (notifications || []).filter((n) => !n.is_read).length;

  return (
    <header className="sticky top-0 z-40 bg-surface/95 dark:bg-darksurface/95 backdrop-blur border-b border-borderlight dark:border-slate-700">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {showLogo ? <Logo size="sm" /> : <h1 className="text-lg font-bold truncate">{title}</h1>}
        </div>
        <div className="flex items-center gap-1">
          {showSearch && (
            <Link
              href="/exams"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-textsecondary hover:bg-background dark:hover:bg-slate-800 transition"
            >
              <Search size={20} />
            </Link>
          )}
          {showNotif && (
            <Link
              href="/notifications"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-textsecondary hover:bg-background dark:hover:bg-slate-800 transition relative"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>
          )}
          <Link
            href="/profile"
            className="w-9 h-9 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center ml-1"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="avatar" className="w-full h-full rounded-full object-cover" />
            ) : (
              initials
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
