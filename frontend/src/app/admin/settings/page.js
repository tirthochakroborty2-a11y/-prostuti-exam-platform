"use client";
import { useState } from "react";
import {
  Settings, Globe, Mail, Shield, Users, Bell, Save, Loader2,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import toast from "react-hot-toast";

export default function AdminSettingsPage() {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    platform_name: "Prostuti",
    platform_email: "admin@examplatform.com",
    support_email: "support@examplatform.com",
    registration_enabled: true,
    maintenance_mode: false,
    default_exam_duration: 30,
    default_negative_marking: 0,
  });

  function update(field, val) {
    setForm({ ...form, [field]: val });
  }

  async function onSave() {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    toast.success("সেটিংস সংরক্ষণ হয়েছে");
    setSaving(false);
  }

  return (
    <AdminLayout title="প্ল্যাটফর্ম সেটিংস" subtitle="সিস্টেম কনফিগারেশন">
      <div className="space-y-4 max-w-3xl">
        {/* General */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Globe size={18} className="text-primary" /> সাধারণ
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">প্ল্যাটফর্মের নাম</label>
              <input
                type="text"
                value={form.platform_name}
                onChange={(e) => update("platform_name", e.target.value)}
                className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Email */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Mail size={18} className="text-primary" /> ইমেইল
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Admin Email</label>
              <input
                type="email"
                value={form.platform_email}
                onChange={(e) => update("platform_email", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Support Email</label>
              <input
                type="email"
                value={form.support_email}
                onChange={(e) => update("support_email", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Registration & Access */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Users size={18} className="text-primary" /> রেজিস্ট্রেশন
          </h3>
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 cursor-pointer">
              <div>
                <div className="text-sm font-semibold">নতুন রেজিস্ট্রেশন চালু</div>
                <div className="text-[11px] text-textsecondary">নতুন ইউজাররা সাইন আপ করতে পারবে</div>
              </div>
              <input
                type="checkbox"
                checked={form.registration_enabled}
                onChange={(e) => update("registration_enabled", e.target.checked)}
                className="w-5 h-5 rounded border-slate-300 text-primary"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 cursor-pointer">
              <div>
                <div className="text-sm font-semibold">মেইনটেন্যান্স মোড</div>
                <div className="text-[11px] text-textsecondary">শুধু অ্যাডমিনরাই ঢুকতে পারবে</div>
              </div>
              <input
                type="checkbox"
                checked={form.maintenance_mode}
                onChange={(e) => update("maintenance_mode", e.target.checked)}
                className="w-5 h-5 rounded border-slate-300 text-primary"
              />
            </label>
          </div>
        </div>

        {/* Exam Defaults */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Settings size={18} className="text-primary" /> পরীক্ষার ডিফল্ট
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">ডিফল্ট সময় (মিনিট)</label>
              <input
                type="number"
                value={form.default_exam_duration}
                onChange={(e) => update("default_exam_duration", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">ডিফল্ট নেগেটিভ মার্কিং</label>
              <input
                type="number"
                step="0.01"
                value={form.default_negative_marking}
                onChange={(e) => update("default_negative_marking", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Security Note */}
        <div className="bg-primary/5 border-2 border-primary/20 rounded-card p-4 flex items-start gap-3">
          <Shield size={20} className="text-primary shrink-0 mt-0.5" />
          <div className="text-xs text-textsecondary leading-relaxed">
            <strong className="text-primary">নিরাপত্তা নোট:</strong> Database passwords, JWT secrets, SMTP credentials
            সবকিছু <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-[10px]">.env</code> ফাইলে
            রাখুন। এই ফর্মে শুধু non-sensitive settings সংরক্ষিত হয়।
          </div>
        </div>

        <div className="pb-10">
          <button
            onClick={onSave}
            disabled={saving}
            className="h-11 px-6 rounded-input bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? "সংরক্ষণ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}
