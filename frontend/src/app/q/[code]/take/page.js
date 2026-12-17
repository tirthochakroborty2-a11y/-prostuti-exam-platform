"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Loader2, Clock, Flag, CheckCircle2, Send, ChevronUp,
  BookOpen, WifiOff, FileText, MinusCircle, AlertTriangle, Users,
} from "lucide-react";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage, formatDuration } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import Modal from "@/components/common/Modal";

function TakeCustomExamContent() {
  const { code } = useParams();
  const searchParams = useSearchParams();
  const attemptId = searchParams.get("attempt");
  const router = useRouter();
  const { user, loading } = useAuth();
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [online, setOnline] = useState(true);
  const savedRef = useRef(new Set());

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // Warn before leaving exam
  useEffect(() => {
    function handleBeforeUnload(e) {
      if (submitting) return;
      e.preventDefault();
      e.returnValue = "পরীক্ষা চলমান — আপনি কি নিশ্চিত?";
      return "পরীক্ষা চলমান — আপনি কি নিশ্চিত?";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [submitting]);

  useEffect(() => {
    function on() { setOnline(true); }
    function off() { setOnline(false); }
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    setOnline(navigator.onLine);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const { data, isLoading, error } = useQuery({
    queryKey: ["custom-attempt", attemptId],
    queryFn: async () => (await api.get(`/custom-exams/attempts/${attemptId}`)).data.data,
    enabled: !!user && !!attemptId,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!data) return;
    const mapA = {}, mapM = {};
    data.questions.forEach((q) => {
      if (q.selected_answer !== null && q.selected_answer !== undefined) {
        mapA[q.id] = q.selected_answer;
      }
      if (q.is_marked) mapM[q.id] = true;
    });
    setAnswers(mapA);
    setMarked(mapM);
  }, [data]);

  useEffect(() => {
    if (!data?.attempt?.deadline_at) return;
    const deadline = new Date(data.attempt.deadline_at).getTime();
    function tick() {
      const now = Date.now();
      const left = Math.max(0, Math.floor((deadline - now) / 1000));
      setTimeLeft(left);
      if (left <= 0 && !submitting) {
        doSubmit(true);
      }
    }
    tick();
    const int = setInterval(tick, 1000);
    return () => clearInterval(int);
  }, [data]);

  const questions = data?.questions || [];

  async function selectAnswer(questionId, optionIdx) {
    setAnswers({ ...answers, [questionId]: optionIdx });
    if (savedRef.current.has(questionId)) return;
    savedRef.current.add(questionId);
    setSaving(true);
    try {
      await api.put(`/custom-exams/attempts/${attemptId}/answer`, {
        question_id: questionId,
        selected_answer: optionIdx,
        is_marked: marked[questionId] || false,
      });
    } catch (e) {
      savedRef.current.delete(questionId);
      toast.error("Save ব্যর্থ — retry");
    } finally {
      setSaving(false);
    }
  }

  async function toggleMark(questionId) {
    const newVal = !marked[questionId];
    setMarked({ ...marked, [questionId]: newVal });
    try {
      await api.put(`/custom-exams/attempts/${attemptId}/mark`, {
        question_id: questionId,
        is_marked: newVal,
      });
    } catch (e) {
      toast.error("Mark ব্যর্থ");
    }
  }

  async function doSubmit(auto = false) {
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.post(`/custom-exams/attempts/${attemptId}/submit`);
      toast.success(auto ? "সময় শেষ — অটো জমা হয়েছে" : "সফলভাবে জমা হয়েছে");
      router.replace(`/q/${code}/result?attempt=${attemptId}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (auto) router.replace(`/q/${code}/result?attempt=${attemptId}`);
    } finally {
      setSubmitting(false);
    }
  }

  function openSubmitModal() {
    setShowSubmitModal(true);
  }

  async function confirmSubmit() {
    setShowSubmitModal(false);
    await doSubmit(false);
  }

  function scrollToQuestion(idx) {
    const el = document.getElementById(`question-${idx}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    setShowPalette(false);
  }

  if (loading || !user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background dark:bg-darkbg p-6 text-center">
        <p className="text-danger text-sm mb-4">
          {error ? getErrorMessage(error) : "Attempt পাওয়া যায়নি"}
        </p>
        <button
          onClick={() => router.replace(`/q/${code}`)}
          className="px-5 py-2.5 rounded-btn bg-primary text-white text-sm font-medium"
        >
          Exam Details-এ ফিরুন
        </button>
      </div>
    );
  }

  const total = questions.length;
  const answered = Object.keys(answers).length;
  const unanswered = total - answered;
  const markedCount = Object.values(marked).filter(Boolean).length;
  const isTimeLow = timeLeft !== null && timeLeft < 300;
  const isTimeCritical = timeLeft !== null && timeLeft < 60;

  return (
    <div className="min-h-screen bg-background dark:bg-darkbg pb-32">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-darksurface/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {data.attempt.exams?.title || "Custom Exam"}
              </div>
              <div className="text-[11px] text-textsecondary flex items-center gap-1.5">
                <code className="font-mono text-[10px]">{data.attempt.exams?.code || code}</code>
                <span>·</span>
                <span>প্রশ্ন {answered}/{total}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!online && (
              <div className="w-8 h-8 rounded-full bg-danger/10 flex items-center justify-center">
                <WifiOff size={14} className="text-danger" />
              </div>
            )}
            {saving && (
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Loader2 size={14} className="animate-spin text-primary" />
              </div>
            )}
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold text-sm ${
                isTimeCritical
                  ? "bg-danger text-white animate-pulse"
                  : isTimeLow
                  ? "bg-danger/15 text-danger"
                  : "bg-primary/10 text-primary"
              }`}
            >
              <Clock size={15} /> {formatDuration(timeLeft || 0)}
            </div>
          </div>
        </div>
      </header>

      {/* Questions */}
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {questions.map((q, idx) => {
          const selected = answers[q.id];
          const isMarked = marked[q.id];
          return (
            <div
              key={q.id}
              id={`question-${idx}`}
              className="bg-white dark:bg-darksurface rounded-card-lg shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden scroll-mt-20"
            >
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </div>
                  <span className="text-xs font-bold text-textsecondary">
                    প্রশ্ন {idx + 1} / {total}
                  </span>
                </div>
                <button
                  onClick={() => toggleMark(q.id)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    isMarked
                      ? "bg-warning text-white"
                      : "bg-white dark:bg-slate-700 text-textsecondary border border-slate-200 dark:border-slate-600"
                  }`}
                >
                  <Flag size={12} /> {isMarked ? "চিহ্নিত" : "রিভিউ"}
                </button>
              </div>

              <div className="p-4">
                <p className="text-[15px] font-medium text-textprimary dark:text-darktext leading-relaxed mb-3">
                  {q.question_text}
                </p>
                {q.image_url && (
                  <img
                    src={q.image_url}
                    alt="question"
                    className="rounded-xl mb-4 max-h-60 border border-slate-200 dark:border-slate-700"
                  />
                )}
                <div className="space-y-2">
                  {q.options.map((opt, i) => {
                    const isSelected = selected === i;
                    return (
                      <button
                        key={i}
                        onClick={() => selectAnswer(q.id, i)}
                        className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-center gap-3 ${
                          isSelected
                            ? "border-primary bg-primary/10 shadow-[0_0_0_3px_rgba(79,70,229,0.10)]"
                            : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-primary/40"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                            isSelected
                              ? "bg-primary text-white"
                              : "bg-white dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600"
                          }`}
                        >
                          {String.fromCharCode(65 + i)}
                        </div>
                        <span className="text-sm flex-1 leading-relaxed">{opt}</span>
                        {isSelected && <CheckCircle2 size={18} className="text-primary shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        <div className="bg-white dark:bg-darksurface rounded-card-lg shadow-card border border-slate-100 dark:border-slate-700 p-5 text-center">
          <div className="text-sm text-textsecondary mb-3">
            সব প্রশ্নের উত্তর দিয়েছেন? নিচের বাটনে ক্লিক করে পরীক্ষা জমা দিন।
          </div>
          <button
            onClick={openSubmitModal}
            disabled={submitting}
            className="h-12 px-6 rounded-btn bg-gradient-to-r from-success to-primary text-white font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
          >
            {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            পরীক্ষা জমা দিন
          </button>
        </div>
      </div>

      {/* Sticky Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-darksurface/95 backdrop-blur-xl border-t border-slate-200 dark:border-slate-700 safe-bottom">
        <div className="max-w-4xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <button
            onClick={() => setShowPalette(true)}
            className="flex-1 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2"
          >
            <ChevronUp size={16} />
            <div className="flex items-center gap-2 text-xs">
              <span className="text-success font-bold">{answered}</span>
              <span className="text-textsecondary">/</span>
              <span className="text-textsecondary">{total}</span>
            </div>
          </button>
          <button
            onClick={openSubmitModal}
            disabled={submitting}
            className="flex-1 h-11 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            জমা দিন
          </button>
        </div>
      </footer>

      {/* Question Palette */}
      {showPalette && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50"
          onClick={() => setShowPalette(false)}
        >
          <div
            className="bg-white dark:bg-darksurface rounded-t-3xl w-full max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white dark:bg-darksurface border-b border-slate-200 dark:border-slate-700 px-5 py-3">
              <div className="w-10 h-1 bg-borderlight rounded-full mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <h3 className="font-bold">প্রশ্ন তালিকা</h3>
                <button
                  onClick={() => setShowPalette(false)}
                  className="text-sm text-textsecondary"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-8 sm:grid-cols-10 gap-2 mb-5">
                {questions.map((qq, i) => {
                  const ans = answers[qq.id] !== undefined && answers[qq.id] !== null;
                  const mk = marked[qq.id];
                  return (
                    <button
                      key={qq.id}
                      onClick={() => scrollToQuestion(i)}
                      className={`aspect-square rounded-lg text-xs font-bold transition ${
                        ans
                          ? "bg-success text-white"
                          : mk
                          ? "bg-warning text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-textsecondary"
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-textsecondary">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-success rounded" /> উত্তরিত ({answered})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-warning rounded" /> চিহ্নিত ({markedCount})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-slate-200 dark:bg-slate-700 rounded" /> অনুত্তরিত ({unanswered})
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit Modal */}
      <Modal
        open={showSubmitModal}
        onClose={() => !submitting && setShowSubmitModal(false)}
        icon={<AlertTriangle size={28} />}
        title="পরীক্ষা জমা দিবেন?"
        subtitle="জমা দেওয়ার পরে আর পরিবর্তন করা যাবে না"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-success/10 border border-success/30 rounded-2xl p-3 text-center">
              <CheckCircle2 size={20} className="mx-auto text-success mb-1" />
              <div className="text-2xl font-bold text-success">{answered}</div>
              <div className="text-[11px] font-medium text-textsecondary">উত্তর দেওয়া</div>
            </div>
            <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 text-center">
              <MinusCircle size={20} className="mx-auto text-textsecondary mb-1" />
              <div className="text-2xl font-bold text-textprimary dark:text-darktext">{unanswered}</div>
              <div className="text-[11px] font-medium text-textsecondary">না দেওয়া</div>
            </div>
            <div className="bg-warning/10 border border-warning/30 rounded-2xl p-3 text-center">
              <Flag size={20} className="mx-auto text-warning mb-1" />
              <div className="text-2xl font-bold text-warning">{markedCount}</div>
              <div className="text-[11px] font-medium text-textsecondary">রিভিউ</div>
            </div>
          </div>

          {unanswered > 0 && (
            <div className="bg-warning/10 border border-warning/30 rounded-xl p-3 flex items-start gap-2">
              <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
              <div className="text-xs text-textsecondary leading-relaxed">
                আপনি <span className="font-bold text-warning">{unanswered}টি</span> প্রশ্নের উত্তর দেননি।
              </div>
            </div>
          )}

          <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-start gap-2">
            <FileText size={16} className="text-primary shrink-0 mt-0.5" />
            <div className="text-xs text-textsecondary leading-relaxed">
              মোট <span className="font-bold text-primary">{total}টি</span> প্রশ্নের মধ্যে{" "}
              <span className="font-bold">{answered}টি</span> উত্তর দিয়েছেন।
              {data.attempt.exams?.result_visibility === "immediate" && " জমা দেওয়ার পরেই ফলাফল দেখতে পারবেন।"}
              {data.attempt.exams?.result_visibility === "after_all_submit" && " সবাই জমা দিলে ফলাফল দেখা যাবে।"}
              {data.attempt.exams?.result_visibility === "manual" && " Creator publish করলে ফলাফল দেখা যাবে।"}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowSubmitModal(false)}
            disabled={submitting}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold text-textprimary dark:text-darktext hover:bg-slate-200 transition disabled:opacity-50"
          >
            ফিরে যান
          </button>
          <button
            onClick={confirmSubmit}
            disabled={submitting}
            className="h-12 rounded-xl bg-gradient-to-r from-success to-primary text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-success/30 disabled:opacity-60"
          >
            {submitting ? (
              <><Loader2 size={16} className="animate-spin" /> জমা হচ্ছে...</>
            ) : (
              <><Send size={16} /> জমা দিন</>
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function TakeCustomExamPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    }>
      <TakeCustomExamContent />
    </Suspense>
  );
}
