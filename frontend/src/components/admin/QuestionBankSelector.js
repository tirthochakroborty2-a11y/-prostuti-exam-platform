"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, Filter, X, CheckCircle2, Eye, EyeOff, Plus } from "lucide-react";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const EDUCATION_LEVELS = ["HSC", "SSC", "Class 9", "Class 8", "Admission", "Job"];
const TYPE_LABELS = { mcq: "MCQ", cq: "CQ", short: "Short", written: "Written", true_false: "True/False", fill_blanks: "Fill Blanks" };

export default function QuestionBankSelector({ examId, onImported, onClose }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [education, setEducation] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selected, setSelected] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState(null);

  const { data: subjects } = useQuery({
    queryKey: ["eqi-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["qb-for-exam", page, search, education, subjectId, typeFilter],
    queryFn: async () => {
      const params = { page, limit: 12 };
      if (search) params.search = search;
      if (education) params.education_level = education;
      if (subjectId) params.subject_id = subjectId;
      if (typeFilter) params.question_type = typeFilter;
      return (await api.get("/admin/question-bank", { params })).data.data;
    },
  });

  const selectedIds = Object.keys(selected).filter((k) => selected[k]);
  const selectedCount = selectedIds.length;

  function toggleSelect(id) { setSelected((p) => ({ ...p, [id]: !p[id] })); }
  function selectPage() {
    setSelected((p) => {
      const n = { ...p };
      (data?.questions || []).forEach((q) => { n[q.id] = true; });
      return n;
    });
  }
  function clearSelection() { setSelected({}); }

  async function handleImport() {
    if (selectedCount === 0) { toast.error("কমপক্ষে ১টি প্রশ্ন নির্বাচন করুন"); return; }
    setImporting(true);
    try {
      const res = await api.post(`/admin/exams/${examId}/import-questions`, {
        question_ids: selectedIds,
      });
      toast.success(res.data.message || "প্রশ্ন import সফল!");
      onImported?.();
      setSelected({});
      onClose?.();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end lg:items-center justify-center bg-black/50 p-0 lg:p-4">
      <div className="bg-white dark:bg-darksurface rounded-t-3xl lg:rounded-[24px] w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-textprimary dark:text-darktext">Question Bank থেকে Import</h3>
            <p className="text-xs text-textsecondary mt-0.5">Exam-এ প্রশ্ন যোগ করুন</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex gap-2 mb-3">
            <div className="flex-1 relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
              <input type="text" placeholder="প্রশ্ন খুঁজুন..." value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full h-10 pl-9 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <button onClick={() => setShowFilters(!showFilters)} className={`h-10 px-3 rounded-input border text-xs font-medium flex items-center gap-1.5 ${showFilters ? "bg-primary text-white border-primary" : "bg-white dark:bg-darksurface border-slate-200 dark:border-slate-700"}`}>
              <Filter size={14} /> ফিল্টার
            </button>
          </div>
          {showFilters && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <select value={education} onChange={(e) => { setEducation(e.target.value); setPage(1); }} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                <option value="">সব Education</option>
                {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setPage(1); }} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                <option value="">সব Subject</option>
                {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                <option value="">সব Type</option>
                {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          )}
        </div>

        <div className="px-5 py-2 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <button onClick={selectPage} className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary font-bold">এই পেজের সব</button>
            {selectedCount > 0 && (
              <button onClick={clearSelection} className="px-3 py-1.5 rounded-lg bg-danger/10 text-danger font-bold">ক্লিয়ার ({selectedCount})</button>
            )}
          </div>
          <div className="font-bold text-primary">নির্বাচিত: {selectedCount}</div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" size={28} /></div>
          ) : data?.questions?.length === 0 ? (
            <div className="text-center py-10 text-textsecondary text-sm">কোনো প্রশ্ন পাওয়া যায়নি</div>
          ) : (
            <div className="space-y-2">
              {data.questions.map((q) => {
                const isSelected = selected[q.id];
                return (
                  <div key={q.id} onClick={() => toggleSelect(q.id)} className={`p-3 rounded-xl border-2 cursor-pointer transition ${isSelected ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 ${isSelected ? "bg-primary border-primary" : "border-slate-300 dark:border-slate-600"}`}>
                        {isSelected && <CheckCircle2 size={14} className="text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium line-clamp-2 mb-2">{q.question_text}</div>
                        <div className="flex flex-wrap gap-1.5 text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-bold">{q.education_level}</span>
                          {q.subjects?.name && <span className="px-1.5 py-0.5 rounded bg-accent/10 text-accent font-bold">{q.subjects.name}</span>}
                          {q.chapters?.name && <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 font-bold">{q.chapters.name}</span>}
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary font-bold">{TYPE_LABELS[q.question_type]}</span>
                          <span className="px-1.5 py-0.5 rounded bg-warning/10 text-warning font-bold">{q.marks} marks</span>
                        </div>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); setPreview(q); }} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-textsecondary shrink-0">
                        <Eye size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {data?.pagination && data.pagination.total_pages > 1 && (
            <div className="flex items-center justify-between mt-4 text-sm">
              <button onClick={() => setPage(page - 1)} disabled={page <= 1} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40">পূর্ববর্তী</button>
              <span className="text-textsecondary text-xs">পেজ {data.pagination.page} / {data.pagination.total_pages}</span>
              <button onClick={() => setPage(page + 1)} disabled={page >= data.pagination.total_pages} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40">পরবর্তী</button>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700 flex gap-2">
          <button onClick={onClose} className="flex-1 h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={handleImport} disabled={importing || selectedCount === 0} className="flex-1 h-12 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-50">
            {importing ? <><Loader2 size={16} className="animate-spin" /> Import হচ্ছে...</> : <><Plus size={16} /> {selectedCount}টি Import করুন</>}
          </button>
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4">
          <div className="bg-white dark:bg-darksurface rounded-[24px] max-w-2xl w-full max-h-[80vh] overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold">প্রশ্ন Preview</h3>
              <button onClick={() => setPreview(null)} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center"><X size={16} /></button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 mb-3">
              <div className="text-sm font-medium">{preview.question_text}</div>
            </div>
            {preview.options_json && (
              <div className="space-y-1.5">
                {preview.options_json.map((opt, i) => (
                  <div key={i} className="text-sm p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-[11px] font-bold shrink-0">{String.fromCharCode(65 + i)}</span>
                    {opt}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
