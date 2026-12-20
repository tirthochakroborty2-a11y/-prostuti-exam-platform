"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Sparkles, Users, Lock, Globe, Mail, Clock,
  Play, Calendar, AlertCircle, Loader2, CheckCircle2, Share2, Copy,
  Plus, Trash2, Database, Search, Filter, X,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const ACCESS_TYPES = [
  { value: "public", label: "পাবলিক", desc: "যেকেউ link দিয়ে join করতে পারবে", icon: Globe, color: "from-emerald-500 to-teal-500" },
  { value: "private", label: "প্রাইভেট (কোড)", desc: "Access code দিয়ে join", icon: Lock, color: "from-amber-500 to-orange-500" },
  { value: "email_selected", label: "ইমেইল সিলেক্টেড", desc: "শুধু invited users", icon: Mail, color: "from-purple-500 to-pink-500" },
];

const TIME_MODES = [
  { value: "start_now", label: "Start Now", desc: "আপনি Start করলে সবাই একসাথে শুরু", icon: Play, color: "from-emerald-500 to-teal-500" },
  { value: "scheduled", label: "Scheduled", desc: "নির্দিষ্ট সময়ে auto start হবে", icon: Calendar, color: "from-blue-500 to-indigo-500" },
  { value: "open_window", label: "Open Window", desc: "প্রতিটি user আলাদা timer পাবে", icon: Clock, color: "from-amber-500 to-orange-500" },
  { value: "live", label: "Live", desc: "Fixed start + fixed end", icon: Users, color: "from-rose-500 to-red-500" },
];

const RESULT_VISIBILITIES = [
  { value: "immediate", label: "তাৎক্ষণিক", desc: "Submit করলেই result দেখবে", icon: CheckCircle2 },
  { value: "after_all_submit", label: "সবাই শেষ করলে", desc: "সবাই submit করলে result দেখাবে", icon: Users },
  { value: "manual", label: "Manual (আপনি publish করবেন)", desc: "আপনি Publish করলে সবাই দেখবে", icon: Lock },
];

const CATEGORIES = [
  { value: "board_questions", label: "বোর্ড প্রশ্ন" },
  { value: "normal_practice", label: "প্র্যাকটিস" },
  { value: "chapter_exam", label: "চ্যাপ্টার পরীক্ষা" },
  { value: "full_subject_practice", label: "পূর্ণ বিষয় প্র্যাকটিস" },
  { value: "full_subject_exam", label: "মডেল টেস্ট" },
];

const TYPE_LABELS = { mcq: "MCQ", cq: "CQ", short: "Short", written: "Written", true_false: "True/False", fill_blanks: "Fill Blanks" };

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
    part_id: "",
    chapter_ids: [],
    content_category: "normal_practice",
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

  const [importedQuestions, setImportedQuestions] = useState([]);
  const [showImportModal, setShowImportModal] = useState(false);

  // Import modal state
  const [importPage, setImportPage] = useState(1);
  const [importSearch, setImportSearch] = useState("");
  const [importType, setImportType] = useState("");
  const [importSelected, setImportSelected] = useState({});

  // Filter chain queries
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

  const selectedSubject = subjects?.find((s) => s.id === form.subject_ids[0]);
  const subjectParts = selectedSubject?.subject_parts || [];

  const { data: chapters } = useQuery({
    queryKey: ["filter-chapters", form.subject_ids, form.class_id, form.part_id],
    queryFn: async () => {
      if (form.subject_ids.length === 0) return [];
      const allChapters = [];
      for (const sid of form.subject_ids) {
        const p = new URLSearchParams({ subject_id: sid, class_id: form.class_id });
        if (form.part_id) p.append("part_id", form.part_id);
        const res = await api.get(`/filters/chapters?${p}`);
        (res.data.data || []).forEach((c) => allChapters.push({ ...c, subject_id: sid }));
      }
      return allChapters;
    },
    enabled: form.subject_ids.length > 0,
  });

  // Import questions query
  const { data: importData, isLoading: importLoading } = useQuery({
    queryKey: ["ce-import-questions", importPage, importSearch, importType, form.class_id, form.subject_ids],
    queryFn: async () => {
      const params = { page: importPage, limit: 10 };
      if (importSearch) params.search = importSearch;
      if (importType) params.question_type = importType;
      // Match current filter chain
      if (form.class_id) params.class_id = form.class_id;
      if (form.subject_ids.length > 0) params.subject_id = form.subject_ids[0];
      return (await api.get("/question-bank", { params })).data.data;
    },
    enabled: showImportModal,
  });

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function toggleSubject(subjectId) {
    setForm((prev) => {
      const exists = prev.subject_ids.includes(subjectId);
      if (exists) {
        return {
          ...prev,
          subject_ids: prev.subject_ids.filter((s) => s !== subjectId),
          chapter_ids: [],
          part_id: "",
        };
      }
      return { ...prev, subject_ids: [...prev.subject_ids, subjectId] };
    });
  }

  function toggleChapter(chapterId) {
    setForm((prev) => {
      const exists = prev.chapter_ids.includes(chapterId);
      if (exists) return { ...prev, chapter_ids: prev.chapter_ids.filter((c) => c !== chapterId) };
      return { ...prev, chapter_ids: [...prev.chapter_ids, chapterId] };
    });
  }

  function toggleImportSelect(id) {
    setImportSelected((p) => ({ ...p, [id]: !p[id] }));
  }

  function selectImportPage() {
    setImportSelected((p) => {
      const n = { ...p };
      (importData?.questions || []).forEach((q) => { n[q.id] = true; });
      return n;
    });
  }

  function clearImportSelection() { setImportSelected({}); }

  function addQuestionsFromBank() {
    const ids = Object.keys(importSelected).filter((k) => importSelected[k]);
    if (!ids.length) { toast.error("কমপক্ষে ১টি প্রশ্ন নির্বাচন করুন"); return; }
    const newQuestions = (importData?.questions || []).filter((q) => ids.includes(q.id));
    const existingIds = importedQuestions.map((q) => q.id);
    const toAdd = newQuestions.filter((q) => !existingIds.includes(q.id));
    if (toAdd.length === 0) { toast.error("সব প্রশ্ন আগেই যোগ করা আছে"); return; }
    setImportedQuestions((prev) => [...prev, ...toAdd]);
    setImportSelected({});
    setShowImportModal(false);
    toast.success(`${toAdd.length}টি প্রশ্ন যোগ হয়েছে`);
  }

  function removeQuestion(id) {
    setImportedQuestions((prev) => prev.filter((q) => q.id !== id));
    toast.success("প্রশ্ন সরানো হয়েছে");
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("শিরোনাম দিন"); return; }
    if (!form.class_id) { toast.error("Class নির্বাচন করুন"); return; }
    if (form.subject_ids.length === 0) { toast.error("কমপক্ষে ১টি subject নির্বাচন করুন"); return; }
    if (importedQuestions.length === 0) { toast.error("কমপক্ষে ১টি প্রশ্ন Import করুন"); return; }
    if (form.access_type === "private" && !form.access_code.trim()) { toast.error("Access code দিন"); return; }
    if (form.access_type === "email_selected" && !form.invited_emails.trim()) { toast.error("কমপক্ষে ১টি email দিন"); return; }

    setLoading(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        class_id: form.class_id,
        group_id: form.group_id || null,
        subject_ids: form.subject_ids,
        part_id: form.part_id || null,
        chapter_ids: form.chapter_ids,
        content_category: form.content_category,
        question_count: importedQuestions.length,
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
        question_ids: importedQuestions.map((q) => q.id),
      };

      const res = await api.post("/custom-exams/from-question-bank", payload);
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
          <div className="bg-gradient-to-br from-success to-primary rounded-card-lg p-6 text-white shadow-xl text-center mb-4">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 size={40} />
            </div>
            <h2 className="text-2xl font-bold mb-1">Exam তৈরি হয়েছে! 🎉</h2>
            <p className="text-sm opacity-90">{createdExam.title}</p>
          </div>

          <div className="bg-white dark:bg-darksurface rounded-card-lg p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
            <h3 className="font-bold mb-4 flex items-center gap-2"><Share2 size={18} className="text-primary" /> Share করুন</h3>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-textsecondary mb-1.5">Exam Code</label>
              <div className="flex gap-2">
                <div className="flex-1 h-12 px-3 rounded-input bg-slate-100 dark:bg-slate-800 flex items-center font-mono font-bold text-primary text-lg">{createdExam.code}</div>
                <button onClick={() => { navigator.clipboard.writeText(createdExam.code); toast.success("Code কপি হয়েছে!"); }} className="h-12 px-4 rounded-input bg-primary text-white font-medium text-sm flex items-center gap-2"><Copy size={16} /> কপি</button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-textsecondary mb-1.5">Share Link</label>
              <div className="flex gap-2">
                <div className="flex-1 h-12 px-3 rounded-input bg-slate-100 dark:bg-slate-800 flex items-center font-mono text-xs text-textsecondary overflow-hidden"><span className="truncate">{typeof window !== "undefined" ? window.location.origin : ""}/q/{createdExam.code}</span></div>
                <button onClick={() => { const link = `${window.location.origin}/q/${createdExam.code}`; navigator.clipboard.writeText(link); toast.success("Link কপি হয়েছে!"); }} className="h-12 px-4 rounded-input bg-primary text-white font-medium text-sm flex items-center gap-2"><Copy size={16} /> কপি</button>
              </div>
            </div>
            {createdExam.access_type === "private" && (
              <div className="mt-4 p-3 rounded-xl bg-warning/10 border border-warning/30">
                <div className="text-xs font-bold text-warning mb-1">🔐 Access Code:</div>
                <div className="text-lg font-mono font-bold text-textprimary dark:text-darktext">{createdExam.access_code}</div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 mb-6">
            <Link href={`/q/${createdExam.code}`} className="h-12 rounded-btn bg-primary text-white text-sm font-bold flex items-center justify-center gap-2"><Play size={16} /> Exam-এ যান</Link>
            <Link href="/custom-exam" className="h-12 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-bold flex items-center justify-center">আমার Exam</Link>
          </div>
        </div>
      </UserLayout>
    );
  }

  const importSelectedCount = Object.keys(importSelected).filter((k) => importSelected[k]).length;

  return (
    <UserLayout title="Custom Exam তৈরি">
      <Link href="/custom-exam" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> আমার Custom Exam
      </Link>

      <form onSubmit={onSubmit} className="space-y-4 max-w-3xl pb-20">
        {/* Basic Info */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2"><Sparkles size={18} className="text-primary" /> মূল তথ্য</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">শিরোনাম *</label>
              <input type="text" required value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="যেমন: রসায়ন কুইজ - বন্ধুদের সাথে" className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">বর্ণনা (ঐচ্ছিক)</label>
              <textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={2} placeholder="কিছু লিখুন..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          </div>
        </div>

        {/* ⭐ Filter Chain (আগের মতোই) */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Filter Chain</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Class *</label>
                <select required value={form.class_id} onChange={(e) => { const val = e.target.value; setForm((p) => ({ ...p, class_id: val, group_id: "", subject_ids: [], part_id: "", chapter_ids: [] })); }} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="">নির্বাচন করুন</option>
                  {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Group</label>
                <select value={form.group_id} onChange={(e) => { const val = e.target.value; setForm((p) => ({ ...p, group_id: val, subject_ids: [], part_id: "", chapter_ids: [] })); }} disabled={!form.class_id} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50">
                  <option value="">সব group</option>
                  {groups?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            </div>

            {/* Multi-select Subjects */}
            <div>
              <label className="block text-xs font-semibold mb-1.5">Subjects * <span className="text-textsecondary font-normal">(একাধিক নির্বাচন)</span></label>
              {!form.class_id ? (
                <div className="text-xs text-textsecondary py-3 text-center bg-slate-50 dark:bg-slate-800 rounded-input">আগে Class নির্বাচন করুন</div>
              ) : subjects?.length === 0 ? (
                <div className="text-xs text-textsecondary py-3 text-center bg-slate-50 dark:bg-slate-800 rounded-input">এই class-এ কোনো subject নেই</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjects?.map((s) => {
                    const selected = form.subject_ids.includes(s.id);
                    return (
                      <button key={s.id} type="button" onClick={() => toggleSubject(s.id)} className={`px-3 py-2 rounded-lg text-xs font-medium transition ${selected ? "bg-accent text-white shadow-md" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                        {selected ? "✓ " : ""}{s.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Paper/Part */}
            {subjectParts.length > 0 && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Paper / Part</label>
                <select value={form.part_id} onChange={(e) => { const val = e.target.value; setForm((p) => ({ ...p, part_id: val, chapter_ids: [] })); }} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="">Full Subject</option>
                  {subjectParts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}

            {/* Multi-select Chapters */}
            {chapters && chapters.length > 0 && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Chapters <span className="text-textsecondary font-normal">(ঐচ্ছিক)</span></label>
                <div className="flex flex-wrap gap-2">
                  {chapters.map((ch) => {
                    const selected = form.chapter_ids.includes(ch.id);
                    return (
                      <button key={ch.id} type="button" onClick={() => toggleChapter(ch.id)} className={`px-3 py-2 rounded-lg text-xs font-medium transition ${selected ? "bg-warning text-white shadow-md" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                        {selected ? "✓ " : ""}{ch.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Question Type</label>
              <select value={form.content_category} onChange={(e) => update("content_category", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ⭐ Import Questions */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2">
              <Database size={18} className="text-primary" />
              প্রশ্ন ({importedQuestions.length})
            </h3>
            <button type="button" onClick={() => { setShowImportModal(true); setImportSelected({}); setImportPage(1); }} disabled={!form.class_id} className="h-10 px-4 rounded-input bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center gap-2 disabled:opacity-50">
              <Plus size={14} /> প্রশ্ন Import
            </button>
          </div>
          {!form.class_id && (
            <div className="text-xs text-warning bg-warning/10 border border-warning/30 rounded-xl p-3 mb-3">
              ⚠️ আগে Class নির্বাচন করুন, তারপর প্রশ্ন Import করুন
            </div>
          )}
          {importedQuestions.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-800 rounded-xl">
              <Database size={40} className="mx-auto text-textsecondary mb-2" />
              <div className="text-sm text-textsecondary">এখনো কোনো প্রশ্ন Import করা হয়নি</div>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {importedQuestions.map((q, idx) => (
                <div key={q.id} className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium line-clamp-2">{q.question_text}</div>
                    <div className="flex flex-wrap gap-1.5 text-[10px] mt-1">
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">{q.education_level}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary font-bold">{TYPE_LABELS[q.question_type]}</span>
                      <span className="px-1.5 py-0.5 rounded bg-warning/10 text-warning font-bold">{q.marks} marks</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => removeQuestion(q.id)} className="p-1.5 rounded-lg hover:bg-danger/10 text-danger shrink-0"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Settings */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Exam Settings</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">সময় (মিনিট) *</label>
              <input type="number" min="1" required value={form.duration} onChange={(e) => update("duration", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">নেগেটিভ মার্কিং</label>
              <input type="number" step="0.01" min="0" value={form.negative_marking} onChange={(e) => update("negative_marking", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Max Participants</label>
              <input type="number" min="1" placeholder="Unlimited" value={form.max_participants} onChange={(e) => update("max_participants", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          </div>
        </div>

        {/* Access Type */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2"><Lock size={18} className="text-primary" /> Access Type</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
            {ACCESS_TYPES.map((a) => {
              const Icon = a.icon;
              return (
                <button key={a.value} type="button" onClick={() => update("access_type", a.value)} className={`p-3 rounded-xl text-left border-2 transition ${form.access_type === a.value ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}>
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${a.color} flex items-center justify-center text-white mb-2`}><Icon size={18} /></div>
                  <div className="text-xs font-bold">{a.label}</div>
                  <div className="text-[10px] text-textsecondary mt-0.5">{a.desc}</div>
                </button>
              );
            })}
          </div>
          {form.access_type === "private" && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Access Code *</label>
              <input type="text" value={form.access_code} onChange={(e) => update("access_code", e.target.value)} placeholder="যেমন: SECRET99" className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono" />
            </div>
          )}
          {form.access_type === "email_selected" && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Invited Emails *</label>
              <textarea value={form.invited_emails} onChange={(e) => update("invited_emails", e.target.value)} rows={3} placeholder="rahim@gmail.com, karim@gmail.com" className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          )}
        </div>

        {/* Time Mode */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2"><Clock size={18} className="text-primary" /> Time Mode</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {TIME_MODES.map((t) => {
              const Icon = t.icon;
              return (
                <button key={t.value} type="button" onClick={() => update("time_mode", t.value)} className={`p-3 rounded-xl text-left border-2 transition ${form.time_mode === t.value ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${t.color} flex items-center justify-center text-white`}><Icon size={15} /></div>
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
              <input type="datetime-local" value={form.start_at} onChange={(e) => update("start_at", e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          )}
          {form.time_mode === "live" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Start Time *</label>
                <input type="datetime-local" value={form.start_at} onChange={(e) => update("start_at", e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">End Time *</label>
                <input type="datetime-local" value={form.end_at} onChange={(e) => update("end_at", e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
            </div>
          )}
          {form.time_mode === "open_window" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Window Start *</label>
                <input type="datetime-local" value={form.window_start_at} onChange={(e) => update("window_start_at", e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Window End *</label>
                <input type="datetime-local" value={form.window_end_at} onChange={(e) => update("window_end_at", e.target.value)} className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
            </div>
          )}
        </div>

        {/* Result Visibility */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2"><CheckCircle2 size={18} className="text-primary" /> Result Visibility</h3>
          <div className="space-y-2">
            {RESULT_VISIBILITIES.map((r) => {
              const Icon = r.icon;
              return (
                <button key={r.value} type="button" onClick={() => update("result_visibility", r.value)} className={`w-full p-3 rounded-xl text-left border-2 transition flex items-center gap-3 ${form.result_visibility === r.value ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}>
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${form.result_visibility === r.value ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}><Icon size={16} /></div>
                  <div className="flex-1">
                    <div className="text-sm font-bold">{r.label}</div>
                    <div className="text-[11px] text-textsecondary">{r.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button type="submit" disabled={loading} className="w-full h-14 rounded-btn bg-gradient-to-r from-primary to-secondary text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-60">
          {loading ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
          {loading ? "তৈরি হচ্ছে..." : "Custom Exam তৈরি করুন"}
        </button>
      </form>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-[90] flex items-end lg:items-center justify-center bg-black/50 p-0 lg:p-4">
          <div className="bg-white dark:bg-darksurface rounded-t-3xl lg:rounded-[24px] w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">প্রশ্ন Import</h3>
                <p className="text-xs text-textsecondary mt-0.5">Admin-এর পাবলিক প্রশ্ন থেকে নির্বাচন করুন</p>
              </div>
              <button onClick={() => setShowImportModal(false)} className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center"><X size={16} /></button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
                  <input type="text" placeholder="প্রশ্ন খুঁজুন..." value={importSearch} onChange={(e) => { setImportSearch(e.target.value); setImportPage(1); }} className="w-full h-10 pl-9 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                </div>
                <select value={importType} onChange={(e) => { setImportType(e.target.value); setImportPage(1); }} className="h-10 px-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                  <option value="">সব Type</option>
                  {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className="px-5 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <button onClick={selectImportPage} className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-bold">এই পেজের সব</button>
                {importSelectedCount > 0 && (
                  <button onClick={clearImportSelection} className="px-3 py-1.5 rounded-lg bg-danger/10 text-danger font-bold">ক্লিয়ার ({importSelectedCount})</button>
                )}
              </div>
              <div className="font-bold text-primary">নির্বাচিত: {importSelectedCount}</div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {importLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" size={28} /></div>
              ) : importData?.questions?.length === 0 ? (
                <div className="text-center py-10 text-textsecondary text-sm">কোনো পাবলিক প্রশ্ন পাওয়া যায়নি</div>
              ) : (
                <div className="space-y-2">
                  {importData.questions.map((q) => {
                    const isSelected = importSelected[q.id];
                    return (
                      <div key={q.id} onClick={() => toggleImportSelect(q.id)} className={`p-3 rounded-xl border-2 cursor-pointer transition ${isSelected ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 ${isSelected ? "bg-primary border-primary" : "border-slate-300 dark:border-slate-600"}`}>
                            {isSelected && <CheckCircle2 size={14} className="text-white" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium line-clamp-2 mb-2">{q.question_text}</div>
                            <div className="flex flex-wrap gap-1.5 text-[10px]">
                              <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">{q.education_level}</span>
                              {q.subjects?.name && <span className="px-1.5 py-0.5 rounded bg-accent/10 text-accent font-bold">{q.subjects.name}</span>}
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 font-bold">{TYPE_LABELS[q.question_type]}</span>
                              <span className="px-1.5 py-0.5 rounded bg-warning/10 text-warning font-bold">{q.marks} marks</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {importData?.pagination && importData.pagination.total_pages > 1 && (
                <div className="flex items-center justify-between mt-4 text-sm">
                  <button onClick={() => setImportPage(importPage - 1)} disabled={importPage <= 1} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40">পূর্ববর্তী</button>
                  <span className="text-textsecondary text-xs">পেজ {importData.pagination.page} / {importData.pagination.total_pages}</span>
                  <button onClick={() => setImportPage(importPage + 1)} disabled={importPage >= importData.pagination.total_pages} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40">পরবর্তী</button>
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700 flex gap-2">
              <button onClick={() => setShowImportModal(false)} className="flex-1 h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
              <button onClick={addQuestionsFromBank} disabled={importSelectedCount === 0} className="flex-1 h-12 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-50">
                <Plus size={16} /> {importSelectedCount}টি যোগ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </UserLayout>
  );
}
