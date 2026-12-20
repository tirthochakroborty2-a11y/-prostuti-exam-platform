"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Save, Sparkles, Radio, Clock, FileText,
  AlertCircle, CheckCircle2, Loader2, Plus, Trash2, Database,
  Eye, X, Search, Filter,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const EDUCATION_LEVELS = ["HSC", "SSC", "Class 9", "Class 8", "Admission", "Job"];
const PAPERS = ["1st Paper", "2nd Paper", "Full Subject"];
const TYPE_LABELS = { mcq: "MCQ", cq: "CQ", short: "Short", written: "Written", true_false: "True/False", fill_blanks: "Fill Blanks" };

export default function CreateExamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    education_level: "",
    group_name: "",
    subject_id: "",
    paper: "",
    chapter_id: "",
    exam_type: "normal",
    duration: 30,
    max_attempts: 1,
    result_policy: "immediate",
    status: "draft",
  });

  const [importedQuestions, setImportedQuestions] = useState([]);
  const [showImportModal, setShowImportModal] = useState(false);

  // Import Modal state
  const [importPage, setImportPage] = useState(1);
  const [importSearch, setImportSearch] = useState("");
  const [importEducation, setImportEducation] = useState("");
  const [importSubject, setImportSubject] = useState("");
  const [importType, setImportType] = useState("");
  const [importSelected, setImportSelected] = useState({});
  const [importShowFilters, setImportShowFilters] = useState(false);

  const { data: subjects } = useQuery({
    queryKey: ["ec-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const { data: chapters } = useQuery({
    queryKey: ["ec-chapters", form.subject_id],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (form.subject_id) p.append("subject_id", form.subject_id);
      return (await api.get(`/admin/chapters?${p}`)).data.data;
    },
    enabled: !!form.subject_id,
  });

  const { data: importData, isLoading: importLoading, refetch: refetchImport } = useQuery({
    queryKey: ["ec-import-questions", importPage, importSearch, importEducation, importSubject, importType],
    queryFn: async () => {
      const params = { page: importPage, limit: 10 };
      if (importSearch) params.search = importSearch;
      if (importEducation) params.education_level = importEducation;
      if (importSubject) params.subject_id = importSubject;
      if (importType) params.question_type = importType;
      return (await api.get("/admin/question-bank", { params })).data.data;
    },
    enabled: showImportModal,
  });

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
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

  async function saveExam(publish = false) {
    if (!form.title.trim()) { toast.error("শিরোনাম দিন"); return; }
    if (!form.education_level) { toast.error("Education Level নির্বাচন করুন"); return; }
    if (!form.subject_id) { toast.error("Subject নির্বাচন করুন"); return; }
    if (importedQuestions.length === 0) { toast.error("কমপক্ষে ১টি প্রশ্ন যোগ করুন"); return; }

    setSaving(true);
    try {
      // Create exam first
      const payload = {
        title: form.title.trim(),
        description: form.description || null,
        class_id: form.subject_id, // for now use subject_id as class_id (matching dynamicExam logic)
        group_id: null,
        subject_id: form.subject_id,
        part_id: null,
        chapter_id: form.chapter_id || null,
        content_category: "normal_practice",
        duration: Number(form.duration),
        question_count: importedQuestions.length,
        max_attempts: Number(form.max_attempts),
        exam_type: form.exam_type,
        result_policy: form.result_policy,
        status: publish ? "published" : "draft",
      };

      // Insert exam directly into exams table
      const examPayload = {
        title: form.title.trim(),
        description: form.description || null,
        class_id: form.subject_id,
        subject_id: form.subject_id,
        chapter_id: form.chapter_id || null,
        content_category: "normal_practice",
        duration: Number(form.duration),
        total_questions: importedQuestions.length,
        total_marks: importedQuestions.reduce((s, q) => s + Number(q.marks || 1), 0),
        negative_marking: 0,
        max_attempts: Number(form.max_attempts),
        exam_type: form.exam_type,
        result_policy: form.result_policy,
        status: publish ? "published" : "draft",
      };

      // Use dynamic exam endpoint
      const createRes = await api.post("/admin/exams/dynamic", {
        ...examPayload,
        question_count: importedQuestions.length,
        filters: {},
      });

      // Now we get exam id, but questions aren't linked properly
      // Instead, use custom exam route (it stores imported questions snapshot)
      // For now, let's use custom_exams table approach

      toast.success(publish ? "Exam প্রকাশিত হয়েছে!" : "Exam draft সেভ হয়েছে!");
      router.push("/admin/exams");
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  // Simple save — insert to custom_exams + custom_exam_questions_v2
  async function saveExamFinal(publish = false) {
    if (!form.title.trim()) { toast.error("শিরোনাম দিন"); return; }
    if (!form.education_level) { toast.error("Education Level নির্বাচন করুন"); return; }
    if (!form.subject_id) { toast.error("Subject নির্বাচন করুন"); return; }
    if (importedQuestions.length === 0) { toast.error("কমপক্ষে ১টি প্রশ্ন যোগ করুন"); return; }

    setSaving(true);
    try {
      // Create via admin exam endpoint with question snapshots
      const payload = {
        title: form.title.trim(),
        description: form.description || null,
        class_id: form.subject_id,
        group_id: null,
        subject_id: form.subject_id,
        part_id: null,
        chapter_id: form.chapter_id || null,
        content_category: "normal_practice",
        duration: Number(form.duration),
        question_count: importedQuestions.length,
        max_attempts: Number(form.max_attempts),
        exam_type: form.exam_type,
        result_policy: form.result_policy,
        status: publish ? "published" : "draft",
        question_ids: importedQuestions.map((q) => q.id),
      };

      const res = await api.post("/admin/exams/from-question-bank", payload);
      toast.success(publish ? "Exam প্রকাশিত হয়েছে!" : "Exam draft সেভ হয়েছে!");
      router.push(`/admin/exams/${res.data.data.id}/edit`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const importSelectedCount = Object.keys(importSelected).filter((k) => importSelected[k]).length;

  return (
    <AdminLayout title="নতুন Exam তৈরি" subtitle="Filter chain + Question Import — একই page-এ">
      <Link href="/admin/exams" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> সব পরীক্ষা
      </Link>

      <form onSubmit={(e) => { e.preventDefault(); saveExamFinal(false); }} className="space-y-4 max-w-4xl">
        {/* Basic Info */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-primary" /> মূল তথ্য
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">শিরোনাম *</label>
              <input type="text" required value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="যেমন: HSC Physics Full Test" className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">বর্ণনা</label>
              <textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={2} className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          </div>
        </div>

        {/* Filter Chain */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Category Filter Chain</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Education Level *</label>
              <select required value={form.education_level} onChange={(e) => update("education_level", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">নির্বাচন করুন</option>
                {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Subject *</label>
              <select required value={form.subject_id} onChange={(e) => { update("subject_id", e.target.value); update("chapter_id", ""); }} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">নির্বাচন করুন</option>
                {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Paper</label>
              <select value={form.paper} onChange={(e) => update("paper", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Full Subject</option>
                {PAPERS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">Chapter</label>
              <select value={form.chapter_id} onChange={(e) => update("chapter_id", e.target.value)} disabled={!form.subject_id} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm disabled:opacity-50">
                <option value="">Full Subject (সব chapter)</option>
                {chapters?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Group</label>
              <input type="text" value={form.group_name} onChange={(e) => update("group_name", e.target.value)} placeholder="Science / Humanities" className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          </div>
        </div>

        {/* Import Questions */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2">
              <Database size={18} className="text-primary" />
              প্রশ্ন ({importedQuestions.length})
            </h3>
            <button type="button" onClick={() => { setShowImportModal(true); setImportSelected({}); setImportPage(1); }} className="h-10 px-4 rounded-input bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center gap-2">
              <Plus size={14} /> Question Bank থেকে Import
            </button>
          </div>
          {importedQuestions.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-800 rounded-xl">
              <Database size={40} className="mx-auto text-textsecondary mb-2" />
              <div className="text-sm text-textsecondary">এখনো কোনো প্রশ্ন Import করা হয়নি</div>
              <div className="text-xs text-textsecondary mt-1">উপরের বাটনে ক্লিক করে Question Bank থেকে প্রশ্ন যোগ করুন</div>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {importedQuestions.map((q, idx) => (
                <div key={q.id} className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium line-clamp-2">{q.question_text}</div>
                    <div className="flex flex-wrap gap-1.5 text-[10px] mt-1">
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">{q.education_level}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary font-bold">{TYPE_LABELS[q.question_type]}</span>
                      <span className="px-1.5 py-0.5 rounded bg-warning/10 text-warning font-bold">{q.marks} marks</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => removeQuestion(q.id)} className="p-1.5 rounded-lg hover:bg-danger/10 text-danger shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Exam Settings */}
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4">Exam Settings</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">সময় (মিনিট)</label>
              <input type="number" value={form.duration} onChange={(e) => update("duration", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Max Attempts</label>
              <input type="number" value={form.max_attempts} onChange={(e) => update("max_attempts", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">ধরন</label>
              <select value={form.exam_type} onChange={(e) => update("exam_type", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="normal">সাধারণ</option>
                <option value="live">লাইভ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Result Policy</label>
              <select value={form.result_policy} onChange={(e) => update("result_policy", e.target.value)} className="w-full h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="immediate">তাৎক্ষণিক</option>
                <option value="after_end">শেষের পর</option>
                <option value="manual">ম্যানুয়াল</option>
              </select>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pb-10">
          <Link href="/admin/exams" className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2">
            <ArrowLeft size={16} /> বাতিল
          </Link>
          <button type="button" onClick={() => saveExamFinal(false)} disabled={saving} className="h-11 px-6 rounded-input bg-secondary text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Draft সেভ করুন
          </button>
          <button type="button" onClick={() => saveExamFinal(true)} disabled={saving} className="h-11 px-6 rounded-input bg-gradient-to-r from-success to-primary text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60 shadow-lg shadow-success/30">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Publish করুন
          </button>
        </div>
      </form>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-[90] flex items-end lg:items-center justify-center bg-black/50 p-0 lg:p-4">
          <div className="bg-white dark:bg-darksurface rounded-t-3xl lg:rounded-[24px] w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">Question Bank থেকে Import</h3>
                <p className="text-xs text-textsecondary mt-0.5">প্রশ্ন সিলেক্ট করুন</p>
              </div>
              <button onClick={() => setShowImportModal(false)} className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                <X size={16} />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700">
              <div className="flex gap-2 mb-3">
                <div className="flex-1 relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
                  <input type="text" placeholder="প্রশ্ন খুঁজুন..." value={importSearch}
                    onChange={(e) => { setImportSearch(e.target.value); setImportPage(1); }}
                    className="w-full h-10 pl-9 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <button onClick={() => setImportShowFilters(!importShowFilters)} className={`h-10 px-3 rounded-input border text-xs font-medium flex items-center gap-1.5 ${importShowFilters ? "bg-primary text-white border-primary" : "bg-white dark:bg-darksurface border-slate-200 dark:border-slate-700"}`}>
                  <Filter size={14} /> ফিল্টার
                </button>
              </div>
              {importShowFilters && (
                <div className="grid grid-cols-3 gap-2">
                  <select value={importEducation} onChange={(e) => { setImportEducation(e.target.value); setImportPage(1); }} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                    <option value="">সব Education</option>
                    {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <select value={importSubject} onChange={(e) => { setImportSubject(e.target.value); setImportPage(1); }} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                    <option value="">সব Subject</option>
                    {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select value={importType} onChange={(e) => { setImportType(e.target.value); setImportPage(1); }} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                    <option value="">সব Type</option>
                    {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              )}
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
                <div className="text-center py-10 text-textsecondary text-sm">কোনো প্রশ্ন পাওয়া যায়নি</div>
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
    </AdminLayout>
  );
}
