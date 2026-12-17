"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Loader2, Mail, Phone, Building2, BookOpen, Award,
  TrendingUp, Edit2, Save, X, Clock, CheckCircle2,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { getErrorMessage, formatDate } from "@/lib/utils";

export default function ProfilePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, loading, refresh } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "", phone: "", institution: "", class: "", avatar: "",
  });

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (user) {
      setForm({
        name: user.name || "",
        phone: user.phone || "",
        institution: user.institution || "",
        class: user.class || "",
        avatar: user.avatar || "",
      });
    }
  }, [loading, user, router]);

  const { data: stats } = useQuery({
    queryKey: ["user-stats"],
    queryFn: async () => (await api.get("/user/statistics")).data.data,
    enabled: !!user,
  });

  const { data: attempts } = useQuery({
    queryKey: ["user-attempts"],
    queryFn: async () => (await api.get("/user/attempts")).data.data,
    enabled: !!user,
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => api.put("/user/profile", payload),
    onSuccess: () => {
      toast.success("Profile আপডেট সফল");
      setEditing(false);
      refresh?.();
      qc.invalidateQueries(["user-stats"]);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function onSave(e) {
    e.preventDefault();
    updateMutation.mutate({
      name: form.name,
      phone: form.phone,
      institution: form.institution,
      class: form.class,
      avatar: form.avatar,
    });
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const initials = user.name?.charAt(0).toUpperCase() || "U";
  const correct = stats?.total_correct || 0;
  const wrong = stats?.total_wrong || 0;
  const total = correct + wrong;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <UserLayout title="প্রোফাইল">
      <div className="relative bg-gradient-to-br from-primary via-secondary to-accent rounded-card-lg p-6 text-white shadow-xl mb-4 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -left-16 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur border-4 border-white/40 flex items-center justify-center text-3xl font-bold overflow-hidden">
            {form.avatar ? (
              <img src={form.avatar} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-lg font-bold truncate">{user.name}</div>
            <div className="text-xs opacity-90 flex items-center gap-1 mt-0.5">
              <Mail size={12} /> {user.email}
            </div>
            {user.is_verified && (
              <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                <CheckCircle2 size={10} /> ভেরিফাইড
              </div>
            )}
          </div>
        </div>
        <div className="relative mt-4 flex items-center justify-between text-xs opacity-90">
          <span>যোগদান: {formatDate(user.created_at)}</span>
          <button
            onClick={() => setEditing(!editing)}
            className="px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur text-white text-xs font-bold flex items-center gap-1"
          >
            {editing ? <X size={12} /> : <Edit2 size={12} />}
            {editing ? "বাতিল" : "এডিট"}
          </button>
        </div>
      </div>

      {editing ? (
        <form onSubmit={onSave} className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card mb-4">
          <h3 className="font-bold mb-4">তথ্য আপডেট করুন</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1">পূর্ণ নাম</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">মোবাইল</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="01XXXXXXXXX"
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">প্রতিষ্ঠান</label>
              <input type="text" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">শ্রেণি</label>
              <input type="text" value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })}
                placeholder="যেমন: দ্বাদশ / HSC 2025"
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">প্রোফাইল ছবি URL</label>
              <input type="url" value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <button type="submit" disabled={updateMutation.isLoading}
              className="w-full h-11 rounded-btn bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {updateMutation.isLoading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              সেভ করুন
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
            <Phone size={16} className="text-primary mb-1" />
            <div className="text-[11px] text-textsecondary">মোবাইল</div>
            <div className="text-sm font-bold truncate">{user.phone || "—"}</div>
          </div>
          <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
            <Building2 size={16} className="text-primary mb-1" />
            <div className="text-[11px] text-textsecondary">প্রতিষ্ঠান</div>
            <div className="text-sm font-bold truncate">{user.institution || "—"}</div>
          </div>
          <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
            <BookOpen size={16} className="text-primary mb-1" />
            <div className="text-[11px] text-textsecondary">শ্রেণি</div>
            <div className="text-sm font-bold">{user.class || "—"}</div>
          </div>
          <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
            <Award size={16} className="text-primary mb-1" />
            <div className="text-[11px] text-textsecondary">Accuracy</div>
            <div className="text-sm font-bold">{accuracy}%</div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card mb-4">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <TrendingUp size={18} className="text-primary" /> পরিসংখ্যান
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="text-center p-3 rounded-xl bg-primary/5">
            <div className="text-2xl font-bold text-primary">{stats?.total_exams || 0}</div>
            <div className="text-[11px] text-textsecondary">পরীক্ষা সম্পন্ন</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-success/5">
            <div className="text-2xl font-bold text-success">{correct}</div>
            <div className="text-[11px] text-textsecondary">সঠিক উত্তর</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-danger/5">
            <div className="text-2xl font-bold text-danger">{wrong}</div>
            <div className="text-[11px] text-textsecondary">ভুল উত্তর</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-warning/5">
            <div className="text-2xl font-bold text-warning">{stats?.average_score || 0}</div>
            <div className="text-[11px] text-textsecondary">গড় স্কোর</div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card mb-4">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Clock size={18} className="text-primary" /> পরীক্ষার ইতিহাস
        </h3>
        {!attempts || attempts.length === 0 ? (
          <div className="text-center py-8 text-textsecondary text-sm">
            <div className="text-4xl mb-2">📊</div>
            এখনো কোনো পরীক্ষা দেননি
          </div>
        ) : (
          <div className="space-y-2">
            {attempts.slice(0, 10).map((a) => (
              <Link
                key={a.id}
                href={`/result/${a.id}`}
                className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/5 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{a.exams?.title || "পরীক্ষা"}</div>
                    <div className="text-[11px] text-textsecondary mt-0.5">
                      Attempt #{a.attempt_number} · {formatDate(a.submitted_at || a.created_at)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-primary">{a.score}</div>
                    <div className="text-[10px] text-textsecondary">নম্বর</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}
