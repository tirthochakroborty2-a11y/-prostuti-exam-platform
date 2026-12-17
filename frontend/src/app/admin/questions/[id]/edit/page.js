"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const DIFFICULTIES = [
  { value: "easy", label: "সহজ" },
  { value: "medium", label: "মাঝারি" },
  { value: "hard", label: "কঠিন" },
];
const SOURCE_TYPES = [
  { value: "board", label: "বোর্ড প্রশ্ন" },
  { value: "practice", label: "প্র্যাকটিস" },
  { value: "chapter", label: "চ্যাপ্টার" },
  { value: "model", label: "মডেল" },
  { value: "live", label: "লাইভ" },
];

function EditQuestionContent() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/admin/questions?search=&limit=100`);
        const found = res.data.data.questions.find((q) => q.id === id);
        if (!found) throw new Error("Not found");
        setForm({
          ...found,
          options: found.options_json || ["", "", "", ""],
        });
      } catch (e) {
        toast.error("প্রশ্ন পাওয়া যায়নি");
        router.push("/admin/questions");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  function updateOption(idx, val) {
    const newOpts = [...form.options];
    newOpts[idx] = val;
    setForm({ ...form, options: newOpts });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/questions/${id}`, {
        question_text: form.question_text,
        image_url: form.image_url || null,
        options_json: form.options,
        correct_answer: form.correct_answer,
        marks: Number(form.marks),
        negative_marks: Number(form.negative_marks),
        explanation: form.explanation || null,
        difficulty: form.difficulty,
        source_type: form.source_type,
        chapter_id: form.chapter_id || null,
        part_id: form.part_id || null,
      });
      toast.success("প্রশ্ন আপডেট সফল");
      router.push("/admin/questions");
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return (
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="প্রশ্ন এডিট" subtitle="তথ্য আপডেট করুন">
      <form onSubmit={onSubmit} className="space-y-4 max-w-3xl">
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">প্রশ্ন</h3>
          <textarea
            required
            value={form.question_text}
            onChange={(e) => update("question_text", e.target.value)}
            rows={3}
            className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <input
            type="url"
            value={form.image_url || ""}
            onChange={(e) => update("image_url", e.target.value)}
            placeholder="ছবি URL (ঐচ্ছিক)"
            className="w-full h-10 px-3 mt-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Options</h3>
          <div className="space-y-3">
            {form.options.map((opt, i) => {
              const isCorrect = form.correct_answer === i;
              return (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => update("correct_answer", i)}
                    className={`w-9 h-9 rounded-full text-xs font-bold shrink-0 ${
                      isCorrect ? "bg-success text-white" : "bg-slate-100 dark:bg-slate-700 text-textsecondary"
                    }`}
                  >
                    {String.fromCharCode(65 + i)}
                  </button>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    className={`flex-1 h-10 px-3 rounded-input border-2 text-sm ${
                      isCorrect
                        ? "border-success bg-success/5"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">নম্বর ও মেটাডেটা</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">নম্বর</label>
              <input
                type="number"
                step="0.01"
                value={form.marks}
                onChange={(e) => update("marks", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">নেগেটিভ</label>
              <input
                type="number"
                step="0.01"
                value={form.negative_marks}
                onChange={(e) => update("negative_marks", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">কঠিনতা</label>
              <select
                value={form.difficulty}
                onChange={(e) => update("difficulty", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Source</label>
              <select
                value={form.source_type}
                onChange={(e) => update("source_type", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {SOURCE_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-xs font-semibold mb-1.5">ব্যাখ্যা</label>
            <textarea
              value={form.explanation || ""}
              onChange={(e) => update("explanation", e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2 pb-10">
          <Link
            href="/admin/questions"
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

export default function EditQuestionPage() {
  return (
    <Suspense fallback={
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    }>
      <EditQuestionContent />
    </Suspense>
  );
}
