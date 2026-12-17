"use client";
import Link from "next/link";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 dark:from-darkbg dark:via-darkbg dark:to-primary/10 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="relative mb-6">
          <div className="text-[120px] sm:text-[160px] font-extrabold leading-none bg-gradient-to-br from-primary to-secondary bg-clip-text text-transparent">
            404
          </div>
          <div className="absolute inset-0 text-[120px] sm:text-[160px] font-extrabold leading-none text-primary/5 blur-2xl">
            404
          </div>
        </div>
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-textprimary dark:text-darktext mb-2">
          পেজটি খুঁজে পাওয়া যায়নি
        </h1>
        <p className="text-sm text-textsecondary mb-6 leading-relaxed">
          আপনি যে পেজটি খুঁজছেন সেটি সরানো হয়েছে, নাম পরিবর্তন হয়েছে, বা কখনোই ছিল না।
        </p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => window.history.back()}
            className="h-12 px-5 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center gap-2"
          >
            <ArrowLeft size={16} /> পিছনে যান
          </button>
          <Link
            href="/home"
            className="h-12 px-5 rounded-btn bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-primary/30"
          >
            <Home size={16} /> হোমে যান
          </Link>
        </div>
      </div>
    </div>
  );
}
