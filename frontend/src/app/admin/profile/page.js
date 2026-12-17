"use client";
import { useState } from "react";
import { Save, Loader2, Shield } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

export default function AdminProfilePage() {
  const { user, refresh } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    avatar: user?.avatar || "",
  });

  async function onSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/user/profile", form);
      toast.success("প্রোফাইল আপডেট সফল");
      refresh?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout title="অ্যাডমিন প্রোফাইল" subtitle="আপনার তথ্য">
      <div className="max-w-2xl">
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary text-white text-2xl font-bold flex items-center justify-center overflow-hidden">
              {form.avatar ? <img src={form.avatar} alt="" className="w-full h-full object-cover" /> : (user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-bold text-lg">{user?.name}</div>
              <div className="text-xs text-textsecondary">{user?.email}</div>
              <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-bold">
                <Shield size={10} /> {user?.role === "super_admin" ? "সুপার অ্যাডমিন" : "অ্যাডমিন"}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={onSave} className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700 space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">নাম</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">মোবাইল</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">প্রোফাইল ছবি URL</label>
            <input
              type="url"
              value={form.avatar}
              onChange={(e) => setForm({ ...form, avatar: e.target.value })}
              className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-11 px-6 rounded-input bg-primary text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
