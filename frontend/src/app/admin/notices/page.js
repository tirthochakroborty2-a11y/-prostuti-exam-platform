"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Edit2, Trash2, Loader2, Eye, EyeOff, Bell, X, Save, Send,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage, formatDate } from "@/lib/utils";

export default function AdminNoticesPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", content: "", category: "general", status: "draft" });
  const [saving, setSaving] = useState(false);

  const { data: notices, isLoading } = useQuery({
    queryKey: ["admin-notices"],
    queryFn: async () => (await api.get("/admin/notices")).data.data,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/notices/${id}`),
    onSuccess: () => { toast.success("Notice ডিলিট সফল"); qc.invalidateQueries(["admin-notices"]); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, status }) => api.put(`/admin/notices/${id}`, { status }),
    onSuccess: () => { toast.success("Status আপডেট"); qc.invalidateQueries(["admin-notices"]); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function openCreate() {
    setEditing(null);
    setForm({ title: "", content: "", category: "general", status: "draft" });
    setShowModal(true);
  }

  function openEdit(notice) {
    setEditing(notice);
    setForm({
      title: notice.title,
      content: notice.content,
      category: notice.category || "general",
      status: notice.status,
    });
    setShowModal(true);
  }

  async function onSave(e) {
    e.preventDefault();
    if (!form.title || !form.content) { toast.error("সব ঘর পূরণ করুন"); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/notices/${editing.id}`, form);
        toast.success("Notice আপডেট সফল");
      } else {
        await api.post("/admin/notices", form);
        toast.success("Notice তৈরি সফল");
      }
      qc.invalidateQueries(["admin-notices"]);
      setShowModal(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const statusColors = {
    draft: "bg-warning/10 text-warning",
    published: "bg-success/10 text-success",
    archived: "bg-slate-100 dark:bg-slate-700 text-textsecondary",
  };

  return (
    <AdminLayout title="নোটিশ ম্যানেজমেন্ট" subtitle={`মোট ${notices?.length || 0}টি`}>
      <div className="flex justify-end mb-4">
        <button
          onClick={openCreate}
          className="h-11 px-4 rounded-input bg-primary text-white text-sm font-medium flex items-center gap-2"
        >
          <Plus size={16} /> নতুন নোটিশ
        </button>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : notices?.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-4xl mb-3">📢</div>
            <p className="text-textsecondary mb-3">কোনো নোটিশ নেই</p>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium"
            >
              <Plus size={14} /> প্রথম নোটিশ তৈরি করুন
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {notices.map((n) => (
              <div key={n.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Bell size={18} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold text-textprimary dark:text-darktext">{n.title}</h3>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusColors[n.status]}`}>
                        {n.status === "draft" ? "ড্রাফট" : n.status === "published" ? "প্রকাশিত" : "আর্কাইভ"}
                      </span>
                    </div>
                    <p className="text-xs text-textsecondary line-clamp-2 mb-1">{n.content}</p>
                    <div className="text-[11px] text-textsecondary">
                      {formatDate(n.created_at)} · {n.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {n.status !== "published" && (
                      <button
                        onClick={() => publishMutation.mutate({ id: n.id, status: "published" })}
                        disabled={publishMutation.isLoading}
                        className="p-2 rounded-lg hover:bg-success/10 text-success"
                        title="প্রকাশ করুন"
                      >
                        <Eye size={16} />
                      </button>
                    )}
                    {n.status === "published" && (
                      <button
                        onClick={() => publishMutation.mutate({ id: n.id, status: "draft" })}
                        disabled={publishMutation.isLoading}
                        className="p-2 rounded-lg hover:bg-warning/10 text-warning"
                        title="ড্রাফটে ফেরত"
                      >
                        <EyeOff size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => openEdit(n)}
                      className="p-2 rounded-lg hover:bg-primary/10 text-primary"
                      title="এডিট"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => { if (confirm("নোটিশ ডিলিট করবেন?")) deleteMutation.mutate(n.id); }}
                      disabled={deleteMutation.isLoading}
                      className="p-2 rounded-lg hover:bg-danger/10 text-danger"
                      title="ডিলিট"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-darksurface rounded-[24px] p-6 max-w-2xl w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editing ? "নোটিশ এডিট" : "নতুন নোটিশ"}</h3>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={onSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">শিরোনাম *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">বিষয়বস্তু *</label>
                <textarea
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  rows={5}
                  className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">ক্যাটাগরি</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="general">সাধারণ</option>
                    <option value="exam">পরীক্ষা</option>
                    <option value="result">ফলাফল</option>
                    <option value="system">সিস্টেম</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">স্ট্যাটাস</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="draft">ড্রাফট</option>
                    <option value="published">প্রকাশিত</option>
                    <option value="archived">আর্কাইভ</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-medium"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {saving ? "সেভ হচ্ছে..." : editing ? "আপডেট করুন" : "তৈরি করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
