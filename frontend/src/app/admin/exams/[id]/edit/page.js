"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Save, Loader2, Radio, CheckCircle2, Send,
  Eye, FileText, Clock, Users, Trophy, AlertCircle,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

function EditExamContent() {
  const { id } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [form, setForm] = useState(null);

  const { data: exam, isLoading, error } = useQuery({
    queryKey: ["admin-exam-edit", id],
    queryFn: async () => (await api.get(`/exams/${id}`)).data.data,
  });

  useEffect(() => {
    if (exam) {
      setForm({
        title: exam.title,
        description: exam.description || "",
        duration: exam.duration,
        max_attempts: exam.max_attempts,
        exam_type: exam.exam_type,
        start_at: exam.start_at || "",
        end_at: exam.end_at || "",
        result_policy: exam.result_policy,
        status: exam.status,
        result_published_at: exam.result_published_at,
      });
    }
  }, [exam]);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function onSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/exams/${id}`, {
        title: form.title,
        description: form.description || null,
        duration: Number(form.duration),
        max_attempts: Number(form.max_attempts),
        exam_type: form.exam_type,
        start_at: form.start_at ? new Date(form.start_at).toISOString() : null,
        end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
        result_policy: form.result_policy,
        status: form.status,
      });
      toast.success("আপডেট সফল");
      qc.invalidateQueries(["admin-exam-edit", id]);
      qc.invalidateQueries(["admin-exams"]);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function publishResults() {
    if (!confirm("এই পরীক্ষার সব attempt-এর ফলাফল publish করবেন? এরপর ইউজাররা সঠিক উত্তর ও ব্যাখ্যা দেখতে পারবে।")) return;
    setPublishing(true);
    try {
      await api.post(`/admin/exams/${id}/publish-result`);
      toast.success("ফলাফল প্রকাশ সফল!");
      qc.invalidateQueries(["admin-exam-edit", id]);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setPublishing(false);
    }
  }

  async function toggleStatus() {
    const newStatus = form.status === "published" ? "draft" : "published";
    setSaving(true);
    try {
      await api.put(`/admin/exams/${id}`, { status: newStatus });
      update("status", newStatus);
      toast.success(newStatus === "published" ? "প্রকাশিত হয়েছে" : "ড্রাফটে ফেরত");
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !form) {
    return (
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    );
  }

  if (error || !exam) {
    return (
      <AdminLayout title="Error">
        <div className="bg-danger/10 text-danger p-4 rounded-xl">পরীক্ষা পাওয়া যায়নি</div>
      </AdminLayout>
    );
  }

  const isLive = form.exam_type === "live";
  const isPublished = form.status === "published";

  return (
    <AdminLayout title="পরীক্ষা এডিট" subtitle={exam.title}>
      {/* Quick Info */}
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <FileText size={16} className="mx-auto text-primary mb-1" />
            <div className="text-lg font-bold">{exam.total_questions}</div>
            <div className="text-[10px] text-textsecondary">প্রশ্ন</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <Clock size={16} className="mx-auto text-primary mb-1" />
            <div className="text-lg font-bold">{exam.duration}</div>
            <div className="text-[10px] text-textsecondary">মিনিট</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <Users size={16} className="mx-auto text-primary mb-1" />
            <div className="text-lg font-bold">{exam.participant_count || 0}</div>
            <div className="text-[10px] text-textsecondary">অংশগ্রহণকারী</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <Trophy size={16} className="mx-auto text-primary mb-1" />
            <div className="text-lg font-bold">{exam.total_marks}</div>
            <div className="text-[10px] text-textsecondary">মোট নম্বর</div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={toggleStatus}
          disabled={saving}
          className={`h-10 px-4 rounded-input text-sm font-medium flex items-center gap-2 ${
            isPublished
              ? "bg-warning/10 text-warning"
              : "bg-success/10 text-success"
          }`}
        >
          <Eye size={15} /> {isPublished ? "ড্রাফটে ফেরত" : "প্রকাশ করুন"}
        </button>
        {exam.result_policy === "manual" && (
          <button
            onClick={publishResults}
            disabled={publishing}
            className="h-10 px-4 rounded-input bg-accent text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60"
          >
            {publishing ? <Loader2 size={14} className="animate-spin" /> : <Send size={15} />}
            {form.result_published_at ? "ফলাফল আবার publish" : "ফলাফল publish করুন"}
          </button>
        )}
      </div>

      {/* Result Publish Status */}
      {form.result_published_at && (
        <div className="bg-success/10 border border-success/30 rounded-card p-3 mb-4 flex items-center gap-2 text-sm text-success">
          <CheckCircle2 size={16} />
          ফলাফল প্রকাশিত হয়েছে {new Date(form.result_published_at).toLocaleString("bn-BD")}
        </div>
      )}

      <form onSubmit={onSave} className="space-y-4 max-w-3xl">
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">মূল তথ্য</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">শিরোনাম *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">বর্ণনা</label>
              <textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 text-xs text-textsecondary">
              <div className="font-bold mb-1.5">ফিল্টার (পরিবর্তনযোগ্য নয়)</div>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">{exam.classes?.name}</span>
                {exam.groups?.name && <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary font-medium">{exam.groups.name}</span>}
                <span className="px-2 py-0.5 rounded bg-accent/10 text-accent font-medium">{exam.subjects?.name}</span>
                {exam.subject_parts?.name && <span className="px-2 py-0.5 rounded bg-warning/10 text-warning font-medium">{exam.subject_parts.name}</span>}
                {exam.chapters?.name && <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-medium">{exam.chapters.name}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">সেটিংস</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">সময় (মিনিট)</label>
              <input
                type="number"
                value={form.duration}
                onChange={(e) => update("duration", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">সর্বোচ্চ Attempt</label>
              <input
                type="number"
                value={form.max_attempts}
                onChange={(e) => update("max_attempts", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">ধরন</label>
              <select
                value={form.exam_type}
                onChange={(e) => update("exam_type", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="normal">সাধারণ</option>
                <option value="live">লাইভ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">রেজাল্ট পলিসি</label>
              <select
                value={form.result_policy}
                onChange={(e) => update("result_policy", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="immediate">তাৎক্ষণিক</option>
                <option value="after_end">শেষের পর</option>
                <option value="manual">ম্যানুয়াল</option>
              </select>
            </div>
          </div>

          {isLive && (
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">শুরুর সময়</label>
                <input
                  type="datetime-local"
                  value={form.start_at ? form.start_at.slice(0, 16) : ""}
                  onChange={(e) => update("start_at", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">শেষের সময়</label>
                <input
                  type="datetime-local"
                  value={form.end_at ? form.end_at.slice(0, 16) : ""}
                  onChange={(e) => update("end_at", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 pb-10">
          <Link
            href="/admin/exams"
            className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2"
          >
            <ArrowLeft size={16} /> ফিরে যান
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="h-11 px-6 rounded-input bg-primary text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            <Save size={16} /> {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}

export default function EditExamPage() {
  return (
    <Suspense fallback={
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    }>
      <EditExamContent />
    </Suspense>
  );
}
