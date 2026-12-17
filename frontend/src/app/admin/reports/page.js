"use client";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Flag, CheckCircle2, AlertCircle, XCircle } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";

export default function AdminReportsPage() {
  return (
    <AdminLayout title="রিপোর্ট ম্যানেজমেন্ট" subtitle="ইউজারদের রিপোর্ট ও সমস্যা">
      <div className="bg-white dark:bg-darksurface rounded-card p-10 text-center shadow-card border border-slate-100 dark:border-slate-700">
        <div className="w-20 h-20 rounded-full bg-warning/10 flex items-center justify-center mx-auto mb-4">
          <Flag size={36} className="text-warning" />
        </div>
        <h3 className="text-lg font-bold text-textprimary dark:text-darktext mb-2">
          রিপোর্ট সিস্টেম শীঘ্রই আসছে
        </h3>
        <p className="text-sm text-textsecondary max-w-md mx-auto leading-relaxed">
          ইউজাররা প্রশ্ন বা পরীক্ষা নিয়ে রিপোর্ট করতে পারবেন। এই ফিচারটি শীঘ্রই যোগ করা হবে।
        </p>
      </div>
    </AdminLayout>
  );
}
