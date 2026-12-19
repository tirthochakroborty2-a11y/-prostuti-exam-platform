"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search, UserX, UserCheck, Trash2, Loader2, ChevronLeft, ChevronRight, Eye, X,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

function UsersContent() {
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
    queryKey: ["admin-users", page, search, statusFilter],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      return (await api.get("/admin/users", { params })).data.data;
    },
  });

  const blockMutation = useMutation({
    mutationFn: (id) => api.put(`/admin/users/${id}/block`),
    onSuccess: () => { toast.success("User ব্লক"); qc.invalidateQueries(["admin-users"]); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const unblockMutation = useMutation({
    mutationFn: (id) => api.put(`/admin/users/${id}/unblock`),
    onSuccess: () => { toast.success("User আনব্লক"); qc.invalidateQueries(["admin-users"]); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/users/${id}`),
    onSuccess: () => { toast.success("User ডিলিট"); qc.invalidateQueries(["admin-users"]); setConfirmDelete(null); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <AdminLayout title="ইউজার ম্যানেজমেন্ট" subtitle={`মোট ${data?.pagination?.total || 0} জন`}>
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
            <input
              type="text"
              placeholder="নাম বা ইমেইল খুঁজুন..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full h-11 pl-10 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none"
            >
              <option value="">সব স্ট্যাটাস</option>
              <option value="active">সক্রিয়</option>
              <option value="blocked">ব্লকড</option>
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
        </div>
      </div>

      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="animate-spin text-primary" size={28} />
          </div>
        ) : data?.users?.length === 0 ? (
          <div className="p-10 text-center text-textsecondary">কোনো user পাওয়া যায়নি</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">ইউজার</th>
                  <th className="text-left px-4 py-3 font-semibold">রোল</th>
                  <th className="text-left px-4 py-3 font-semibold">পরীক্ষা</th>
                  <th className="text-left px-4 py-3 font-semibold">স্কোর</th>
                  <th className="text-left px-4 py-3 font-semibold">স্ট্যাটাস</th>
                  <th className="text-right px-4 py-3 font-semibold">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 group">
                        <div className="w-9 h-9 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center overflow-hidden">
                          {u.avatar ? <img src={u.avatar} alt="" className="w-full h-full object-cover" /> : u.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-textprimary dark:text-darktext group-hover:text-primary transition">{u.name}</div>
                          <div className="text-xs text-textsecondary">{u.email}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        u.role === "super_admin" ? "bg-accent/10 text-accent" :
                        u.role === "admin" ? "bg-primary/10 text-primary" :
                        "bg-slate-100 dark:bg-slate-700 text-textsecondary"
                      }`}>
                        {u.role === "super_admin" ? "সুপার অ্যাডমিন" : u.role === "admin" ? "অ্যাডমিন" : "ইউজার"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-medium">{u.exam_count}</td>
                    <td className="px-4 py-3 text-center font-bold text-primary">{u.total_score}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className={`px-2 py-1 rounded text-xs font-medium w-fit ${
                          u.status === "active" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
                        }`}>
                          {u.status === "active" ? "সক্রিয়" : "ব্লকড"}
                        </span>
                        <span className={`px-2 py-1 rounded text-[10px] font-medium w-fit ${
                          u.is_verified ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" : "bg-warning/10 text-warning"
                        }`}>
                          {u.is_verified ? "✓ ভেরিফাইড" : "✗ আনভেরিফাইড"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/admin/users/${u.id}`} className="p-2 rounded-lg hover:bg-primary/10 text-primary" title="বিস্তারিত">
                          <Eye size={16} />
                        </Link>
                        {u.status === "active" ? (
                          <button onClick={() => blockMutation.mutate(u.id)} disabled={blockMutation.isLoading || u.role === "super_admin"} className="p-2 rounded-lg hover:bg-danger/10 text-danger disabled:opacity-30" title="ব্লক">
                            <UserX size={16} />
                          </button>
                        ) : (
                          <button onClick={() => unblockMutation.mutate(u.id)} disabled={unblockMutation.isLoading} className="p-2 rounded-lg hover:bg-success/10 text-success disabled:opacity-30" title="আনব্লক">
                            <UserCheck size={16} />
                          </button>
                        )}
                        <button onClick={() => setConfirmDelete(u)} disabled={u.role === "super_admin"} className="p-2 rounded-lg hover:bg-danger/10 text-danger disabled:opacity-30" title="ডিলিট">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
            <h3 className="text-lg font-bold text-center mb-2">ইউজার ডিলিট করবেন?</h3>
            <p className="text-sm text-textsecondary text-center mb-5 leading-relaxed">
              <strong>{confirmDelete.name}</strong> ({confirmDelete.email}) স্থায়ীভাবে ডিলিট হবে।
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

export default function AdminUsersPage() {
  return (
    <Suspense fallback={
      <AdminLayout title="লোড হচ্ছে...">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    }>
      <UsersContent />
    </Suspense>
  );
}
