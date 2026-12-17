"use client";
import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ text = "লোড হচ্ছে...", fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="min-h-screen bg-background dark:bg-darkbg flex flex-col items-center justify-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/30 animate-pulse">
          <Loader2 size={28} className="text-white animate-spin" />
        </div>
        <p className="text-sm text-textsecondary font-medium">{text}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <Loader2 size={28} className="text-primary animate-spin" />
      <p className="text-xs text-textsecondary">{text}</p>
    </div>
  );
}
