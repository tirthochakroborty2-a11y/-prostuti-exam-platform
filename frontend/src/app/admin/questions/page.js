"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Plus, Search, Edit2, Trash2, Loader2, Upload, ChevronLeft,
  ChevronRight, Filter, X,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const DIFFICULTY_LABELS = {
  easy: "সহজ",
  medium: "মাঝারি",
  hard: "কঠিন",
};
const SOURCE_LABELS = {
  board: "বোর্ড",
  practice: "প্র্যাকটিস",
  chapter: "চ্যাপ্টার",
  model: "মডেল",
  live: "লাইভ",
};
const DIFF_COLORS = {
  easy: "bg-success/10 text-success",
  medium: "bg-warning/10 text-warning",
  hard: "bg-danger/10 text-danger",
};

export default function AdminQuestionsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [sourceType, setSourceType] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: classes } = useQuery({
    queryKey: ["filter-classes"],
    queryFn: async () => (await api.get("/filters/classes")).data.data,
  });

  const { data: subjects } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-questions", page, search, classId, subjectId, difficulty, sourceType],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (classId) params.class_id = classId;
      if (subjectId) params.subject_id = subjectId;
      if (difficulty) params.difficulty = difficulty;
      if (sourceType) params.source_type = sourceType;
      return (await api.get("/admin/questions", { params })).data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/questions/${id}`),
    onSuccess: () => {
      toast.success("প্রশ্ন ডিলিট সফল");
      qc.invalidateQueries(["admin-questions"]);
      setConfirmDelete(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function clearFilters() {
    setSearch("");
    setClassId("");
    setSubjectId("");
    setDifficulty("");
    setSourceType("");
    setPage(1);
  }

  const hasFilters = search || classId || subjectId || difficulty || sourceType;
  const totalCount = data?.pagination?.total || 0;

  return (
    <AdminLayout title="প্রশ্ন ম্যানেজমেন্ট" subtitle={`মোট ${totalCount}টি প্রশ্ন`}>
      {/* Action Bar */}
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
            <input
              type="text"
              placeholder="প্রশ্ন খুঁজুন..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-11 pl-10 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-primary"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`h-11 px-4 rounded-input border text-sm font-medium flex items-center gap-2 transition ${
              showFilters
                ? "bg-primary text-white border-primary"
                : "bg-white dark:bg-darksurface border-slate-200 dark:border-slate-700"
            }`}
          >
            <Filter size={16} /> ফিল্টার
            {hasFilters && <span className="w-2 h-2 rounded-full bg-warning" />}
          </button>
          <Link
            href="/admin/questions/bulk"
            className="h-11 px-4 rounded-input bg-secondary text-white text-sm font-medium flex items-center justify-center gap-2"
          >
            <Upload size={16} /> Bulk Import
          </Link>
          <Link
            href="/admin/questions/create"
            className="h-11 px-4 rounded-input bg-primary text-white text-sm font-medium flex items-center justify-center gap-2"
          >
            <Plus size={16} /> নতুন প্রশ্ন
          </Link>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={classId}
              onChange={(e) => { setClassId(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব ক্লাস</option>
              {classes?.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={subjectId}
              onChange={(e) => { setSubjectId(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব বিষয়</option>
              {subjects?.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              value={difficulty}
              onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব difficulty</option>
              <option value="easy">সহজ</option>
              <option value="medium">মাঝারি</option>
              <option value="hard">কঠিন</option>
            </select>
            <select
              value={sourceType}
              onChange={(e) => { setSourceType(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব source</option>
              <option value="board">বোর্ড</option>
              <option value="practice">প্র্যাকটিস</option>
              <option value="chapter">চ্যাপ্টার</option>
              <option value="model">মডেল</option>
              <option value="live">লাইভ</option>
            </select>
          </div>
        )}

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="mt-3 h-9 px-3 rounded-lg bg-danger/10 text-danger text-xs font-bold flex items-center gap-1.5"
          >
            <X size={14} /> সব ফিল্টার মুছুন
          </button>
        )}
      </div>

      {/* Questions List */}
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : data?.questions?.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-4xl mb-3">❓</div>
            <p className="text-textsecondary mb-3">কোনো প্রশ্ন নেই</p>
            <Link
              href="/admin/questions/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium"
            >
              <Plus size={14} /> প্রথম প্রশ্ন তৈরি করুন
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                    {(page - 1) * 15 + idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-textprimary dark:text-darktext mb-2 leading-relaxed">
                      {q.question_text}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">
                        {q.classes?.name}
                      </span>
                      {q.groups?.name && (
                        <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary text-[10px] font-bold">
                          {q.groups.name}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-accent/10 text-accent text-[10px] font-bold">
                        {q.subjects?.name}
                      </span>
                      {q.chapters?.name && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary text-[10px] font-bold">
                          {q.chapters.name}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${DIFF_COLORS[q.difficulty]}`}>
                        {DIFFICULTY_LABELS[q.difficulty]}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary text-[10px] font-bold">
                        {SOURCE_LABELS[q.source_type]}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {q.options_json.map((opt, i) => {
                        const isCorrect = i === q.correct_answer;
                        return (
                          <div
                            key={i}
                            className={`p-1.5 rounded ${
                              isCorrect
                                ? "bg-success/10 text-success font-medium"
                                : "bg-slate-50 dark:bg-slate-800 text-textsecondary"
                            }`}
                          >
                            {String.fromCharCode(65 + i)}. {opt} {isCorrect && "✓"}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <Link
                      href={`/admin/questions/${q.id}/edit`}
                      className="w-9 h-9 rounded-lg hover:bg-primary/10 text-primary flex items-center justify-center"
                      title="এডিট"
                    >
                      <Edit2 size={15} />
                    </Link>
                    <button
                      onClick={() => setConfirmDelete(q)}
                      className="w-9 h-9 rounded-lg hover:bg-danger/10 text-danger flex items-center justify-center"
                      title="ডিলিট"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {data?.pagination && data.pagination.total_pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-700 text-sm">
            <div className="text-textsecondary">
              পেজ {data.pagination.page} / {data.pagination.total_pages}
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= data.pagination.total_pages}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-darksurface rounded-[24px] p-6 max-w-md w-full shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={26} className="text-danger" />
            </div>
            <h3 className="text-lg font-bold text-center mb-2">প্রশ্ন ডিলিট করবেন?</h3>
            <p className="text-sm text-textsecondary text-center mb-5 leading-relaxed">
              এই প্রশ্ন স্থায়ীভাবে ডিলিট হবে। এই কাজ ফিরিয়ে আনা যাবে না।
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-medium"
              >
                বাতিল
              </button>
              <button
                onClick={() => deleteMutation.mutate(confirmDelete.id)}
                disabled={deleteMutation.isLoading}
                className="flex-1 h-11 rounded-xl bg-danger text-white text-sm font-semibold disabled:opacity-60"
              >
                {deleteMutation.isLoading ? "ডিলিট হচ্ছে..." : "ডিলিট করুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
