"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Save, Plus, Trash2, Loader2 } from "lucide-react";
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
  { value: "short", label: "Short Question" },
  { value: "written", label: "Written Question" },
  { value: "true_false", label: "True/False" },
  { value: "fill_blanks", label: "Fill in the Blanks" },
];
const DIFFICULTIES = [
  { value: "easy", label: "সহজ" },
  { value: "medium", label: "মাঝারি" },
  { value: "hard", label: "কঠিন" },
];

export default function CreateQuestionBankPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    education_level: "",
    group_name: "",
    subject_id: "",
    paper: "",
    chapter_id: "",
    question_type: "mcq",
    question_text: "",
    question_image: "",
    options: ["", "", "", ""],
    correct_answer: 0,
    explanation: "",
    cq_passage: "",
    cq_questions: [
      { question: "", marks: 1, answer: "" },
      { question: "", marks: 2, answer: "" },
      { question: "", marks: 3, answer: "" },
      { question: "", marks: 4, answer: "" },
    ],
    written_answer: "",
    marks: 1,
    negative_marks: 0,
    difficulty: "medium",
  });

  const { data: subjects } = useQuery({
    queryKey: ["qb-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const { data: chapters } = useQuery({
    queryKey: ["qb-chapters", form.subject_id],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (form.subject_id) p.append("subject_id", form.subject_id);
      return (await api.get(`/admin/chapters?${p}`)).data.data;
    },
    enabled: !!form.subject_id,
  });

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

  function updateCq(i, field, val) {
    setForm((prev) => {
      const cq = [...prev.cq_questions];
      cq[i] = { ...cq[i], [field]: val };
      return { ...prev, cq_questions: cq };
    });
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.education_level) { toast.error("Education Level দিন"); return; }
    if (!form.question_text.trim()) { toast.error("Question text দিন"); return; }
    if (form.question_type === "mcq" && form.options.some((o) => !o.trim())) {
      toast.error("সব option পূরণ করুন"); return;
    }
    setLoading(true);
    try {
      const payload = {
        education_level: form.education_level,
        group_name: form.group_name || null,
        subject_id: form.subject_id || null,
        paper: form.paper || null,
        chapter_id: form.chapter_id || null,
        question_type: form.question_type,
        question_text: form.question_text.trim(),
        question_image: form.question_image || null,
        options_json: form.question_type === "mcq" ? form.options : null,
        correct_answer: form.question_type === "mcq" ? Number(form.correct_answer) : null,
        explanation: form.explanation || null,
        cq_passage: form.question_type === "cq" ? form.cq_passage : null,
        cq_questions: form.question_type === "cq" ? form.cq_questions : null,
        written_answer: ["short","written"].includes(form.question_type) ? form.written_answer : null,
        marks: Number(form.marks),
        negative_marks: Number(form.negative_marks),
        difficulty: form.difficulty,
        status: "pending",
      };
      await api.post("/admin/question-bank", payload);
      toast.success("প্রশ্ন তৈরি সফল!");
      router.push("/admin/question-bank");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminLayout title="নতুন প্রশ্ন" subtitle="Question Bank-এ যোগ করুন">
      <Link href="/admin/question-bank" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> Question Bank
      </Link>

      <form onSubmit={onSubmit} className="space-y-4 max-w-3xl pb-20">
        {/* Category */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Category</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Education Level *</label>
              <select required value={form.education_level} onChange={(e) => update("education_level", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">নির্বাচন করুন</option>
                {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Group</label>
              <select value={form.group_name} onChange={(e) => update("group_name", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">(None)</option>
                {GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Subject</label>
              <select value={form.subject_id} onChange={(e) => { update("subject_id", e.target.value); update("chapter_id", ""); }} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">(None)</option>
                {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Paper</label>
              <select value={form.paper} onChange={(e) => update("paper", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">(None)</option>
                {PAPERS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">Chapter</label>
              <select value={form.chapter_id} onChange={(e) => update("chapter_id", e.target.value)} disabled={!form.subject_id} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50">
                <option value="">(None)</option>
                {chapters?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Question Type */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Question Type</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <button key={t.value} type="button" onClick={() => update("question_type", t.value)} className={`p-2.5 rounded-xl text-xs font-bold border-2 transition ${form.question_type === t.value ? "border-primary bg-primary/5 text-primary" : "border-slate-200 dark:border-slate-700 text-textsecondary"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">প্রশ্ন</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Question Text *</label>
              <textarea required value={form.question_text} onChange={(e) => update("question_text", e.target.value)} rows={3} placeholder="প্রশ্ন লিখুন..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Question Image URL (Optional)</label>
              <input type="url" value={form.question_image} onChange={(e) => update("question_image", e.target.value)} placeholder="https://..." className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          </div>
        </div>

        {/* MCQ Options */}
        {form.question_type === "mcq" && (
          <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold mb-4">Options (৪টি)</h3>
            <div className="space-y-2">
              {form.options.map((opt, i) => {
                const isCorrect = form.correct_answer === i;
                return (
                  <div key={i} className="flex items-center gap-2">
                    <button type="button" onClick={() => update("correct_answer", i)} className={`w-9 h-9 rounded-full text-xs font-bold shrink-0 ${isCorrect ? "bg-success text-white" : "bg-slate-100 dark:bg-slate-700 text-textsecondary"}`} title={isCorrect ? "সঠিক" : "সঠিক নির্বাচন করুন"}>
                      {String.fromCharCode(65 + i)}
                    </button>
                    <input type="text" required value={opt} onChange={(e) => updateOption(i, e.target.value)} placeholder={`Option ${String.fromCharCode(65 + i)}`} className={`flex-1 h-10 px-3 rounded-input border-2 text-sm ${isCorrect ? "border-success bg-success/5" : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"}`} />
                  </div>
                );
              })}
              <div className="text-xs text-textsecondary text-center pt-1">সঠিক উত্তর চিহ্নিত করতে বাম দিকের অক্ষরে ক্লিক করুন</div>
            </div>
          </div>
        )}

        {/* CQ */}
        {form.question_type === "cq" && (
          <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold mb-4">CQ Structure</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Passage *</label>
                <textarea value={form.cq_passage} onChange={(e) => update("cq_passage", e.target.value)} rows={3} placeholder="Passage লিখুন..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
              {form.cq_questions.map((cq, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-xs font-bold mb-2">{["ক", "খ", "গ", "ঘ"][i]} নম্বর প্রশ্ন</div>
                  <textarea value={cq.question} onChange={(e) => updateCq(i, "question", e.target.value)} rows={2} placeholder="প্রশ্ন..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm mb-2" />
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" value={cq.marks} onChange={(e) => updateCq(i, "marks", Number(e.target.value) || 0)} placeholder="Marks" className="h-9 px-2 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                    <input type="text" value={cq.answer} onChange={(e) => updateCq(i, "answer", e.target.value)} placeholder="Answer" className="col-span-2 h-9 px-2 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Short/Written */}
        {["short", "written"].includes(form.question_type) && (
          <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
            <h3 className="font-bold mb-4">Answer</h3>
            <textarea value={form.written_answer} onChange={(e) => update("written_answer", e.target.value)} rows={4} placeholder="উত্তর লিখুন..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
        )}

        {/* Marks & Meta */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">নম্বর ও মেটাডেটা</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">সঠিক নম্বর</label>
              <input type="number" step="0.01" min="0" value={form.marks} onChange={(e) => update("marks", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">নেগেটিভ</label>
              <input type="number" step="0.01" min="0" value={form.negative_marks} onChange={(e) => update("negative_marks", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">কঠিনতা</label>
              <select value={form.difficulty} onChange={(e) => update("difficulty", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-semibold mb-1.5">ব্যাখ্যা (Optional)</label>
            <textarea value={form.explanation} onChange={(e) => update("explanation", e.target.value)} rows={2} placeholder="সঠিক উত্তরের ব্যাখ্যা..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
        </div>

        <div className="flex gap-2">
          <Link href="/admin/question-bank" className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2">
            <ArrowLeft size={16} /> বাতিল
          </Link>
          <button type="submit" disabled={loading} className="h-11 px-6 rounded-input bg-primary text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60">
            <Save size={16} /> {loading ? "তৈরি হচ্ছে..." : "প্রশ্ন তৈরি করুন"}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
