"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Search, Edit2, Trash2, Eye, EyeOff, Loader2, ChevronLeft, ChevronRight, Radio, X,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage, formatDate } from "@/lib/utils";

const statusColors = {
  draft: "bg-warning/10 text-warning",
  published: "bg-success/10 text-success",
  archived: "bg-slate-100 dark:bg-slate-700 text-textsecondary",
};
const statusLabels = {
  draft: "ড্রাফট",
  published: "প্রকাশিত",
  archived: "আর্কাইভ",
};

function AdminExamsContent() {
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    const s = searchParams.get("status");
    if (s) setStatusFilter(s);
  }, [searchParams]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-exams", page, search, statusFilter],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      return (await api.get("/admin/exams", { params })).data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/exams/${id}`),
    onSuccess: () => { toast.success("পরীক্ষা ডিলিট সফল"); qc.invalidateQueries(["admin-exams"]); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, status }) => api.put(`/admin/exams/${id}`, { status }),
    onSuccess: () => { toast.success("স্ট্যাটাস আপডেট সফল"); qc.invalidateQueries(["admin-exams"]); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <AdminLayout title="পরীক্ষা ম্যানেজমেন্ট" subtitle={`মোট ${data?.pagination?.total || 0}টি`}>
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
            <input
              type="text"
              placeholder="পরীক্ষার নাম খুঁজুন..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-11 pl-10 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">সব স্ট্যাটাস</option>
              <option value="draft">ড্রাফট</option>
              <option value="published">প্রকাশিত</option>
              <option value="archived">আর্কাইভ</option>
            </select>
            {statusFilter && (
              <button
                onClick={() => { setStatusFilter(""); setPage(1); }}
                className="h-11 px-3 rounded-input bg-danger/10 text-danger text-sm flex items-center gap-1.5"
              >
                <X size={14} /> ক্লিয়ার
              </button>
            )}
          </div>
          <Link
            href="/admin/exams/create"
            className="h-11 px-4 rounded-input bg-primary text-white font-medium text-sm flex items-center justify-center gap-2"
          >
            <Plus size={16} /> নতুন পরীক্ষা
          </Link>
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : data?.exams?.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-4xl mb-3">📝</div>
            <p className="text-textsecondary mb-3">কোনো পরীক্ষা নেই</p>
            <Link href="/admin/exams/create" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium">
              <Plus size={14} /> প্রথম পরীক্ষা তৈরি করুন
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.exams.map((e) => (
              <div key={e.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <h3 className="font-bold text-textprimary dark:text-darktext">{e.title}</h3>
                      {e.exam_type === "live" && (
                        <span className="px-2 py-0.5 rounded-full bg-danger text-white text-[10px] font-bold flex items-center gap-1">
                          <Radio size={9} /> লাইভ
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusColors[e.status]}`}>
                        {statusLabels[e.status]}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">{e.classes?.name}</span>
                      {e.groups?.name && <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary font-medium">{e.groups.name}</span>}
                      <span className="px-2 py-0.5 rounded bg-accent/10 text-accent font-medium">{e.subjects?.name}</span>
                      {e.subject_parts?.name && <span className="px-2 py-0.5 rounded bg-warning/10 text-warning font-medium">{e.subject_parts.name}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-textsecondary">
                      <span>{e.total_questions} প্রশ্ন</span>
                      <span>{e.duration} মি.</span>
                      <span>{e.total_marks} নম্বর</span>
                      <span>{formatDate(e.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {e.status !== "published" ? (
                      <button onClick={() => publishMutation.mutate({ id: e.id, status: "published" })} className="p-2 rounded-lg hover:bg-success/10 text-success" title="প্রকাশ করুন">
                        <Eye size={16} />
                      </button>
                    ) : (
                      <button onClick={() => publishMutation.mutate({ id: e.id, status: "draft" })} className="p-2 rounded-lg hover:bg-warning/10 text-warning" title="ড্রাফটে ফেরত">
                        <EyeOff size={16} />
                      </button>
                    )}
                    <Link href={`/admin/exams/${e.id}/edit`} className="p-2 rounded-lg hover:bg-primary/10 text-primary" title="এডিট">
                      <Edit2 size={16} />
                    </Link>
                    <button onClick={() => setConfirmDelete(e)} className="p-2 rounded-lg hover:bg-danger/10 text-danger" title="ডিলিট">
                      <Trash2 size={16} />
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
              <button onClick={() => setPage(page - 1)} disabled={page <= 1} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40">
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => setPage(page + 1)} disabled={page >= data.pagination.total_pages} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40">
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
            <h3 className="text-lg font-bold text-center mb-2">পরীক্ষা ডিলিট করবেন?</h3>
            <p className="text-sm text-textsecondary text-center mb-5 leading-relaxed">
              <strong>{confirmDelete.title}</strong> এবং এর সব attempt ও result ডিলিট হবে।
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-medium">বাতিল</button>
              <button onClick={() => deleteMutation.mutate(confirmDelete.id)} disabled={deleteMutation.isLoading} className="flex-1 h-11 rounded-xl bg-danger text-white text-sm font-semibold disabled:opacity-60">
                {deleteMutation.isLoading ? "ডিলিট হচ্ছে..." : "ডিলিট করুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export default function AdminExamsPage() {
  return (
    <Suspense fallback={
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    }>
      <AdminExamsContent />
    </Suspense>
  );
}
