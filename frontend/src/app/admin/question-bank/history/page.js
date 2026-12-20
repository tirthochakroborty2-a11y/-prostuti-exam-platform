"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Loader2, History, FileText } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import { formatDateTime } from "@/lib/utils";

export default function ImportHistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["import-history"],
    queryFn: async () => (await api.get("/admin/bulk-import/history")).data.data,
  });

  return (
    <AdminLayout title="Import History" subtitle="Bulk import-এর ইতিহাস">
      <Link href="/admin/question-bank" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> Question Bank
      </Link>

      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-primary" size={28} /></div>
        ) : !data?.length ? (
          <div className="p-10 text-center">
            <History size={48} className="mx-auto text-textsecondary mb-3" />
            <p className="text-textsecondary">কোনো import history নেই</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.map((b) => (
              <div key={b.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm">{b.batch_code}</div>
                    <div className="text-xs text-textsecondary mt-1">
                      {b.import_method} {b.filename ? `· ${b.filename}` : ""} · {formatDateTime(b.created_at)}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                    b.status === "completed" ? "bg-success/10 text-success" :
                    b.status === "partial" ? "bg-warning/10 text-warning" :
                    "bg-danger/10 text-danger"
                  }`}>
                    {b.status}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3 text-xs">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-center">
                    <div className="font-bold">{b.total_questions}</div>
                    <div className="text-[10px] text-textsecondary">মোট</div>
                  </div>
                  <div className="p-2 rounded-lg bg-success/10 text-center">
                    <div className="font-bold text-success">{b.valid_questions}</div>
                    <div className="text-[10px] text-success">সফল</div>
                  </div>
                  <div className="p-2 rounded-lg bg-danger/10 text-center">
                    <div className="font-bold text-danger">{b.error_questions}</div>
                    <div className="text-[10px] text-danger">ভুল</div>
                  </div>
                  <div className="p-2 rounded-lg bg-warning/10 text-center">
                    <div className="font-bold text-warning">{b.duplicate_questions}</div>
                    <div className="text-[10px] text-warning">ডুপ্লিকেট</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
