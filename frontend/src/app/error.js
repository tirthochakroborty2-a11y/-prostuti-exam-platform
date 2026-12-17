"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, AlertTriangle } from "lucide-react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error("Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-danger/5 dark:from-darkbg dark:via-darkbg dark:to-danger/10 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-6">
          <AlertTriangle size={40} className="text-danger" />
        </div>
        <h1 className="text-2xl font-bold text-textprimary dark:text-darktext mb-2">
          কিছু একটা ভুল হয়েছে
        </h1>
        <p className="text-sm text-textsecondary mb-6 leading-relaxed">
          দুঃখিত! একটি অপ্রত্যাশিত error হয়েছে। আবার চেষ্টা করুন বা হোমে ফিরে যান।
        </p>
        {process.env.NODE_ENV === "development" && (
          <div className="mb-6 p-3 rounded-xl bg-danger/5 border border-danger/20 text-xs text-danger text-left">
            <strong>Debug:</strong> {error?.message}
          </div>
        )}
        <div className="flex gap-2 justify-center">
          <button
            onClick={reset}
            className="h-12 px-5 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center gap-2"
          >
            <RefreshCw size={16} /> আবার চেষ্টা করুন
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
