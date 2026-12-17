"use client";
import { Loader2, ArrowRight } from "lucide-react";

export default function SubmitButton({ loading, children, type = "submit" }) {
  return (
    <button
      type={type}
      disabled={loading}
      className="relative w-full h-[52px] rounded-[16px] bg-gradient-to-r from-primary to-secondary text-white font-extrabold text-[15px] flex items-center justify-center gap-2.5 overflow-hidden shadow-[0_12px_24px_-6px_rgba(79,70,229,0.45)] hover:shadow-[0_16px_28px_-6px_rgba(79,70,229,0.55)] hover:-translate-y-0.5 active:scale-[0.975] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-[0_12px_24px_-6px_rgba(79,70,229,0.45)] transition-all duration-200 before:content-[''] before:absolute before:top-0 before:left-[-110%] before:w-[55%] before:h-full before:bg-gradient-to-r before:from-transparent before:via-white/30 before:to-transparent before:transition-all before:duration-500 hover:before:left-[140%]"
    >
      {loading && <Loader2 size={17} className="animate-spin" />}
      <span>{children}</span>
      {!loading && (
        <span className="w-7 h-7 rounded-[10px] bg-white/22 inline-flex items-center justify-center">
          <ArrowRight size={13} />
        </span>
      )}
    </button>
  );
}
