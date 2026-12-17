"use client";
import { Suspense, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Loader2, CheckCircle2, XCircle, MinusCircle, Award, Clock,
  RotateCcw, Home, Trophy, TrendingUp, Crown, Medal,
  Share2, Copy, EyeOff, Users, ChevronLeft,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { formatDuration } from "@/lib/utils";

function CustomResultContent() {
  const { code } = useParams();
  const searchParams = useSearchParams();
  const attemptId = searchParams.get("attempt");
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["custom-result", attemptId],
    queryFn: async () => (await api.get(`/custom-exams/attempts/${attemptId}/result`)).data.data,
    enabled: !!user && !!attemptId,
  });

  if (loading || !user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <UserLayout title="Result">
        <div className="bg-danger/10 text-danger p-4 rounded-xl text-center">
          ফলাফল পাওয়া যায়নি
        </div>
      </UserLayout>
    );
  }

  const { attempt, exam, percentage, rank, total_participants, can_see_result, is_creator, questions } = data;

  const gradeInfo =
    percentage >= 80
      ? { label: "চমৎকার!", emoji: "🏆", color: "from-yellow-400 to-orange-500" }
      : percentage >= 60
      ? { label: "ভালো!", emoji: "🎯", color: "from-blue-500 to-indigo-500" }
      : percentage >= 40
      ? { label: "মাঝারি", emoji: "📚", color: "from-purple-500 to-pink-500" }
      : { label: "আরো চেষ্টা করুন", emoji: "💪", color: "from-rose-500 to-red-500" };

  function shareResult() {
    const text = `আমি "${exam.title}" পরীক্ষায় ${attempt.score} নম্বর পেয়েছি! র‍্যাঙ্ক #${rank} / ${total_participants} 🏆`;
    if (navigator.share) {
      navigator.share({
        title: "Exam Result",
        text,
        url: `${window.location.origin}/q/${exam.code}`,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${text}\n${window.location.origin}/q/${exam.code}`);
      toast.success("Result কপি হয়েছে!");
    }
  }

  return (
    <UserLayout title="Result">
      <Link href={`/q/${code}/leaderboard`} className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ChevronLeft size={16} /> Leaderboard
      </Link>

      {/* Hero Score Card */}
      <div className={`bg-gradient-to-br ${gradeInfo.color} rounded-card-lg p-6 text-white shadow-xl mb-4 relative overflow-hidden`}>
        <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white/10 -mr-16 -mt-16" />
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-white/10 -ml-12 -mb-12" />
        <div className="relative">
          <div className="text-center">
            <div className="text-5xl mb-2">{gradeInfo.emoji}</div>
            <div className="text-lg font-bold mb-1">{gradeInfo.label}</div>
            <div className="text-xs opacity-90 mb-4 line-clamp-1">{exam.title}</div>
            <div className="text-[10px] opacity-90 mb-3">Code: {exam.code}</div>
          </div>
          <div className="bg-white/15 backdrop-blur rounded-2xl p-5 text-center">
            <div className="text-6xl font-extrabold leading-none">{attempt.score}</div>
            <div className="text-sm opacity-90 mt-1">মোট {exam.question_count} নম্বরের মধ্যে</div>
            <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
              <div className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold">{percentage}%</div>
              {rank && (
                <div className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold flex items-center gap-1">
                  <Trophy size={12} /> র‍্যাঙ্ক #{rank} / {total_participants}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-4 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 size={20} className="text-success" />
          </div>
          <div className="text-2xl font-bold text-success">{attempt.correct_count}</div>
          <div className="text-[11px] text-textsecondary mt-0.5">সঠিক</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-10 h-10 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-2">
            <XCircle size={20} className="text-danger" />
          </div>
          <div className="text-2xl font-bold text-danger">{attempt.wrong_count}</div>
          <div className="text-[11px] text-textsecondary mt-0.5">ভুল</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center mx-auto mb-2">
            <MinusCircle size={20} className="text-warning" />
          </div>
          <div className="text-2xl font-bold text-warning">{attempt.unanswered_count}</div>
          <div className="text-[11px] text-textsecondary mt-0.5">অনুত্তরিত</div>
        </div>
      </div>

      {/* Time info */}
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Clock size={18} className="text-primary" />
          </div>
          <div>
            <div className="text-xs text-textsecondary">সময় লেগেছে</div>
            <div className="font-bold text-textprimary dark:text-darktext">
              {formatDuration(attempt.time_taken)}
            </div>
          </div>
        </div>
        <button
          onClick={shareResult}
          className="h-10 px-4 rounded-xl bg-primary text-white text-xs font-bold flex items-center gap-2"
        >
          <Share2 size={14} /> Share
        </button>
      </div>

      {/* Result Not Visible */}
      {!can_see_result && (
        <div className="bg-warning/10 border-2 border-warning/40 rounded-card p-4 mb-4 flex items-start gap-3">
          <EyeOff size={20} className="text-warning shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-warning mb-1">উত্তর ও ব্যাখ্যা এখনো প্রকাশিত হয়নি</div>
            <p className="text-xs text-textsecondary leading-relaxed">
              {exam.result_visibility === "after_all_submit" && "সবাই পরীক্ষা শেষ করলে সঠিক উত্তর ও ব্যাখ্যা দেখা যাবে।"}
              {exam.result_visibility === "manual" && (
                is_creator ? "আপনি Leaderboard থেকে Publish করলে সবাই দেখতে পারবে।" : "Creator ফলাফল প্রকাশ করলে দেখা যাবে।"
              )}
            </p>
          </div>
        </div>
      )}

      {/* Question-wise */}
      {can_see_result && questions?.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-primary" />
            <h3 className="font-bold text-textprimary dark:text-darktext">প্রশ্ন-ভিত্তিক পর্যালোচনা</h3>
          </div>
          <div className="space-y-3">
            {questions.map((q) => {
              const isCorrect = q.is_correct;
              const isWrong = q.selected_answer !== null && !q.is_correct;
              const isUnans = q.selected_answer === null;
              return (
                <div
                  key={q.id}
                  className={`bg-white dark:bg-darksurface rounded-card shadow-card border-l-4 overflow-hidden ${
                    isCorrect
                      ? "border-l-success border-y border-r border-slate-100 dark:border-slate-700"
                      : isWrong
                      ? "border-l-danger border-y border-r border-slate-100 dark:border-slate-700"
                      : "border-l-warning border-y border-r border-slate-100 dark:border-slate-700"
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ${
                        isCorrect ? "bg-success" : isWrong ? "bg-danger" : "bg-warning"
                      }`}>
                        {isCorrect ? <CheckCircle2 size={18} /> : isWrong ? <XCircle size={18} /> : <MinusCircle size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[11px] font-bold text-textsecondary">প্রশ্ন {q.number}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isCorrect ? "bg-success/10 text-success" : isWrong ? "bg-danger/10 text-danger" : "bg-warning/10 text-warning"
                          }`}>
                            {isCorrect ? "সঠিক" : isWrong ? "ভুল" : "উত্তর দেননি"}
                          </span>
                        </div>
                        <p className="text-[14px] font-medium text-textprimary dark:text-darktext leading-relaxed">
                          {q.question_text}
                        </p>
                      </div>
                    </div>

                    {q.image_url && (
                      <img src={q.image_url} alt="q" className="rounded-lg mb-3 max-h-52 ml-12" />
                    )}

                    <div className="space-y-2 ml-12">
                      {q.options.map((opt, i) => {
                        const isSelected = q.selected_answer === i;
                        const isCorrectOpt = q.correct_answer === i;
                        let cls = "bg-slate-50 dark:bg-slate-800 border-transparent";
                        let badge = null;
                        if (isCorrectOpt) {
                          cls = "bg-success/10 border-success/40";
                          badge = <span className="text-[10px] font-bold text-success bg-success/10 px-2 py-0.5 rounded-full shrink-0">✓ সঠিক</span>;
                        }
                        if (isSelected && !isCorrectOpt) {
                          cls = "bg-danger/10 border-danger/40";
                          badge = <span className="text-[10px] font-bold text-danger bg-danger/10 px-2 py-0.5 rounded-full shrink-0">✗ আপনার</span>;
                        }
                        return (
                          <div key={i} className={`text-[13px] p-2.5 rounded-xl border flex items-center gap-2.5 ${cls}`}>
                            <span className="w-6 h-6 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-[11px] font-bold shrink-0">
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className="flex-1 leading-relaxed">{opt}</span>
                            {badge}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="ml-12 mt-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
                        <div className="text-[11px] font-bold text-primary mb-1">💡 ব্যাখ্যা</div>
                        <div className="text-[13px] text-textsecondary leading-relaxed">{q.explanation}</div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 mb-6">
        <Link
          href={`/q/${code}/leaderboard`}
          className="h-12 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center justify-center gap-2"
        >
          <Trophy size={16} className="text-warning" /> Leaderboard
        </Link>
        <Link
          href="/custom-exam"
          className="h-12 rounded-btn bg-gradient-to-r from-primary to-secondary text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary/30"
        >
          <Home size={16} /> আমার Exams
        </Link>
      </div>
    </UserLayout>
  );
}

export default function CustomResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    }>
      <CustomResultContent />
    </Suspense>
  );
}
