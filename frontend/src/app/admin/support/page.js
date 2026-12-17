"use client";
import { Headphones, MessageSquare, Clock } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";

export default function AdminSupportPage() {
  return (
    <AdminLayout title="সাপোর্ট ম্যানেজমেন্ট" subtitle="ইউজারদের সাহায্য অনুরোধ">
      <div className="bg-white dark:bg-darksurface rounded-card p-10 text-center shadow-card border border-slate-100 dark:border-slate-700">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Headphones size={36} className="text-primary" />
        </div>
        <h3 className="text-lg font-bold text-textprimary dark:text-darktext mb-2">
          সাপোর্ট টিকেট সিস্টেম শীঘ্রই আসছে
        </h3>
        <p className="text-sm text-textsecondary max-w-md mx-auto leading-relaxed mb-4">
          ইউজাররা সাপোর্ট টিকেট পাঠাতে পারবেন। অ্যাডমিন সব টিকেট দেখতে ও রিপ্লাই দিতে পারবেন।
        </p>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium">
          <Clock size={14} /> Coming soon
        </div>
      </div>
    </AdminLayout>
  );
}
