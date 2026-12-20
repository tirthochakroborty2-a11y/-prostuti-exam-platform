"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Loader2, Users, Clock, FileText, Play, Lock, Globe, Mail,
  Crown, Calendar, CheckCircle2, AlertCircle, Trophy, Share2,
  Copy, Eye, ChevronRight, Radio, Sparkles, ShieldCheck, Plus, Trash2,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import Modal from "@/components/common/Modal";
import QuestionBankImportModal from "@/components/exam/QuestionBankImportModal";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { getErrorMessage, formatDate, formatDateTime } from "@/lib/utils";

const ACCESS_LABELS = { public: "পাবলিক", private: "প্রাইভেট", email_selected: "ইমেইল সিলেক্টেড" };
const ACCESS_COLORS = { public: "from-emerald-500 to-teal-500", private: "from-amber-500 to-orange-500", email_selected: "from-purple-500 to-pink-500" };

function JoinPageContent() {
  const { code } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, loading } = useAuth();
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);

  useEffect(() => {
    if (!loading && !user) {
      sessionStorage.setItem("redirect_after_login", `/q/${code}`);
      router.replace("/login");
    }
  }, [loading, user, router, code]);

  const { data: exam, isLoading, error, refetch } = useQuery({
    queryKey: ["custom-exam-by-code", code],
    queryFn: async () => (await api.get(`/custom-exams/code/${code}`)).data.data,
    enabled: !!user && !!code,
    refetchInterval: 15000,
  });

  const { data: participants } = useQuery({
    queryKey: ["custom-participants", code],
    queryFn: async () => (await api.get(`/custom-exams/code/${code}/participants`)).data.data,
    enabled: !!user && !!code,
    refetchInterval: 10000,
  });

  const { data: importedQuestions, refetch: refetchImported } = useQuery({
    queryKey: ["custom-exam-imported-questions", exam?.id],
    queryFn: async () => (await api.get(`/custom-exams/${exam.id}/questions`)).data.data,
    enabled: !!user && !!exam?.id && exam?.creator_id === user?.id,
  });

  const removeMutation = useMutation({
    mutationFn: ({ examId, qId }) => api.delete(`/custom-exams/${examId}/questions/${qId}`),
    onSuccess: () => {
      toast.success("প্রশ্ন সরানো হয়েছে");
      refetchImported();
      refetch();
      setConfirmRemove(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  async function handleJoin(needCode = false) {
    if (needCode && !accessCode.trim()) {
      toast.error("Access code দিন");
      return;
    }
    setJoining(true);
    try {
      await api.post(`/custom-exams/code/${code}/join`, {
        access_code: needCode ? accessCode.trim() : undefined,
      });
      toast.success("সফলভাবে join করেছেন! 🎉");
      setShowAccessModal(false);
      setAccessCode("");
      refetch();
      qc.invalidateQueries(["custom-participants", code]);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setJoining(false);
    }
  }

  async function handleStart() {
    try {
      const res = await api.post(`/custom-exams/code/${code}/start`);
      router.push(`/q/${code}/take?attempt=${res.data.data.id}`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }

  function handleJoinClick() {
    if (!exam) return;
    if (exam.access_type === "private" && !exam.joined) setShowAccessModal(true);
    else handleJoin(false);
  }

  if (loading || !user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (error || !exam) {
    return (
      <UserLayout title="Exam">
        <div className="bg-danger/10 border border-danger/30 rounded-card-lg p-8 text-center">
          <AlertCircle size={48} className="mx-auto text-danger mb-3" />
          <h3 className="font-bold mb-2">Exam পাওয়া যায়নি</h3>
          <p className="text-sm text-textsecondary mb-4">Code ভুল অথবা exam বন্ধ হয়ে গেছে</p>
          <Link href="/custom-exam" className="inline-block px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold">
            আমার Custom Exam
          </Link>
        </div>
      </UserLayout>
    );
  }

  const accessColor = ACCESS_COLORS[exam.access_type] || "from-emerald-500 to-teal-500";
  const isCreator = exam.creator_id === user.id;
  const totalImportedQuestions = importedQuestions?.length || 0;

  return (
    <UserLayout title="Custom Exam">
      <Link href="/custom-exam" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ChevronRight size={16} className="rotate-180" /> Custom Exam
      </Link>

      {/* Hero */}
      <div className={`relative bg-gradient-to-br ${accessColor} rounded-card-lg p-6 text-white shadow-xl mb-4 overflow-hidden`}>
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-12 w-36 h-36 rounded-full bg-white/10" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-bold">{ACCESS_LABELS[exam.access_type]}</span>
            {exam.time_mode === "live" && (
              <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-bold flex items-center gap-1">
                <Radio size={10} className="animate-pulse" /> LIVE
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold mb-1.5">{exam.title}</h1>
          {exam.description && <p className="text-sm opacity-90 mb-3">{exam.description}</p>}
          <div className="flex items-center gap-2 text-xs opacity-90">
            <Crown size={14} /> <span>Created by <strong>{exam.creator_name}</strong></span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <code className="px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur font-mono font-bold text-sm">{exam.code}</code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/q/${exam.code}`);
                toast.success("Link কপি হয়েছে!");
              }}
              className="p-2 rounded-lg bg-white/20 backdrop-blur hover:bg-white/30 transition"
            >
              <Share2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-3 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <FileText size={18} className="mx-auto text-primary mb-1" />
          <div className="text-xl font-bold">{totalImportedQuestions}</div>
          <div className="text-[10px] text-textsecondary">প্রশ্ন</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <Clock size={18} className="mx-auto text-secondary mb-1" />
          <div className="text-xl font-bold">{exam.duration}</div>
          <div className="text-[10px] text-textsecondary">মিনিট</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <Users size={18} className="mx-auto text-accent mb-1" />
          <div className="text-xl font-bold">{exam.participant_count}</div>
          <div className="text-[10px] text-textsecondary">অংশগ্রহণকারী</div>
        </div>
      </div>

      {/* Import Questions (Creator only) */}
      {isCreator && (
        <div className="bg-white dark:bg-darksurface rounded-card-lg p-4 shadow-card border-2 border-primary/30 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold flex items-center gap-2 text-sm">
              <Sparkles size={16} className="text-primary" /> প্রশ্ন Import
            </h3>
            <button
              onClick={() => setShowImportModal(true)}
              className="h-10 px-4 rounded-input bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center gap-2 shadow-md"
            >
              <Plus size={14} /> প্রশ্ন Import
            </button>
          </div>
          {totalImportedQuestions === 0 ? (
            <div className="text-xs text-textsecondary bg-warning/10 border border-warning/30 rounded-xl p-3">
              ⚠️ এখনো কোনো প্রশ্ন Import করা হয়নি। Exam চালু করার আগে প্রশ্ন Import করুন।
            </div>
          ) : (
            <div className="text-xs text-success bg-success/10 border border-success/30 rounded-xl p-3">
              ✓ {totalImportedQuestions}টি প্রশ্ন Import করা হয়েছে
            </div>
          )}
          {totalImportedQuestions > 0 && (
            <div className="mt-3 space-y-2 max-h-60 overflow-y-auto">
              {importedQuestions?.map((iq, idx) => (
                <div key={iq.id} className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-textprimary dark:text-darktext line-clamp-2">
                      {iq.question_snapshot?.question_text}
                    </div>
                    <div className="text-[10px] text-textsecondary mt-0.5">
                      {iq.marks} marks · {iq.question_snapshot?.question_type?.toUpperCase()}
                    </div>
                  </div>
                  <button
                    onClick={() => setConfirmRemove(iq)}
                    className="p-1.5 rounded-lg hover:bg-danger/10 text-danger shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Join/Start */}
      {isCreator && totalImportedQuestions === 0 ? (
        <div className="bg-warning/10 border-2 border-warning/30 rounded-card-lg p-5 text-center mb-4">
          <AlertCircle size={32} className="mx-auto text-warning mb-2" />
          <div className="font-bold text-warning">প্রশ্ন Import করুন</div>
          <div className="text-xs text-textsecondary mt-1">
            Exam চালু করার আগে Question Bank থেকে প্রশ্ন Import করতে হবে
          </div>
        </div>
      ) : exam.is_full && !exam.joined ? (
        <div className="bg-danger/10 border-2 border-danger/30 rounded-card-lg p-5 text-center mb-4">
          <AlertCircle size={32} className="mx-auto text-danger mb-2" />
          <div className="font-bold text-danger">Exam Full</div>
        </div>
      ) : !exam.joined ? (
        <div className="bg-white dark:bg-darksurface rounded-card-lg p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
          <div className="text-center mb-4">
            <div className="text-sm text-textsecondary mb-2">এই exam-এ join করতে নিচের বাটনে ক্লিক করুন</div>
            {exam.access_type === "private" && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning/10 text-warning text-[11px] font-bold">
                <Lock size={11} /> Access Code লাগবে
              </div>
            )}
          </div>
          <button
            onClick={handleJoinClick}
            disabled={joining}
            className="w-full h-14 rounded-btn bg-gradient-to-r from-primary to-secondary text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-60"
          >
            {joining ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} />}
            {joining ? "Joining..." : "Join করুন"}
          </button>
        </div>
      ) : (
        <div className="bg-success/10 border-2 border-success/30 rounded-card-lg p-5 shadow-card mb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center shrink-0">
              <CheckCircle2 size={20} className="text-success" />
            </div>
            <div>
              <div className="font-bold text-success">আপনি Join করেছেন ✓</div>
              <div className="text-xs text-textsecondary">
                Status: {exam.joined_status === "joined" ? "প্রস্তুত" : exam.joined_status === "started" ? "চলমান" : "সম্পন্ন"}
              </div>
            </div>
          </div>
          {exam.can_start ? (
            <button
              onClick={handleStart}
              className="w-full h-14 rounded-btn bg-gradient-to-r from-success to-primary text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-success/30"
            >
              <Play size={20} /> পরীক্ষা শুরু করুন
            </button>
          ) : (
            <div className="text-center text-sm text-textsecondary py-2">
              {exam.time_info || "Exam শুরু হওয়ার অপেক্ষায়..."}
            </div>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <Link
          href={`/q/${code}/leaderboard`}
          className="h-11 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-bold flex items-center justify-center gap-2"
        >
          <Trophy size={16} className="text-warning" /> Leaderboard
        </Link>
        {isCreator && (
          <Link
            href="/custom-exam"
            className="h-11 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-bold flex items-center justify-center gap-2"
          >
            <Eye size={16} className="text-primary" /> আমার Exams
          </Link>
        )}
      </div>

      {/* Participants List */}
      {participants?.participants?.length > 0 && (
        <div className="bg-white dark:bg-darksurface rounded-card-lg p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold flex items-center gap-2">
              <Users size={18} className="text-primary" /> অংশগ্রহণকারী ({participants.total})
            </h3>
            <span className="text-[10px] text-textsecondary">Live</span>
          </div>
          <div className="space-y-2">
            {participants.participants.map((p) => (
              <div key={p.user_id} className={`flex items-center gap-3 p-2 rounded-xl ${p.user_id === user.id ? "bg-primary/5 border border-primary/20" : ""}`}>
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {p.avatar ? <img src={p.avatar} alt="" className="w-full h-full rounded-full object-cover" /> : p.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                    {p.name}
                    {p.is_creator && (
                      <span className="px-1.5 py-0.5 rounded bg-warning/10 text-warning text-[9px] font-bold flex items-center gap-0.5">
                        <Crown size={8} /> CREATOR
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-textsecondary">
                    {p.status === "joined" ? "প্রস্তুত" : p.status === "started" ? "চলমান" : "সম্পন্ন"}
                  </div>
                </div>
                <div className={`w-2 h-2 rounded-full ${p.status === "submitted" ? "bg-success" : p.status === "started" ? "bg-warning animate-pulse" : "bg-slate-300"}`} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Private Access Modal */}
      <Modal
        open={showAccessModal}
        onClose={() => setShowAccessModal(false)}
        icon={<Lock size={28} />}
        title="Access Code দিন"
        subtitle="এই exam-এ join করতে creator-এর দেওয়া code দিন"
      >
        <input
          type="text"
          value={accessCode}
          onChange={(e) => setAccessCode(e.target.value)}
          placeholder="যেমন: SECRET99"
          autoFocus
          className="w-full h-14 px-4 rounded-input border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono font-bold text-lg focus:border-primary outline-none"
        />
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button onClick={() => setShowAccessModal(false)} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button
            onClick={() => handleJoin(true)}
            disabled={joining || !accessCode.trim()}
            className="h-12 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {joining ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
            Join করুন
          </button>
        </div>
      </Modal>

      {/* Import Questions Modal */}
      {exam && (
        <QuestionBankImportModal
          open={showImportModal}
          onClose={() => setShowImportModal(false)}
          customExamId={exam.id}
          onImported={() => { refetchImported(); refetch(); }}
        />
      )}

      {/* Confirm Remove */}
      <Modal
        open={!!confirmRemove}
        onClose={() => setConfirmRemove(null)}
        icon={<AlertCircle size={28} />}
        title="প্রশ্ন সরাবেন?"
        subtitle={confirmRemove?.question_snapshot?.question_text?.slice(0, 80)}
      >
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmRemove(null)} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold">বাতিল</button>
          <button
            onClick={() => removeMutation.mutate({ examId: exam.id, qId: confirmRemove.id })}
            disabled={removeMutation.isLoading}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {removeMutation.isLoading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
            সরান
          </button>
        </div>
      </Modal>
    </UserLayout>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    }>
      <JoinPageContent />
    </Suspense>
  );
}
