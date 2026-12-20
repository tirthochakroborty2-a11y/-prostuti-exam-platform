"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Plus, Search, Edit2, Trash2, CheckCircle2, Eye, Globe, Lock,
  Loader2, Filter, X, FileText, BarChart3,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import Modal from "@/components/common/Modal";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

export default function AdminQuestionBankPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [educationFilter, setEducationFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const { data: stats } = useQuery({
    queryKey: ["question-bank-stats"],
    queryFn: async () => (await api.get("/admin/question-bank/stats")).data.data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["question-bank-list", page, search, educationFilter, typeFilter, statusFilter],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (educationFilter) params.education_level = educationFilter;
      if (typeFilter) params.question_type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      return (await api.get("/admin/question-bank", { params })).data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/question-bank/${id}`),
    onSuccess: () => {
      toast.success("প্রশ্ন ডিলিট সফল");
      qc.invalidateQueries(["question-bank-list"]);
      qc.invalidateQueries(["question-bank-stats"]);
      setConfirmDelete(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, action }) => api.post(`/admin/question-bank/${id}/approve`, { action }),
    onSuccess: (res) => {
      toast.success(res.data.message || "স্ট্যাটাস আপডেট");
      qc.invalidateQueries(["question-bank-list"]);
      qc.invalidateQueries(["question-bank-stats"]);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const statusColors = {
    pending: "bg-warning/10 text-warning",
    approved: "bg-primary/10 text-primary",
    public: "bg-success/10 text-success",
    rejected: "bg-danger/10 text-danger",
  };
  const statusLabels = {
    pending: "পেন্ডিং",
    approved: "অনুমোদিত",
    public: "পাবলিক",
    rejected: "বাতিল",
  };
  const typeLabels = {
    mcq: "MCQ",
    cq: "CQ",
    short: "Short",
    written: "Written",
    true_false: "True/False",
    fill_blanks: "Fill Blanks",
  };

  function clearFilters() {
    setSearch(""); setEducationFilter(""); setTypeFilter(""); setStatusFilter(""); setPage(1);
  }
  const hasFilters = search || educationFilter || typeFilter || statusFilter;

  return (
    <AdminLayout title="Question Bank" subtitle={`মোট ${stats?.total || 0}টি প্রশ্ন`}>
      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">{stats?.total || 0}</div>
          <div className="text-[11px] text-textsecondary">মোট প্রশ্ন</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-2xl font-bold text-primary">{stats?.mcq || 0}</div>
          <div className="text-[11px] text-textsecondary">MCQ</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-2xl font-bold text-secondary">{stats?.cq || 0}</div>
          <div className="text-[11px] text-textsecondary">CQ</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-2xl font-bold text-success">{stats?.public || 0}</div>
          <div className="text-[11px] text-textsecondary">পাবলিক</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-2xl font-bold text-warning">{stats?.pending || 0}</div>
          <div className="text-[11px] text-textsecondary">পেন্ডিং</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="text-2xl font-bold text-accent">{stats?.approved || 0}</div>
          <div className="text-[11px] text-textsecondary">অনুমোদিত</div>
        </div>
      </div>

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
            className={`h-11 px-4 rounded-input border text-sm font-medium flex items-center gap-2 ${showFilters ? "bg-primary text-white border-primary" : "bg-white dark:bg-darksurface border-slate-200 dark:border-slate-700"}`}
          >
            <Filter size={16} /> ফিল্টার
            {hasFilters && <span className="w-2 h-2 rounded-full bg-warning" />}
          </button>
          <Link
            href="/admin/question-bank/history"
            className="h-11 px-4 rounded-input bg-white dark:bg-darksurface border border-slate-200 dark:border-slate-700 text-textprimary dark:text-darktext text-sm font-medium flex items-center justify-center gap-2"
          >
            <FileText size={16} /> History
          </Link>
          <Link
            href="/admin/question-bank/bulk-import"
            className="h-11 px-4 rounded-input bg-secondary text-white text-sm font-medium flex items-center justify-center gap-2"
          >
            <Plus size={16} /> Bulk Import
          </Link>
          <Link
            href="/admin/question-bank/create"
            className="h-11 px-4 rounded-input bg-primary text-white text-sm font-medium flex items-center justify-center gap-2"
          >
            <Plus size={16} /> নতুন প্রশ্ন
          </Link>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={educationFilter} onChange={(e) => { setEducationFilter(e.target.value); setPage(1); }} className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব Education Level</option>
              <option value="HSC">HSC</option>
              <option value="SSC">SSC</option>
              <option value="Class 9">Class 9</option>
              <option value="Class 8">Class 8</option>
              <option value="Admission">Admission</option>
              <option value="Job">Job</option>
            </select>
            <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব Type</option>
              <option value="mcq">MCQ</option>
              <option value="cq">CQ</option>
              <option value="short">Short</option>
              <option value="written">Written</option>
              <option value="true_false">True/False</option>
              <option value="fill_blanks">Fill Blanks</option>
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-10 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="">সব Status</option>
              <option value="pending">পেন্ডিং</option>
              <option value="approved">অনুমোদিত</option>
              <option value="public">পাবলিক</option>
              <option value="rejected">বাতিল</option>
            </select>
          </div>
        )}
        {hasFilters && (
          <button onClick={clearFilters} className="mt-3 h-9 px-3 rounded-lg bg-danger/10 text-danger text-xs font-bold flex items-center gap-1.5">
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
            <FileText size={48} className="mx-auto text-textsecondary mb-3" />
            <p className="text-textsecondary mb-3">কোনো প্রশ্ন নেই</p>
            <Link href="/admin/question-bank/create" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium">
              <Plus size={14} /> প্রথম প্রশ্ন তৈরি করুন
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.questions.map((q, idx) => (
              <div key={q.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                    {(page - 1) * 15 + idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-textprimary dark:text-darktext mb-2 line-clamp-2">
                      {q.question_text}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">{q.education_level}</span>
                      {q.group_name && <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary text-[10px] font-bold">{q.group_name}</span>}
                      {q.subjects?.name && <span className="px-2 py-0.5 rounded bg-accent/10 text-accent text-[10px] font-bold">{q.subjects.name}</span>}
                      {q.paper && <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary text-[10px] font-bold">{q.paper}</span>}
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-textsecondary text-[10px] font-bold">{typeLabels[q.question_type] || q.question_type}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusColors[q.status]}`}>{statusLabels[q.status]}</span>
                    </div>
                    <div className="text-xs text-textsecondary">মার্কস: {q.marks} · নেগেটিভ: {q.negative_marks} · {q.difficulty}</div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <Link href={`/admin/question-bank/edit/${q.id}`} className="w-9 h-9 rounded-lg hover:bg-primary/10 text-primary flex items-center justify-center" title="এডিট">
                      <Edit2 size={15} />
                    </Link>
                    <button onClick={() => statusMutation.mutate({ id: q.id, action: q.status === "public" ? "approve" : "publish" })} disabled={statusMutation.isLoading} className="w-9 h-9 rounded-lg hover:bg-success/10 text-success flex items-center justify-center" title={q.status === "public" ? "Unpublish" : "Publish"}>
                      {q.status === "public" ? <Lock size={15} /> : <Globe size={15} />}
                    </button>
                    <button onClick={() => setConfirmDelete(q)} className="w-9 h-9 rounded-lg hover:bg-danger/10 text-danger flex items-center justify-center" title="ডিলিট">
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
            <div className="text-textsecondary">পেজ {data.pagination.page} / {data.pagination.total_pages}</div>
            <div className="flex gap-1">
              <button onClick={() => setPage(page - 1)} disabled={page <= 1} className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs">Prev</button>
              <button onClick={() => setPage(page + 1)} disabled={page >= data.pagination.total_pages} className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} icon={<Trash2 size={28} />} title="প্রশ্ন ডিলিট করবেন?" subtitle="এই কাজ ফিরিয়ে আনা যাবে না">
        <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-3 mb-4 text-xs text-danger">
          প্রশ্নটি ডিলিট হলে যেসব custom exam-এ import করা আছে সেগুলোতে প্রভাব পড়বে না (snapshot protect করে)।
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(null)} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button onClick={() => deleteMutation.mutate(confirmDelete.id)} disabled={deleteMutation.isLoading} className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold disabled:opacity-60">
            {deleteMutation.isLoading ? "ডিলিট হচ্ছে..." : "ডিলিট করুন"}
          </button>
        </div>
      </Modal>
    </AdminLayout>
  );
}
