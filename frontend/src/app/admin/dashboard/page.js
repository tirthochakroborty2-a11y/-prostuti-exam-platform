"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Users, BookOpen, FileText, TrendingUp, CheckCircle2,
  AlertCircle, Loader2, ShieldCheck, Radio, ChevronRight,
  UserCheck, Ban, FilePlus, Award,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";

export default function AdminDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => (await api.get("/admin/dashboard")).data.data,
  });

  if (isLoading) {
    return (
      <AdminLayout title="ড্যাশবোর্ড">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout title="ড্যাশবোর্ড">
        <div className="bg-danger/10 text-danger p-4 rounded-xl">
          ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে
        </div>
      </AdminLayout>
    );
  }

  const stats = [
    {
      label: "মোট ইউজার",
      value: data.total_users,
      icon: Users,
      gradient: "from-primary to-secondary",
      sub: `${data.new_users_this_week} নতুন এই সপ্তাহে`,
      href: "/admin/users",
      iconBg: "bg-primary/10",
      iconColor: "text-primary",
    },
    {
      label: "মোট পরীক্ষা",
      value: data.total_exams,
      icon: BookOpen,
      gradient: "from-secondary to-accent",
      sub: `${data.published_exams} প্রকাশিত · ${data.draft_exams} ড্রাফট`,
      href: "/admin/exams",
      iconBg: "bg-secondary/10",
      iconColor: "text-secondary",
    },
    {
      label: "মোট সাবমিশন",
      value: data.total_submissions,
      icon: FileText,
      gradient: "from-accent to-primary",
      sub: `গড় স্কোর ${data.average_score}`,
      href: "/admin/users",
      iconBg: "bg-accent/10",
      iconColor: "text-accent",
    },
    {
      label: "সক্রিয় ইউজার",
      value: data.active_users,
      icon: CheckCircle2,
      gradient: "from-success to-primary",
      sub: `${data.blocked_users} ব্লকড · ${data.unverified_users || 0} আনভেরিফাইড`,
      href: "/admin/users?status=active",
      iconBg: "bg-success/10",
      iconColor: "text-success",
    },
  ];

  const quickActions = [
    {
      label: "ইউজার ম্যানেজ",
      sub: "সব ইউজার দেখুন",
      href: "/admin/users",
      icon: Users,
      gradient: "from-primary to-secondary",
    },
    {
      label: "পরীক্ষা তৈরি",
      sub: "নতুন পরীক্ষা বানান",
      href: "/admin/exams/create",
      icon: BookOpen,
      gradient: "from-secondary to-accent",
    },
    {
      label: "প্রশ্ন যোগ করুন",
      sub: "Single বা Bulk",
      href: "/admin/questions/create",
      icon: FilePlus,
      gradient: "from-accent to-primary",
    },
    {
      label: "ফিল্টার ম্যানেজ",
      sub: "Class · Group · Subject",
      href: "/admin/filters",
      icon: Award,
      gradient: "from-success to-primary",
    },
  ];

  return (
    <AdminLayout title="ড্যাশবোর্ড" subtitle="প্ল্যাটফর্মের সারসংক্ষেপ">
      {/* Main Stats — Clickable Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="group bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700 hover:border-primary/40 hover:shadow-lg transition-all cursor-pointer relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${s.gradient}`} />
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.gradient} text-white flex items-center justify-center shadow-md`}
                >
                  <Icon size={20} />
                </div>
                <ChevronRight
                  size={16}
                  className="text-textsecondary group-hover:text-primary group-hover:translate-x-1 transition-all"
                />
              </div>
              <div className="text-3xl font-bold text-textprimary dark:text-darktext">
                {s.value}
              </div>
              <div className="text-sm font-medium text-textprimary dark:text-darktext mt-1">
                {s.label}
              </div>
              <div className="text-xs text-textsecondary mt-1">{s.sub}</div>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-[11px] font-bold text-primary group-hover:underline">
                সব দেখুন →
              </div>
            </Link>
          );
        })}
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Link
          href="/admin/users?status=active"
          className="group bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-success/40 transition flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center shrink-0">
            <UserCheck size={18} className="text-success" />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold text-success">{data.active_users}</div>
            <div className="text-[11px] text-textsecondary truncate">সক্রিয় ইউজার</div>
          </div>
        </Link>
        <Link
          href="/admin/users?status=blocked"
          className="group bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-danger/40 transition flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-danger/10 flex items-center justify-center shrink-0">
            <Ban size={18} className="text-danger" />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold text-danger">{data.blocked_users}</div>
            <div className="text-[11px] text-textsecondary truncate">ব্লকড ইউজার</div>
          </div>
        </Link>
        <Link
          href="/admin/exams?status=published"
          className="group bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-primary/40 transition flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} className="text-primary" />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold text-primary">{data.published_exams}</div>
            <div className="text-[11px] text-textsecondary truncate">প্রকাশিত পরীক্ষা</div>
          </div>
        </Link>
        <Link
          href="/admin/exams?status=draft"
          className="group bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-warning/40 transition flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center shrink-0">
            <FileText size={18} className="text-warning" />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold text-warning">{data.draft_exams}</div>
            <div className="text-[11px] text-textsecondary truncate">ড্রাফট পরীক্ষা</div>
          </div>
        </Link>
      </div>

      {/* Quick Actions */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-textprimary dark:text-darktext flex items-center gap-2">
            <TrendingUp size={18} className="text-primary" />
            দ্রুত অ্যাকশন
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((a) => {
            const Icon = a.icon;
            return (
              <Link
                key={a.href}
                href={a.href}
                className="group bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-primary/40 hover:shadow-lg transition-all"
              >
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${a.gradient} text-white flex items-center justify-center mb-3 shadow-md`}>
                  <Icon size={20} />
                </div>
                <div className="text-sm font-bold text-textprimary dark:text-darktext group-hover:text-primary transition">
                  {a.label}
                </div>
                <div className="text-[11px] text-textsecondary mt-0.5">{a.sub}</div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Platform Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <AlertCircle size={18} className="text-warning" />
            প্ল্যাটফর্ম স্ট্যাটাস
          </h3>
          <div className="space-y-3">
            <Link href="/admin/exams?status=published" className="flex items-center justify-between text-sm hover:bg-slate-50 dark:hover:bg-slate-800 p-2 -m-2 rounded-lg transition">
              <span className="text-textsecondary">প্রকাশিত পরীক্ষা</span>
              <span className="font-bold text-success">{data.published_exams}</span>
            </Link>
            <Link href="/admin/exams?status=draft" className="flex items-center justify-between text-sm hover:bg-slate-50 dark:hover:bg-slate-800 p-2 -m-2 rounded-lg transition">
              <span className="text-textsecondary">ড্রাফট পরীক্ষা</span>
              <span className="font-bold text-warning">{data.draft_exams}</span>
            </Link>
            <Link href="/admin/users?status=active" className="flex items-center justify-between text-sm hover:bg-slate-50 dark:hover:bg-slate-800 p-2 -m-2 rounded-lg transition">
              <span className="text-textsecondary">সক্রিয় ইউজার</span>
              <span className="font-bold text-success">{data.active_users}</span>
            </Link>
            <Link href="/admin/users?status=blocked" className="flex items-center justify-between text-sm hover:bg-slate-50 dark:hover:bg-slate-800 p-2 -m-2 rounded-lg transition">
              <span className="text-textsecondary">ব্লকড ইউজার</span>
              <span className="font-bold text-danger">{data.blocked_users}</span>
            </Link>
          </div>
          <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-2 text-xs text-primary font-medium">
            <ShieldCheck size={14} />
            সিস্টেম সচল — সব সার্ভিস正常工作
          </div>
        </div>

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Radio size={18} className="text-danger" />
            গুরুত্বপূর্ণ লিংক
          </h3>
          <div className="space-y-2">
            <Link href="/admin/users" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/5 transition">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-primary" />
                <span className="text-sm font-medium">সব ইউজার</span>
              </div>
              <ChevronRight size={14} className="text-textsecondary" />
            </Link>
            <Link href="/admin/exams" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/5 transition">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-secondary" />
                <span className="text-sm font-medium">সব পরীক্ষা</span>
              </div>
              <ChevronRight size={14} className="text-textsecondary" />
            </Link>
            <Link href="/admin/questions" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/5 transition">
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-accent" />
                <span className="text-sm font-medium">প্রশ্ন ব্যাংক</span>
              </div>
              <ChevronRight size={14} className="text-textsecondary" />
            </Link>
            <Link href="/admin/filters" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/5 transition">
              <div className="flex items-center gap-2">
                <Award size={16} className="text-success" />
                <span className="text-sm font-medium">ফিল্টার ম্যানেজমেন্ট</span>
              </div>
              <ChevronRight size={14} className="text-textsecondary" />
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
