"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Loader2, CheckCheck } from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { formatDateTime } from "@/lib/utils";

export default function NotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, loading } = useAuth();

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await api.get("/notifications")).data.data,
    enabled: !!user,
  });

  const markMutation = useMutation({
    mutationFn: (id) => api.put(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries(["notifications"]),
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.put("/notifications/read-all"),
    onSuccess: () => { toast.success("সব পড়া হয়েছে"); qc.invalidateQueries(["notifications"]); },
  });

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>;

  return (
    <UserLayout title="নোটিফিকেশন">
      {notifications?.length > 0 && (
        <div className="flex justify-end mb-3">
          <button onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isLoading}
            className="h-9 px-3 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center gap-1.5">
            <CheckCheck size={14} /> সব পড়া হিসেবে চিহ্নিত করুন
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" size={28} /></div>
      ) : !notifications?.length ? (
        <div className="bg-white dark:bg-darksurface rounded-card p-10 text-center shadow-card">
          <Bell size={48} className="mx-auto text-textsecondary mb-3" />
          <div className="text-textsecondary">কোনো নোটিফিকেশন নেই</div>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div key={n.id}
              className={`bg-white dark:bg-darksurface rounded-card p-4 shadow-card border-l-4 ${
                n.is_read ? "border-l-slate-200" : "border-l-primary"
              }`}>
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  n.is_read ? "bg-slate-100 dark:bg-slate-700" : "bg-primary/10"
                }`}>
                  <Bell size={16} className={n.is_read ? "text-textsecondary" : "text-primary"} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm">{n.title}</div>
                    {!n.is_read && (
                      <button onClick={() => markMutation.mutate(n.id)}
                        className="text-xs text-primary font-bold">পড়া হয়েছে</button>
                    )}
                  </div>
                  <div className="text-xs text-textsecondary mt-1 leading-relaxed">{n.message}</div>
                  <div className="text-[10px] text-textsecondary mt-1.5">{formatDateTime(n.created_at)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </UserLayout>
  );
}
