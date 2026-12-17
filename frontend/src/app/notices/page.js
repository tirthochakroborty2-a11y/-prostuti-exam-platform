"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Loader2, Bell, Search, ChevronRight, Calendar } from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatDate } from "@/lib/utils";

export default function NoticesPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [search, setSearch] = useState("");

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const { data: notices, isLoading } = useQuery({
    queryKey: ["notices"],
    queryFn: async () => (await api.get("/notices")).data.data,
    enabled: !!user,
  });

  const filtered = (notices || []).filter((n) =>
    !search || n.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>;

  return (
    <UserLayout title="নোটিশ">
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
        <input type="text" placeholder="নোটিশ খুঁজুন..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full h-11 pl-10 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-darksurface text-sm" />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" size={28} /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-darksurface rounded-card p-10 text-center shadow-card">
          <Bell size={48} className="mx-auto text-textsecondary mb-3" />
          <div className="text-textsecondary">কোনো নোটিশ নেই</div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <Link key={n.id} href={`/notices/${n.id}`}
              className="block bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-primary/40 transition">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <Bell size={18} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-textprimary dark:text-darktext">{n.title}</div>
                  <div className="text-xs text-textsecondary mt-1 line-clamp-2">{n.content}</div>
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-textsecondary">
                    <Calendar size={11} /> {formatDate(n.published_at || n.created_at)}
                  </div>
                </div>
                <ChevronRight size={16} className="text-textsecondary shrink-0 mt-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </UserLayout>
  );
}
