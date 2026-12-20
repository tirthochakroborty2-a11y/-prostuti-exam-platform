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

const EDUCATION_LEVELS = ["HSC", "SSC", "Class 9", "Class 8", "Admission", "Job"];
const GROUPS = ["Science", "Humanities", "Business Studies"];
const PAPERS = ["1st Paper", "2nd Paper", "Full Subject"];
const TYPES = [
  { value: "mcq", label: "MCQ" },
  { value: "cq", label: "CQ" },
  { value: "short", label: "Short" },
  { value: "written", label: "Written" },
  { value: "true_false", label: "True/False" },
  { value: "fill_blanks", label: "Fill Blanks" },
];
const DIFFICULTIES = [
  { value: "easy", label: "সহজ" },
  { value: "medium", label: "মাঝারি" },
  { value: "hard", label: "কঠিন" },
];

function EditContent() {
  const { id } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/admin/question-bank?limit=1000`);
        const found = res.data.data.questions.find((q) => q.id === id);
        if (!found) throw new Error("Not found");
        setForm({
          ...found,
          options: found.options_json || ["", "", "", ""],
        });
      } catch (e) {
        toast.error("প্রশ্ন পাওয়া যায়নি");
        router.push("/admin/question-bank");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateOption(i, val) {
    setForm((prev) => {
      const opts = [...prev.options];
      opts[i] = val;
      return { ...prev, options: opts };
    });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/question-bank/${id}`, {
        education_level: form.education_level,
        group_name: form.group_name || null,
        subject_id: form.subject_id || null,
        paper: form.paper || null,
        chapter_id: form.chapter_id || null,
        question_type: form.question_type,
        question_text: form.question_text,
        question_image: form.question_image || null,
        options_json: form.question_type === "mcq" ? form.options : null,
        correct_answer: form.question_type === "mcq" ? Number(form.correct_answer) : null,
        explanation: form.explanation || null,
        marks: Number(form.marks),
        negative_marks: Number(form.negative_marks),
        difficulty: form.difficulty,
      });
      toast.success("আপডেট সফল");
      router.push("/admin/question-bank");
    } catch (err) {
      toast.error(getErrorMessage(err));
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
    <AdminLayout title="প্রশ্ন এডিট" subtitle="আপডেট করুন">
      <Link href="/admin/question-bank" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> Question Bank
      </Link>

      <form onSubmit={onSubmit} className="space-y-4 max-w-3xl pb-20">
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Category</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Education *</label>
              <select value={form.education_level} onChange={(e) => update("education_level", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Group</label>
              <select value={form.group_name || ""} onChange={(e) => update("group_name", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">(None)</option>
                {GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Paper</label>
              <select value={form.paper || ""} onChange={(e) => update("paper", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">(None)</option>
                {PAPERS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Type</label>
              <select value={form.question_type} onChange={(e) => update("question_type", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">প্রশ্ন</h3>
          <textarea required value={form.question_text} onChange={(e) => update("question_text", e.target.value)} rows={3} className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input type="url" value={form.question_image || ""} onChange={(e) => update("question_image", e.target.value)} placeholder="Image URL" className="w-full h-10 px-3 mt-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>

        {form.question_type === "mcq" && (
          <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold mb-4">Options</h3>
            <div className="space-y-2">
              {form.options.map((opt, i) => {
                const isCorrect = form.correct_answer === i;
                return (
                  <div key={i} className="flex items-center gap-2">
                    <button type="button" onClick={() => update("correct_answer", i)} className={`w-9 h-9 rounded-full text-xs font-bold ${isCorrect ? "bg-success text-white" : "bg-slate-100 dark:bg-slate-700 text-textsecondary"}`}>
                      {String.fromCharCode(65 + i)}
                    </button>
                    <input type="text" required value={opt} onChange={(e) => updateOption(i, e.target.value)} className={`flex-1 h-10 px-3 rounded-input border-2 text-sm ${isCorrect ? "border-success bg-success/5" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"}`} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">নম্বর ও মেটাডেটা</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">নম্বর</label>
              <input type="number" step="0.01" value={form.marks} onChange={(e) => update("marks", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">নেগেটিভ</label>
              <input type="number" step="0.01" value={form.negative_marks} onChange={(e) => update("negative_marks", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">কঠিনতা</label>
              <select value={form.difficulty} onChange={(e) => update("difficulty", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-semibold mb-1.5">ব্যাখ্যা</label>
            <textarea value={form.explanation || ""} onChange={(e) => update("explanation", e.target.value)} rows={2} className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
        </div>

        <div className="flex gap-2">
          <Link href="/admin/question-bank" className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2">
            <ArrowLeft size={16} /> ফিরে যান
          </Link>
          <button type="submit" disabled={saving} className="h-11 px-6 rounded-input bg-primary text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60">
            <Save size={16} /> {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}

export default function EditQuestionBankPage() {
  return (
    <Suspense fallback={<AdminLayout title="লোড হচ্ছে..."><div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div></AdminLayout>}>
      <EditContent />
    </Suspense>
  );
}
