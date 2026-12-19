"use client";
import { Suspense, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Loader2, User, Mail, Shield, Clock, Award, TrendingUp,
  CheckCircle2, XCircle, MinusCircle, Ban, CheckCircle, Trash2, Trophy,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage, formatDate, formatDuration } from "@/lib/utils";

function UserDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-user-detail", id],
    queryFn: async () => (await api.get(`/admin/users/${id}`)).data.data,
  });

  const blockMutation = useMutation({
    mutationFn: () => api.put(`/admin/users/${id}/block`),
    onSuccess: () => {
      toast.success("User ব্লক করা হয়েছে");
      qc.invalidateQueries(["admin-user-detail", id]);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const unblockMutation = useMutation({
    mutationFn: () => api.put(`/admin/users/${id}/unblock`),
    onSuccess: () => {
      toast.success("User আনব্লক করা হয়েছে");
      qc.invalidateQueries(["admin-user-detail", id]);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      toast.success("User ডিলিট সফল");
      router.push("/admin/users");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (isLoading) {
    return (
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    );
  }

  if (error || !data) {
    return (
      <AdminLayout title="Error">
        <div className="bg-danger/10 text-danger p-4 rounded-xl">User পাওয়া যায়নি</div>
      </AdminLayout>
    );
  }

  const { user, stats, attempts } = data;
  const initials = user.name?.charAt(0).toUpperCase() || "?";
  const isBlocked = user.status === "blocked";
  const isSuperAdmin = user.role === "super_admin";

  return (
    <AdminLayout title="User Details" subtitle={user.name}>
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> সব ইউজারে ফিরে যান
      </Link>

      {/* Hero User Card */}
      <div className="bg-gradient-to-br from-primary via-secondary to-accent rounded-card-lg p-6 text-white shadow-xl mb-4 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur border-4 border-white/40 flex items-center justify-center text-3xl font-bold overflow-hidden">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xl font-bold truncate">{user.name}</div>
            <div className="text-sm opacity-90 flex items-center gap-1 mt-1">
              <Mail size={13} /> {user.email}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                {user.role === "super_admin" ? "সুপার অ্যাডমিন" : user.role === "admin" ? "অ্যাডমিন" : "ইউজার"}
              </span>
              {user.is_verified ? (
                <span className="px-2 py-0.5 rounded-full bg-success/30 text-white text-[10px] font-bold flex items-center gap-1">
                  <CheckCircle2 size={10} /> ভেরিফাইড
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-warning/40 text-white text-[10px] font-bold">
                  ✗ আনভেরিফাইড
                </span>
              )}
              {isBlocked && (
                <span className="px-2 py-0.5 rounded-full bg-danger/80 text-white text-[10px] font-bold">
                  ব্লকড
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="relative mt-4 flex items-center justify-between text-xs opacity-90">
          <span>যোগদান: {formatDate(user.created_at)}</span>
        </div>
      </div>

      {/* Actions */}
      {!isSuperAdmin && (
        <div className="flex flex-wrap gap-2 mb-4">
          {isBlocked ? (
            <button
              onClick={() => unblockMutation.mutate()}
              disabled={unblockMutation.isLoading}
              className="h-10 px-4 rounded-input bg-success/10 text-success text-sm font-bold flex items-center gap-2 disabled:opacity-60"
            >
              <CheckCircle size={15} /> আনব্লক করুন
            </button>
          ) : (
            <button
              onClick={() => blockMutation.mutate()}
              disabled={blockMutation.isLoading}
              className="h-10 px-4 rounded-input bg-warning/10 text-warning text-sm font-bold flex items-center gap-2 disabled:opacity-60"
            >
              <Ban size={15} /> ব্লক করুন
            </button>
          )}
          <button
            onClick={() => {
              if (confirm("এই user স্থায়ীভাবে ডিলিট করবেন?")) deleteMutation.mutate();
            }}
            disabled={deleteMutation.isLoading}
            className="h-10 px-4 rounded-input bg-danger/10 text-danger text-sm font-bold flex items-center gap-2 disabled:opacity-60"
          >
            <Trash2 size={15} /> ডিলিট করুন
          </button>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
            <Award size={16} className="text-primary" />
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {stats.total_attempts}
          </div>
          <div className="text-[11px] text-textsecondary">মোট Attempt</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center mb-2">
            <TrendingUp size={16} className="text-success" />
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {stats.total_score}
          </div>
          <div className="text-[11px] text-textsecondary">মোট স্কোর</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="w-9 h-9 rounded-lg bg-warning/10 flex items-center justify-center mb-2">
            <Trophy size={16} className="text-warning" />
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {stats.global_rank ? `#${stats.global_rank}` : "—"}
          </div>
          <div className="text-[11px] text-textsecondary">গ্লোবাল র‍্যাঙ্ক</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center mb-2">
            <CheckCircle2 size={16} className="text-accent" />
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {stats.accuracy}%
          </div>
          <div className="text-[11px] text-textsecondary">Accuracy</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card text-center">
          <CheckCircle2 size={20} className="mx-auto text-success mb-1" />
          <div className="text-xl font-bold text-success">{stats.total_correct}</div>
          <div className="text-[11px] text-textsecondary">সঠিক উত্তর</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card text-center">
          <XCircle size={20} className="mx-auto text-danger mb-1" />
          <div className="text-xl font-bold text-danger">{stats.total_wrong}</div>
          <div className="text-[11px] text-textsecondary">ভুল উত্তর</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card text-center">
          <Clock size={20} className="mx-auto text-primary mb-1" />
          <div className="text-xl font-bold text-primary">
            {formatDuration(stats.total_time_seconds)}
          </div>
          <div className="text-[11px] text-textsecondary">মোট সময়</div>
        </div>
      </div>

      {/* Attempt History */}
      <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Award size={18} className="text-primary" /> পরীক্ষার ইতিহাস ({attempts?.length || 0})
        </h3>
        {!attempts || attempts.length === 0 ? (
          <div className="text-center py-8 text-textsecondary text-sm">
            <div className="text-4xl mb-2">📊</div>
            এই user এখনো কোনো পরীক্ষা দেননি
          </div>
        ) : (
          <div className="space-y-2">
            {attempts.map((a) => (
              <Link
                key={a.id}
                href={`/admin/exams/${a.exam_id}/edit`}
                className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/5 transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">
                      {a.exams?.title || "পরীক্ষা"}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-textsecondary">
                      <span>Attempt #{a.attempt_number}</span>
                      <span>·</span>
                      <span>{formatDate(a.submitted_at || a.started_at)}</span>
                      <span>·</span>
                      <span>{formatDuration(a.time_taken || 0)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[11px]">
                      <span className="text-success">✓ {a.correct_count || 0}</span>
                      <span className="text-danger">✗ {a.wrong_count || 0}</span>
                      <span className="text-warning">— {a.unanswered_count || 0}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-primary text-lg">{a.score}</div>
                    <div className="text-[10px] text-textsecondary">
                      / {a.exams?.total_marks || "?"}
                    </div>
                    <span className={`mt-1 inline-block text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      a.status === "submitted"
                        ? "bg-success/10 text-success"
                        : a.status === "in_progress"
                        ? "bg-warning/10 text-warning"
                        : "bg-slate-100 dark:bg-slate-700 text-textsecondary"
                    }`}>
                      {a.status === "submitted" ? "জমা" : a.status === "in_progress" ? "চলমান" : "সময় শেষ"}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default function UserDetailPage() {
  return (
    <Suspense fallback={
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    }>
      <UserDetailContent />
    </Suspense>
  );
}
