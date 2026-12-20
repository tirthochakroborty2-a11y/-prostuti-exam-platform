"use client";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Save, Sparkles, Radio, Clock, FileText,
  AlertCircle, CheckCircle2, Loader2,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const CATEGORIES = [
  { value: "board_questions", label: "বোর্ড প্রশ্ন", desc: "বিগত বছরের বোর্ড প্রশ্ন", icon: "📖", color: "from-blue-500 to-indigo-500" },
  { value: "normal_practice", label: "সাধারণ প্র্যাকটিস", desc: "টপিক-ভিত্তিক প্র্যাকটিস", icon: "✏️", color: "from-emerald-500 to-teal-500" },
  { value: "chapter_exam", label: "চ্যাপ্টার পরীক্ষা", desc: "নির্দিষ্ট চ্যাপ্টারের পরীক্ষা", icon: "📚", color: "from-amber-500 to-orange-500" },
  { value: "full_subject_practice", label: "পূর্ণ বিষয় প্র্যাকটিস", desc: "পুরো বিষয়ের প্রশ্ন", icon: "🎯", color: "from-purple-500 to-pink-500" },
  { value: "full_subject_exam", label: "পূর্ণ বিষয় পরীক্ষা", desc: "মডেল টেস্ট", icon: "🏆", color: "from-rose-500 to-red-500" },
];

export default function CreateExamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    class_id: "",
    group_id: "",
    subject_id: "",
    part_id: "",
    chapter_id: "",
    content_category: "normal_practice",
    duration: 30,
    question_count: 10,
    max_attempts: 1,
    exam_type: "normal",
    start_at: "",
    end_at: "",
    result_policy: "immediate",
    status: "draft",
    is_random_pool: true,
    filters: {
      source_type: "",
      difficulty: "",
      board_id: "",
      year_id: "",
    },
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
    queryKey: ["filter-chapters", form.subject_id, form.class_id, form.part_id],
    queryFn: async () => {
      const p = new URLSearchParams({ subject_id: form.subject_id });
      if (form.class_id) p.append("class_id", form.class_id);
      if (form.part_id) p.append("part_id", form.part_id);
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

  // Preview count of matching questions
  const { data: matchPreview } = useQuery({
    queryKey: ["question-match-preview", form.class_id, form.group_id, form.subject_id, form.part_id, form.chapter_id, form.filters],
    queryFn: async () => {
      const p = {
        class_id: form.class_id,
        subject_id: form.subject_id,
        limit: 1,
        page: 1,
      };
      if (form.group_id) p.group_id = form.group_id;
      if (form.part_id) p.part_id = form.part_id;
      if (form.chapter_id) p.chapter_id = form.chapter_id;
      if (form.filters.source_type) p.source_type = form.filters.source_type;
      if (form.filters.difficulty) p.difficulty = form.filters.difficulty;
      const res = await api.get("/admin/questions", { params: p });
      return res.data.data.pagination.total;
    },
    enabled: !!form.class_id && !!form.subject_id,
  });

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  function updateFilter(field, value) {
    setForm({ ...form, filters: { ...form.filters, [field]: value } });
  }

  function resetDeps(level) {
    if (level === "class") {
      setForm({ ...form, group_id: "", subject_id: "", part_id: "", chapter_id: "" });
    } else if (level === "group") {
      setForm({ ...form, subject_id: "", part_id: "", chapter_id: "" });
    } else if (level === "subject") {
      setForm({ ...form, part_id: "", chapter_id: "" });
    } else if (level === "part") {
      setForm({ ...form, chapter_id: "" });
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.class_id || !form.subject_id) {
      toast.error("Class ও Subject নির্বাচন করুন");
      return;
    }
    if (matchPreview === 0) {
      toast.error("এই ফিল্টারে কোনো প্রশ্ন নেই");
      return;
    }
    if (form.exam_type === "live" && (!form.start_at || !form.end_at)) {
      toast.error("লাইভ পরীক্ষার জন্য start_at ও end_at দিন");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        class_id: form.class_id,
        group_id: form.group_id || null,
        subject_id: form.subject_id,
        part_id: form.part_id || null,
        chapter_id: form.chapter_id || null,
        content_category: form.content_category,
        duration: Number(form.duration),
        question_count: Number(form.question_count) || null,
        max_attempts: Number(form.max_attempts),
        exam_type: form.exam_type,
        start_at: form.start_at ? new Date(form.start_at).toISOString() : null,
        end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
        result_policy: form.result_policy,
        status: form.status,
        is_random_pool: form.is_random_pool,
        filters: {
          source_type: form.filters.source_type || undefined,
          difficulty: form.filters.difficulty || undefined,
          board_id: form.filters.board_id || undefined,
          year_id: form.filters.year_id || undefined,
        },
      };
      const res = await api.post("/admin/exams/dynamic", payload);
      toast.success("পরীক্ষা তৈরি সফল!");
      router.push(`/admin/exams/${res.data.data.id}/edit`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const selectedCategory = CATEGORIES.find((c) => c.value === form.content_category);

  return (
    <AdminLayout title="নতুন পরীক্ষা তৈরি" subtitle="Dynamic filter দিয়ে প্রশ্ন auto-pick করুন">
      <form onSubmit={onSubmit} className="space-y-4 max-w-4xl">
        {/* Category Selection */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-primary" /> পরীক্ষার ধরন
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => update("content_category", c.value)}
                className={`p-3 rounded-xl text-left border-2 transition-all ${
                  form.content_category === c.value
                    ? "border-primary bg-primary/5 shadow-[0_0_0_3px_rgba(79,70,229,0.10)]"
                    : "border-slate-200 dark:border-slate-700 hover:border-primary/40"
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${c.color} flex items-center justify-center text-lg shrink-0`}>
                    {c.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-textprimary dark:text-darktext leading-tight">
                      {c.label}
                    </div>
                    <div className="text-[10px] text-textsecondary mt-0.5 leading-snug">
                      {c.desc}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Basic Info */}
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
                placeholder="যেমন: পদার্থবিজ্ঞান - ভৌত রাশি ও পরিমাপ প্র্যাকটিস"
                className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">বর্ণনা (ঐচ্ছিক)</label>
              <textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Filter Chain */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">প্রশ্ন ফিল্টার</h3>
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
                {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
                      chapter_id: "",
                    }));
                  }}
                disabled={!form.class_id}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50"
              >
                <option value="">সব গ্রুপ</option>
                {groups?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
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
                {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>

          {subjectParts.length > 0 && (
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">পার্ট</label>
                <select
                  value={form.part_id}
                  onChange={(e) => { update("part_id", e.target.value); resetDeps("part"); }}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">সব part</option>
                  {subjectParts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {chapters?.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">চ্যাপ্টার</label>
                  <select
                    value={form.chapter_id}
                    onChange={(e) => update("chapter_id", e.target.value)}
                    className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="">সব chapter</option>
                    {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}

          {subjectParts.length === 0 && chapters?.length > 0 && (
            <div className="mt-3">
              <label className="block text-xs font-semibold mb-1.5">চ্যাপ্টার</label>
              <select
                value={form.chapter_id}
                onChange={(e) => update("chapter_id", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="">সব chapter</option>
                {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}

          {/* Advanced question filters */}
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
            <div className="text-xs font-bold text-textsecondary mb-3 uppercase tracking-wide">
              প্রশ্নের Source (ঐচ্ছিক)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Source Type</label>
                <select
                  value={form.filters.source_type}
                  onChange={(e) => updateFilter("source_type", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">সব</option>
                  <option value="board">বোর্ড</option>
                  <option value="practice">প্র্যাকটিস</option>
                  <option value="chapter">চ্যাপ্টার</option>
                  <option value="model">মডেল</option>
                  <option value="live">লাইভ</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">কঠিনতা</label>
                <select
                  value={form.filters.difficulty}
                  onChange={(e) => updateFilter("difficulty", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">সব</option>
                  <option value="easy">সহজ</option>
                  <option value="medium">মাঝারি</option>
                  <option value="hard">কঠিন</option>
                </select>
              </div>
              {form.filters.source_type === "board" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">বোর্ড</label>
                    <select
                      value={form.filters.board_id}
                      onChange={(e) => updateFilter("board_id", e.target.value)}
                      className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    >
                      <option value="">সব</option>
                      {boards?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">সাল</label>
                    <select
                      value={form.filters.year_id}
                      onChange={(e) => updateFilter("year_id", e.target.value)}
                      className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    >
                      <option value="">সব</option>
                      {years?.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Match preview */}
          {form.class_id && form.subject_id && (
            <div className={`mt-4 p-3 rounded-xl flex items-center gap-2 text-sm font-medium ${
              matchPreview > 0
                ? "bg-success/10 border border-success/30 text-success"
                : "bg-danger/10 border border-danger/30 text-danger"
            }`}>
              {matchPreview > 0 ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {matchPreview > 0
                ? `এই ফিল্টারে ${matchPreview}টি প্রশ্ন পাওয়া গেছে`
                : "এই ফিল্টারে কোনো প্রশ্ন নেই — অন্য ফিল্টার চেষ্টা করুন"}
            </div>
          )}
        </div>

        {/* Settings */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">পরীক্ষার সেটিংস</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">সময় (মিনিট) *</label>
              <input
                type="number"
                required
                min="1"
                value={form.duration}
                onChange={(e) => update("duration", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">প্রশ্ন সংখ্যা</label>
              <input
                type="number"
                min="1"
                value={form.question_count}
                onChange={(e) => update("question_count", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              {matchPreview > 0 && (
                <div className="text-[10px] text-textsecondary mt-1">
                  Pool-এ {matchPreview}টি আছে
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">সর্বোচ্চ Attempt</label>
              <input
                type="number"
                min="1"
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
          </div>

          <div className="mt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_random_pool}
                onChange={(e) => update("is_random_pool", e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-primary"
              />
              <span className="text-sm font-medium">Random প্রশ্ন নির্বাচন (pool থেকে যেকোনো {form.question_count}টি)</span>
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">রেজাল্ট পলিসি</label>
              <select
                value={form.result_policy}
                onChange={(e) => update("result_policy", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="immediate">তাৎক্ষণিক</option>
                <option value="after_end">শেষের পর</option>
                <option value="manual">ম্যানুয়াল (admin publish করবে)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">স্ট্যাটাস</label>
              <select
                value={form.status}
                onChange={(e) => update("status", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="draft">ড্রাফট</option>
                <option value="published">প্রকাশিত</option>
              </select>
            </div>
          </div>
        </div>

        {/* Live schedule */}
        {form.exam_type === "live" && (
          <div className="bg-danger/5 border-2 border-danger/30 rounded-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Radio size={18} className="text-danger" />
              <h3 className="font-bold text-danger">লাইভ পরীক্ষার সময়সূচি *</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">শুরুর সময় *</label>
                <input
                  type="datetime-local"
                  required={form.exam_type === "live"}
                  value={form.start_at}
                  onChange={(e) => update("start_at", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">শেষের সময় *</label>
                <input
                  type="datetime-local"
                  required={form.exam_type === "live"}
                  value={form.end_at}
                  onChange={(e) => update("end_at", e.target.value)}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2 pb-10">
          <Link
            href="/admin/exams"
            className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2"
          >
            <ArrowLeft size={16} /> বাতিল
          </Link>
          <button
            type="submit"
            disabled={loading || matchPreview === 0}
            className="h-11 px-6 rounded-input bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60 shadow-lg shadow-primary/30"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {loading ? "তৈরি হচ্ছে..." : "পরীক্ষা তৈরি করুন"}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
}
