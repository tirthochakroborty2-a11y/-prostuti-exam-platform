"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Save, Plus } from "lucide-react";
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

export default function CreateQuestionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    class_id: "",
    group_id: "",
    subject_id: "",
    part_id: "",
    chapter_id: "",
    question_text: "",
    image_url: "",
    options: ["", "", "", ""],
    correct_answer: 0,
    marks: 1,
    negative_marks: 0,
    explanation: "",
    difficulty: "medium",
    source_type: "practice",
    board_id: "",
    year_id: "",
  });

  const { data: classes } = useQuery({
    queryKey: ["filter-classes"],
    queryFn: async () => (await api.get("/filters/classes")).data.data,
  });

  const { data: groups } = useQuery({
    queryKey: ["filter-groups", form.class_id],
    queryFn: async () => (await api.get(`/filters/groups?class_id=${form.class_id}`)).data.data,
    enabled: !!form.class_id,
  });

  const { data: subjects } = useQuery({
    queryKey: ["filter-subjects", form.class_id, form.group_id],
    queryFn: async () => {
      const p = new URLSearchParams({ class_id: form.class_id });
      if (form.group_id) p.append("group_id", form.group_id);
      return (await api.get(`/filters/subjects?${p}`)).data.data;
    },
    enabled: !!form.class_id,
  });

  const selectedSubject = subjects?.find((s) => s.id === form.subject_id);
  const subjectParts = selectedSubject?.subject_parts || [];

  const { data: chapters } = useQuery({
    queryKey: ["filter-chapters", form.subject_id, form.class_id],
    queryFn: async () => {
      const p = new URLSearchParams({ subject_id: form.subject_id });
      if (form.class_id) p.append("class_id", form.class_id);
      return (await api.get(`/filters/chapters?${p}`)).data.data;
    },
    enabled: !!form.subject_id,
  });

  const { data: boards } = useQuery({
    queryKey: ["filter-boards"],
    queryFn: async () => (await api.get("/filters/boards")).data.data,
  });

  const { data: years } = useQuery({
    queryKey: ["filter-years"],
    queryFn: async () => (await api.get("/filters/years")).data.data,
  });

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
    if (!form.class_id || !form.subject_id) {
      toast.error("Class ও Subject নির্বাচন করুন");
      return;
    }
    if (form.options.some((o) => !o.trim())) {
      toast.error("সব option পূরণ করুন");
      return;
    }

    setLoading(true);
    try {
      await api.post("/admin/questions", {
        class_id: form.class_id,
        group_id: form.group_id || null,
        subject_id: form.subject_id,
        part_id: form.part_id || null,
        chapter_id: form.chapter_id || null,
        question_text: form.question_text,
        image_url: form.image_url || null,
        options_json: form.options,
        correct_answer: form.correct_answer,
        marks: Number(form.marks),
        negative_marks: Number(form.negative_marks),
        explanation: form.explanation || null,
        difficulty: form.difficulty,
        source_type: form.source_type,
        board_id: form.board_id || null,
        year_id: form.year_id || null,
      });
      toast.success("প্রশ্ন তৈরি সফল!");
      router.push("/admin/questions");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminLayout title="নতুন প্রশ্ন তৈরি" subtitle="সব তথ্য পূরণ করুন">
      <form onSubmit={onSubmit} className="space-y-4 max-w-3xl">
        {/* Question Details */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">প্রশ্নের তথ্য</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">ক্লাস *</label>
                <select
                  required
                  value={form.class_id}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      class_id: val,
                      group_id: "",
                      subject_id: "",
                      part_id: "",
                      chapter_id: "",
                    }));
                  }}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">নির্বাচন করুন</option>
                  {classes?.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">গ্রুপ</label>
                <select
                  value={form.group_id}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      group_id: val,
                      subject_id: "",
                      part_id: "",
                    }));
                  }}
                  disabled={!form.class_id}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50"
                >
                  <option value="">সব গ্রুপ</option>
                  {groups?.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">বিষয় *</label>
                <select
                  required
                  value={form.subject_id}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      subject_id: val,
                      part_id: "",
                      chapter_id: "",
                    }));
                  }}
                  disabled={!form.class_id}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50"
                >
                  <option value="">নির্বাচন করুন</option>
                  {subjects?.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {subjectParts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Part</label>
                  <select
                    value={form.part_id}
                    onChange={(e) => update("part_id", e.target.value)}
                    className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="">কোনো part নেই</option>
                    {subjectParts.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">চ্যাপ্টার</label>
                  <select
                    value={form.chapter_id}
                    onChange={(e) => update("chapter_id", e.target.value)}
                    className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="">কোনো chapter নেই</option>
                    {chapters?.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {subjectParts.length === 0 && chapters?.length > 0 && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">চ্যাপ্টার</label>
                <select
                  value={form.chapter_id}
                  onChange={(e) => update("chapter_id", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">কোনো chapter নেই</option>
                  {chapters.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">প্রশ্ন *</label>
              <textarea
                required
                value={form.question_text}
                onChange={(e) => update("question_text", e.target.value)}
                rows={3}
                placeholder="প্রশ্ন লিখুন..."
                className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">ছবি URL (ঐচ্ছিক)</label>
              <input
                type="url"
                value={form.image_url}
                onChange={(e) => update("image_url", e.target.value)}
                placeholder="https://..."
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Options (৪টি)</h3>
          <div className="space-y-3">
            {form.options.map((opt, i) => {
              const isCorrect = form.correct_answer === i;
              return (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => update("correct_answer", i)}
                    className={`w-9 h-9 rounded-full text-xs font-bold shrink-0 transition ${
                      isCorrect
                        ? "bg-success text-white"
                        : "bg-slate-100 dark:bg-slate-700 text-textsecondary"
                    }`}
                    title={isCorrect ? "সঠিক উত্তর" : "সঠিক হিসেবে নির্বাচন করুন"}
                  >
                    {String.fromCharCode(65 + i)}
                  </button>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    className={`flex-1 h-10 px-3 rounded-input border-2 text-sm ${
                      isCorrect
                        ? "border-success bg-success/5"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    }`}
                  />
                </div>
              );
            })}
            <div className="text-xs text-textsecondary text-center pt-1">
              সঠিক উত্তর হিসেবে চিহ্নিত করতে বাম দিকের অক্ষরে ক্লিক করুন
            </div>
          </div>
        </div>

        {/* Marks & Meta */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">নম্বর ও মেটাডেটা</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">সঠিক নম্বর</label>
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

          {form.source_type === "board" && (
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">বোর্ড</label>
                <select
                  value={form.board_id}
                  onChange={(e) => update("board_id", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">কোনো বোর্ড নেই</option>
                  {boards?.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">সাল</label>
                <select
                  value={form.year_id}
                  onChange={(e) => update("year_id", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">কোনো সাল নেই</option>
                  {years?.map((y) => (
                    <option key={y.id} value={y.id}>{y.year}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="mt-4">
            <label className="block text-xs font-semibold mb-1.5">ব্যাখ্যা</label>
            <textarea
              value={form.explanation}
              onChange={(e) => update("explanation", e.target.value)}
              rows={3}
              placeholder="সঠিক উত্তরের ব্যাখ্যা..."
              className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2 pb-10">
          <Link
            href="/admin/questions"
            className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2"
          >
            <ArrowLeft size={16} /> বাতিল
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 rounded-input bg-primary text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            <Save size={16} /> {loading ? "তৈরি হচ্ছে..." : "প্রশ্ন তৈরি করুন"}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
