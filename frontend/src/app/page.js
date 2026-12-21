"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import PublicShell from "@/components/layout/PublicShell";
import {
  BookOpen, Trophy, Clock, Users, Sparkles, ArrowRight,
  LogIn, UserPlus, Loader2, Target, TrendingUp, Zap,
} from "lucide-react";

export default function PublicHomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      if (user.role === "admin" || user.role === "super_admin") {
        router.replace("/admin/dashboard");
      } else {
        router.replace("/home");
      }
    }
  }, [user, loading, router]);

  if (loading || user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary to-secondary">
        <div className="text-center text-white">
          <Loader2 className="animate-spin mx-auto mb-3" size={40} />
          <p className="text-sm">Redirect হচ্ছে...</p>
        </div>
      </div>
    );
  }

  return (
    <PublicShell>
      {/* Hero */}
      <section className="pt-4 pb-10 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold mb-4">
          <Sparkles size={14} /> HSC · SSC · অ্যাডমিশন প্রস্তুতি
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-textprimary dark:text-darktext mb-4 leading-tight">
          শিখুন, প্র্যাকটিস করুন,<br />
          <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            নিজেকে প্রমাণ করুন
          </span>
        </h1>
        <p className="text-base md:text-lg text-textsecondary max-w-2xl mx-auto mb-6 leading-relaxed">
          বাংলা ভাষায় সেরা অনলাইন পরীক্ষা প্ল্যাটফর্ম। HSC, SSC ও অ্যাডমিশন পরীক্ষার পূর্ণাঙ্গ প্রস্তুতির জন্য প্র্যাকটিস, লাইভ পরীক্ষা, বন্ধুদের সাথে প্রতিযোগিতা এবং বিস্তারিত ফলাফল।
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <Link
            href="/register"
            className="h-12 px-6 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-primary/30 hover:shadow-xl transition"
          >
            <UserPlus size={16} /> বিনামূল্যে শুরু করুন
          </Link>
          <Link
            href="/login"
            className="h-12 px-6 rounded-xl bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-textprimary dark:text-darktext font-bold text-sm flex items-center gap-2 hover:border-primary/40 transition"
          >
            <LogIn size={16} /> লগইন করুন
          </Link>
        </div>
        <div className="text-xs text-textsecondary">
          ✓ বিনামূল্যে ✓ কোনো ক্রেডিট কার্ড লাগবে না ✓ বাংলা ভাষায়
        </div>
      </section>

      {/* Features */}
      <section className="py-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl md:text-3xl font-extrabold text-textprimary dark:text-darktext mb-2">
            কী কী সুবিধা পাবেন?
          </h2>
          <p className="text-sm text-textsecondary">সবকিছু এক জায়গায়</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { icon: BookOpen, title: "রেডি-মেড পরীক্ষা", desc: "Admin-এর তৈরি HSC, SSC, Admission পরীক্ষা দিয়ে নিজেকে যাচাই করুন" },
            { icon: Users, title: "Custom Exam", desc: "নিজেই প্রশ্ন বাছাই করে পরীক্ষা বানান, বন্ধুদের সাথে প্রতিযোগিতা করুন" },
            { icon: Trophy, title: "লিডারবোর্ড", desc: "সাপ্তাহিক, মাসিক ও সর্বকালীন র‍্যাঙ্কিং-এ নিজের অবস্থান দেখুন" },
            { icon: Clock, title: "লাইভ পরীক্ষা", desc: "নির্দিষ্ট সময়ে সবাই একসাথে পরীক্ষা দিয়ে মেধা যাচাই করুন" },
            { icon: Target, title: "বিস্তারিত ব্যাখ্যা", desc: "প্রতিটি প্রশ্নের সঠিক উত্তর ও ব্যাখ্যা — ভুল থেকে শিখুন" },
            { icon: TrendingUp, title: "পারফরম্যান্স ট্র্যাকিং", desc: "নিজের অগ্রগতি গ্রাফে দেখুন, দুর্বলতা চিহ্নিত করুন" },
          ].map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="bg-white dark:bg-darksurface rounded-card-lg p-4 shadow-card border border-slate-100 dark:border-slate-700"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center mb-2 shadow-md">
                  <Icon size={18} />
                </div>
                <h3 className="font-bold text-sm text-textprimary dark:text-darktext mb-1">
                  {f.title}
                </h3>
                <p className="text-xs text-textsecondary leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="py-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl md:text-3xl font-extrabold text-textprimary dark:text-darktext mb-2">
            কিভাবে কাজ করে?
          </h2>
          <p className="text-sm text-textsecondary">মাত্র ৩ ধাপে শুরু করুন</p>
        </div>
        <div className="space-y-3">
          {[
            { num: "১", title: "রেজিস্টার করুন", desc: "Email দিয়ে সহজে অ্যাকাউন্ট খুলুন, OTP দিয়ে verify করুন" },
            { num: "২", title: "পরীক্ষা বেছে নিন", desc: "Category অনুযায়ী রেডি পরীক্ষা অথবা নিজের Custom Exam বানান" },
            { num: "৩", title: "ফলাফল দেখুন", desc: "তাৎক্ষণিক ফলাফল, ব্যাখ্যা ও র‍্যাঙ্কিং — সব একসাথে" },
          ].map((s, i) => (
            <div
              key={i}
              className="bg-white dark:bg-darksurface rounded-card-lg p-4 shadow-card border border-slate-100 dark:border-slate-700 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                {s.num}
              </div>
              <div>
                <h3 className="font-bold text-textprimary dark:text-darktext mb-0.5">
                  {s.title}
                </h3>
                <p className="text-xs text-textsecondary">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-8">
        <div className="bg-gradient-to-br from-primary to-secondary rounded-card-lg p-6 md:p-10 text-white text-center shadow-2xl relative overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/10" />
          <div className="absolute -bottom-20 -left-16 w-40 h-40 rounded-full bg-white/10" />
          <div className="relative">
            <Zap size={36} className="mx-auto mb-3 opacity-90" />
            <h2 className="text-2xl md:text-3xl font-extrabold mb-2">
              আজই শুরু করুন!
            </h2>
            <p className="text-sm opacity-90 max-w-md mx-auto mb-5">
              বিনামূল্যে অ্যাকাউন্ট খুলুন এবং HSC, SSC, Admission পরীক্ষার প্রস্তুতি শুরু করুন।
            </p>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 h-12 px-8 rounded-xl bg-white text-primary font-extrabold text-sm shadow-lg hover:shadow-xl transition"
            >
              রেজিস্টার করুন <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
