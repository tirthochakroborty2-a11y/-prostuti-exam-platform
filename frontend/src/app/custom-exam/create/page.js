"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Sparkles, Users, Lock, Globe, Mail, Clock,
  Play, Calendar, AlertCircle, Loader2, CheckCircle2, Share2, Copy,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const ACCESS_TYPES = [
  {
    value: "public",
    label: "পাবলিক",
    desc: "যেকেউ link দিয়ে join করতে পারবে",
    icon: Globe,
    color: "from-emerald-500 to-teal-500",
  },
  {
    value: "private",
    label: "প্রাইভেট (কোড)",
    desc: "Access code দিয়ে join",
    icon: Lock,
    color: "from-amber-500 to-orange-500",
  },
  {
    value: "email_selected",
    label: "ইমেইল সিলেক্টেড",
    desc: "শুধু invited users",
    icon: Mail,
    color: "from-purple-500 to-pink-500",
  },
];

const TIME_MODES = [
  {
    value: "start_now",
    label: "Start Now",
    desc: "আপনি Start করলে সবাই একসাথে শুরু",
    icon: Play,
    color: "from-emerald-500 to-teal-500",
  },
  {
    value: "scheduled",
    label: "Scheduled",
    desc: "নির্দিষ্ট সময়ে auto start হবে",
    icon: Calendar,
    color: "from-blue-500 to-indigo-500",
  },
  {
    value: "open_window",
    label: "Open Window",
    desc: "প্রতিটি user আলাদা timer পাবে",
    icon: Clock,
    color: "from-amber-500 to-orange-500",
  },
  {
    value: "live",
    label: "Live",
    desc: "Fixed start + fixed end (duration fixed নয়)",
    icon: Users,
    color: "from-rose-500 to-red-500",
  },
];

const RESULT_VISIBILITIES = [
  {
    value: "immediate",
    label: "তাৎক্ষণিক",
    desc: "Submit করলেই result দেখবে",
    icon: CheckCircle2,
  },
  {
    value: "after_all_submit",
    label: "সবাই শেষ করলে",
    desc: "সবাই submit করলে result দেখাবে",
    icon: Users,
  },
  {
    value: "manual",
    label: "Manual (আপনি publish করবেন)",
    desc: "আপনি Publish করলে সবাই দেখবে",
    icon: Lock,
  },
];

const CATEGORIES = [
  { value: "board_questions", label: "বোর্ড প্রশ্ন" },
  { value: "normal_practice", label: "প্র্যাকটিস" },
  { value: "chapter_exam", label: "চ্যাপ্টার পরীক্ষা" },
  { value: "full_subject_practice", label: "পূর্ণ বিষয় প্র্যাকটিস" },
  { value: "full_subject_exam", label: "মডেল টেস্ট" },
];

export default function CreateCustomExamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [createdExam, setCreatedExam] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    class_id: "",
    group_id: "",
    subject_ids: [],
    chapter_ids: [],
    content_category: "normal_practice",
    question_count: 10,
    duration: 30,
    negative_marking: 0,
    access_type: "public",
    access_code: "",
    invited_emails: "",
    time_mode: "start_now",
    start_at: "",
    end_at: "",
    window_start_at: "",
    window_end_at: "",
    result_visibility: "immediate",
    max_participants: "",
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

  const { data: chapters } = useQuery({
    queryKey: ["filter-chapters-multi", form.subject_ids, form.class_id],
    queryFn: async () => {
      if (form.subject_ids.length === 0) return [];
      const allChapters = [];
      for (const sid of form.subject_ids) {
        const p = new URLSearchParams({ subject_id: sid, class_id: form.class_id });
        const res = await api.get(`/filters/chapters?${p}`);
        (res.data.data || []).forEach((c) => {
          allChapters.push({ ...c, subject_id: sid });
        });
      }
      return allChapters;
    },
    enabled: form.subject_ids.length > 0,
  });

  // Preview count
  const { data: matchPreview } = useQuery({
    queryKey: ["custom-preview", form.class_id, form.group_id, form.subject_ids, form.chapter_ids, form.content_category],
    queryFn: async () => {
      const params = {
        class_id: form.class_id,
        subject_id: form.subject_ids[0],
        limit: 1,
        page: 1,
      };
      if (form.group_id) params.group_id = form.group_id;
      const res = await api.get("/admin/questions", { params });
      return res.data.data.pagination.total;
    },
    enabled: !!form.class_id && form.subject_ids.length > 0,
  });

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  function resetDeps(level) {
    if (level === "class") {
      setForm({ ...form, group_id: "", subject_ids: [], chapter_ids: [] });
    } else if (level === "group") {
      setForm({ ...form, subject_ids: [], chapter_ids: [] });
    } else if (level === "subject") {
      setForm({ ...form, chapter_ids: [] });
    }
  }

  function toggleSubject(subjectId) {
    const exists = form.subject_ids.includes(subjectId);
    if (exists) {
      setForm({
        ...form,
        subject_ids: form.subject_ids.filter((s) => s !== subjectId),
        chapter_ids: form.chapter_ids.filter((ch) => {
          const chObj = chapters?.find((c) => c.id === ch);
          return chObj?.subject_id !== subjectId;
        }),
      });
    } else {
      setForm({ ...form, subject_ids: [...form.subject_ids, subjectId] });
    }
  }

  function toggleChapter(chapterId) {
    const exists = form.chapter_ids.includes(chapterId);
    if (exists) {
      setForm({ ...form, chapter_ids: form.chapter_ids.filter((c) => c !== chapterId) });
    } else {
      setForm({ ...form, chapter_ids: [...form.chapter_ids, chapterId] });
    }
  }

  async function onSubmit(e) {
    e.preventDefault();

    // Validation
    if (!form.title.trim()) { toast.error("শিরোনাম দিন"); return; }
    if (!form.class_id) { toast.error("Class নির্বাচন করুন"); return; }
    if (form.subject_ids.length === 0) { toast.error("কমপক্ষে ১টি subject নির্বাচন করুন"); return; }
    if (form.access_type === "private" && !form.access_code.trim()) {
      toast.error("Access code দিন");
      return;
    }
    if (form.access_type === "email_selected" && !form.invited_emails.trim()) {
      toast.error("কমপক্ষে ১টি email দিন");
      return;
    }
    if (form.time_mode === "scheduled" && !form.start_at) {
      toast.error("Start time দিন");
      return;
    }
    if (form.time_mode === "live" && (!form.start_at || !form.end_at)) {
      toast.error("Start ও end time দিন");
      return;
    }
    if (form.time_mode === "open_window" && (!form.window_start_at || !form.window_end_at)) {
      toast.error("Window start ও end time দিন");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        class_id: form.class_id,
        group_id: form.group_id || null,
        subject_ids: form.subject_ids,
        chapter_ids: form.chapter_ids,
        content_category: form.content_category,
        question_count: Number(form.question_count),
        duration: Number(form.duration),
        negative_marking: Number(form.negative_marking),
        access_type: form.access_type,
        access_code: form.access_type === "private" ? form.access_code.trim() : null,
        invited_emails: form.access_type === "email_selected"
          ? form.invited_emails.split(",").map((e) => e.trim()).filter(Boolean)
          : null,
        time_mode: form.time_mode,
        start_at: form.start_at ? new Date(form.start_at).toISOString() : null,
        end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
        window_start_at: form.window_start_at ? new Date(form.window_start_at).toISOString() : null,
        window_end_at: form.window_end_at ? new Date(form.window_end_at).toISOString() : null,
        result_visibility: form.result_visibility,
        max_participants: form.max_participants ? Number(form.max_participants) : null,
      };

      const res = await api.post("/custom-exams", payload);
      toast.success("Custom Exam তৈরি সফল! 🎉");
      setCreatedExam(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (createdExam) {
    return (
      <UserLayout title="Exam তৈরি সফল!">
        <div className="max-w-lg mx-auto">
          {/* Success Card */}
          <div className="bg-gradient-to-br from-success to-primary rounded-card-lg p-6 text-white shadow-xl text-center mb-4">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 size={40} />
            </div>
            <h2 className="text-2xl font-bold mb-1">Exam তৈরি হয়েছে! 🎉</h2>
            <p className="text-sm opacity-90">{createdExam.title}</p>
          </div>

          {/* Share Card */}
          <div className="bg-white dark:bg-darksurface rounded-card-lg p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Share2 size={18} className="text-primary" /> Share করুন
            </h3>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-textsecondary mb-1.5">
                Exam Code
              </label>
              <div className="flex gap-2">
                <div className="flex-1 h-12 px-3 rounded-input bg-slate-100 dark:bg-slate-800 flex items-center font-mono font-bold text-primary text-lg">
                  {createdExam.code}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(createdExam.code);
                    toast.success("Code কপি হয়েছে!");
                  }}
                  className="h-12 px-4 rounded-input bg-primary text-white font-medium text-sm flex items-center gap-2"
                >
                  <Copy size={16} /> কপি
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-textsecondary mb-1.5">
                Share Link
              </label>
              <div className="flex gap-2">
                <div className="flex-1 h-12 px-3 rounded-input bg-slate-100 dark:bg-slate-800 flex items-center font-mono text-xs text-textsecondary overflow-hidden">
                  <span className="truncate">
                    {typeof window !== "undefined" ? window.location.origin : ""}/q/{createdExam.code}
                  </span>
                </div>
                <button
                  onClick={() => {
                    const link = `${window.location.origin}/q/${createdExam.code}`;
                    navigator.clipboard.writeText(link);
                    toast.success("Link কপি হয়েছে!");
                  }}
                  className="h-12 px-4 rounded-input bg-primary text-white font-medium text-sm flex items-center gap-2"
                >
                  <Copy size={16} /> কপি
                </button>
              </div>
            </div>

            {createdExam.access_type === "private" && (
              <div className="mt-4 p-3 rounded-xl bg-warning/10 border border-warning/30">
                <div className="text-xs font-bold text-warning mb-1">🔐 Access Code:</div>
                <div className="text-lg font-mono font-bold text-textprimary dark:text-darktext">
                  {createdExam.access_code}
                </div>
                <div className="text-[10px] text-textsecondary mt-1">
                  এই code শুধু আপনার invited friends-দের দিন
                </div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2 mb-6">
            <Link
              href={`/q/${createdExam.code}`}
              className="h-12 rounded-btn bg-primary text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <Play size={16} /> Exam-এ যান
            </Link>
            <Link
              href="/custom-exam"
              className="h-12 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-bold flex items-center justify-center"
            >
              আমার Exam
            </Link>
          </div>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout title="Custom Exam তৈরি">
      <Link href="/custom-exam" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> আমার Custom Exam
      </Link>

      <form onSubmit={onSubmit} className="space-y-4 max-w-3xl pb-20">
        {/* Basic Info */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-primary" /> মূল তথ্য
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">শিরোনাম *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="যেমন: রসায়ন কুইজ - বন্ধুদের সাথে"
                className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">বর্ণনা (ঐচ্ছিক)</label>
              <textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                rows={2}
                placeholder="কিছু লিখুন..."
                className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">প্রশ্ন ফিল্টার</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Class *</label>
                <select
                  required
                  value={form.class_id}
                  onChange={(e) => { update("class_id", e.target.value); resetDeps("class"); }}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="">নির্বাচন করুন</option>
                  {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Group</label>
                <select
                  value={form.group_id}
                  onChange={(e) => { update("group_id", e.target.value); resetDeps("group"); }}
                  disabled={!form.class_id}
                  className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50"
                >
                  <option value="">সব group</option>
                  {groups?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            </div>

            {/* Multi-select subjects */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Subjects * <span className="text-textsecondary font-normal">(একাধিক নির্বাচন করা যাবে)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {subjects?.map((s) => {
                  const selected = form.subject_ids.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSubject(s.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium transition ${
                        selected
                          ? "bg-accent text-white shadow-md"
                          : "bg-slate-100 dark:bg-slate-800 text-textsecondary"
                      }`}
                    >
                      {selected ? "✓ " : ""}{s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multi-select chapters */}
            {chapters && chapters.length > 0 && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Chapters <span className="text-textsecondary font-normal">(ঐচ্ছিক — না দিলে সব chapter)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {chapters.map((ch) => {
                    const selected = form.chapter_ids.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleChapter(ch.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition ${
                          selected
                            ? "bg-warning text-white shadow-md"
                            : "bg-slate-100 dark:bg-slate-800 text-textsecondary"
                        }`}
                      >
                        {selected ? "✓ " : ""}{ch.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Question Type</label>
              <select
                value={form.content_category}
                onChange={(e) => update("content_category", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Exam Settings */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Exam Settings</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">প্রশ্ন সংখ্যা *</label>
              <input
                type="number"
                min="1"
                required
                value={form.question_count}
                onChange={(e) => update("question_count", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">সময় (মিনিট) *</label>
              <input
                type="number"
                min="1"
                required
                value={form.duration}
                onChange={(e) => update("duration", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">নেগেটিভ মার্কিং</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.negative_marking}
                onChange={(e) => update("negative_marking", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Max Participants</label>
              <input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={form.max_participants}
                onChange={(e) => update("max_participants", e.target.value)}
                className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          {form.class_id && form.subject_ids.length > 0 && (
            <div className={`mt-3 p-3 rounded-xl flex items-center gap-2 text-sm font-medium ${
              (matchPreview || 0) >= Number(form.question_count)
                ? "bg-success/10 border border-success/30 text-success"
                : "bg-warning/10 border border-warning/30 text-warning"
            }`}>
              {matchPreview >= Number(form.question_count) ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {(matchPreview || 0) >= Number(form.question_count)
                ? `Pool-এ ${matchPreview}টি প্রশ্ন আছে ✓`
                : `Pool-এ মাত্র ${matchPreview || 0}টি প্রশ্ন আছে`}
            </div>
          )}
        </div>

        {/* Access Type */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Lock size={18} className="text-primary" /> Access Type
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
            {ACCESS_TYPES.map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => update("access_type", a.value)}
                  className={`p-3 rounded-xl text-left border-2 transition ${
                    form.access_type === a.value
                      ? "border-primary bg-primary/5 shadow-[0_0_0_3px_rgba(79,70,229,0.10)]"
                      : "border-slate-200 dark:border-slate-700 hover:border-primary/40"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${a.color} flex items-center justify-center text-white mb-2`}>
                    <Icon size={18} />
                  </div>
                  <div className="text-xs font-bold">{a.label}</div>
                  <div className="text-[10px] text-textsecondary mt-0.5">{a.desc}</div>
                </button>
              );
            })}
          </div>

          {form.access_type === "private" && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Access Code *</label>
              <input
                type="text"
                value={form.access_code}
                onChange={(e) => update("access_code", e.target.value)}
                placeholder="যেমন: SECRET99"
                className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
              />
              <div className="text-[10px] text-textsecondary mt-1">
                এই code user-দের দিবেন — তারা code দিয়ে join করবে
              </div>
            </div>
          )}

          {form.access_type === "email_selected" && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Invited Emails *</label>
              <textarea
                value={form.invited_emails}
                onChange={(e) => update("invited_emails", e.target.value)}
                rows={3}
                placeholder="rahim@gmail.com, karim@gmail.com, salma@yahoo.com"
                className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <div className="text-[10px] text-textsecondary mt-1">
                কমা (,) দিয়ে একাধিক email দিন
              </div>
            </div>
          )}
        </div>

        {/* Time Mode */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Clock size={18} className="text-primary" /> Time Mode
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {TIME_MODES.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => update("time_mode", t.value)}
                  className={`p-3 rounded-xl text-left border-2 transition ${
                    form.time_mode === t.value
                      ? "border-primary bg-primary/5 shadow-[0_0_0_3px_rgba(79,70,229,0.10)]"
                      : "border-slate-200 dark:border-slate-700 hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${t.color} flex items-center justify-center text-white`}>
                      <Icon size={15} />
                    </div>
                    <div className="text-xs font-bold">{t.label}</div>
                  </div>
                  <div className="text-[10px] text-textsecondary">{t.desc}</div>
                </button>
              );
            })}
          </div>

          {form.time_mode === "scheduled" && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Start Time *</label>
              <input
                type="datetime-local"
                value={form.start_at}
                onChange={(e) => update("start_at", e.target.value)}
                className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <div className="text-[10px] text-textsecondary mt-1">
                এই সময়ে exam auto start হবে। Duration অনুযায়ী চলবে।
              </div>
            </div>
          )}

          {form.time_mode === "live" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Start Time *</label>
                <input
                  type="datetime-local"
                  value={form.start_at}
                  onChange={(e) => update("start_at", e.target.value)}
                  className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">End Time *</label>
                <input
                  type="datetime-local"
                  value={form.end_at}
                  onChange={(e) => update("end_at", e.target.value)}
                  className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="col-span-2 text-[10px] text-textsecondary">
                ⚠️ Live mode-এ duration fixed নয় — সবাই end_time-এ auto submit হবে। কেউ মাঝপথে join করলে কম সময় পাবে।
              </div>
            </div>
          )}

          {form.time_mode === "open_window" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Window Start *</label>
                  <input
                    type="datetime-local"
                    value={form.window_start_at}
                    onChange={(e) => update("window_start_at", e.target.value)}
                    className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Window End *</label>
                  <input
                    type="datetime-local"
                    value={form.window_end_at}
                    onChange={(e) => update("window_end_at", e.target.value)}
                    className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div className="text-[10px] text-textsecondary">
                ⏰ এই window-এর মধ্যে যেকেউ যেকোনো সময় শুরু করতে পারবে। প্রতিটি user আলাদা timer পাবে (duration অনুযায়ী)।
              </div>
            </div>
          )}

          {form.time_mode === "start_now" && (
            <div className="text-[10px] text-textsecondary">
              ▶️ আপনি "Start" বাটনে ক্লিক করলে সবাই একসাথে শুরু করবে। প্রতিটি user আলাদা timer পাবে।
            </div>
          )}
        </div>

        {/* Result Visibility */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-primary" /> Result Visibility
          </h3>
          <div className="space-y-2">
            {RESULT_VISIBILITIES.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => update("result_visibility", r.value)}
                  className={`w-full p-3 rounded-xl text-left border-2 transition flex items-center gap-3 ${
                    form.result_visibility === r.value
                      ? "border-primary bg-primary/5"
                      : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    form.result_visibility === r.value ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"
                  }`}>
                    <Icon size={16} />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold">{r.label}</div>
                    <div className="text-[11px] text-textsecondary">{r.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-14 rounded-btn bg-gradient-to-r from-primary to-secondary text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-60"
        >
          {loading ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
          {loading ? "তৈরি হচ্ছে..." : "Custom Exam তৈরি করুন"}
        </button>
      </form>
    </UserLayout>
  );
}
