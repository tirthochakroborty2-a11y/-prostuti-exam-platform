"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Plus, Loader2, Trophy, Users, Clock, Globe, Lock, Mail,
  Play, Calendar, FileText, ChevronRight, Copy, Crown, Medal,
  Award, TrendingUp, Eye, Send, CheckCircle2, Target, Zap,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";

const ACCESS_ICONS = { public: Globe, private: Lock, email_selected: Mail };
const ACCESS_LABELS = { public: "পাবলিক", private: "প্রাইভেট", email_selected: "ইমেইল" };
const ACCESS_COLORS = {
  public: "from-emerald-500 to-teal-500",
  private: "from-amber-500 to-orange-500",
  email_selected: "from-purple-500 to-pink-500",
};

export default function MyCustomExamsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState("created");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data: myExams, isLoading, refetch } = useQuery({
    queryKey: ["my-custom-exams"],
    queryFn: async () => (await api.get("/custom-exams/mine")).data.data,
    enabled: !!user,
  });

  const { data: joinedExams } = useQuery({
    queryKey: ["joined-custom-exams"],
    queryFn: async () => (await api.get("/custom-exams/joined")).data.data,
    enabled: !!user,
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  async function handlePublish(code) {
    if (!confirm("ফলাফল publish করবেন? সবাই দেখতে পারবে।")) return;
    try {
      await api.post(`/custom-exams/code/${code}/publish`);
      toast.success("ফলাফল প্রকাশিত হয়েছে!");
      refetch();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Error");
    }
  }

  return (
    <UserLayout title="Custom Exam">
      {/* Header */}
      <div className="relative bg-gradient-to-br from-primary via-secondary to-accent rounded-card-lg p-5 text-white shadow-xl mb-5 overflow-hidden">
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-12 w-36 h-36 rounded-full bg-white/10" />
        <div className="relative">
          <div className="text-xs opacity-90 mb-1">বন্ধুদের সাথে প্রতিযোগিতা</div>
          <h2 className="text-2xl font-bold mb-3">Custom Exam</h2>
          <div className="flex gap-2">
            <Link
              href="/custom-exam/create"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-primary font-bold text-sm hover:bg-white/95 transition shadow-lg"
            >
              <Plus size={16} /> নতুন Exam তৈরি
            </Link>
            <Link
              href="/exams"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/20 backdrop-blur text-white font-bold text-sm hover:bg-white/30 transition"
            >
              <Play size={16} /> সব পরীক্ষা
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 mb-5 bg-white dark:bg-darksurface rounded-card p-1.5 shadow-card border border-slate-100 dark:border-slate-700">
        <button
          onClick={() => setActiveTab("created")}
          className={`flex-1 h-11 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === "created"
              ? "bg-gradient-to-r from-primary to-secondary text-white shadow-md"
              : "text-textsecondary"
          }`}
        >
          <Trophy size={14} /> আমার তৈরি ({myExams?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab("joined")}
          className={`flex-1 h-11 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === "joined"
              ? "bg-gradient-to-r from-primary to-secondary text-white shadow-md"
              : "text-textsecondary"
          }`}
        >
          <Users size={14} /> যেখানে join করেছি ({joinedExams?.length || 0})
        </button>
      </div>

      {activeTab === "created" && (
        <>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-primary" size={28} />
            </div>
          ) : !myExams?.length ? (
            <div className="bg-white dark:bg-darksurface rounded-card-lg p-10 text-center shadow-card border border-slate-100 dark:border-slate-700">
              <div className="text-5xl mb-3">📝</div>
              <h3 className="font-bold mb-2">এখনো কোনো exam তৈরি করেননি</h3>
              <p className="text-sm text-textsecondary mb-4">
                প্রথম custom exam বানান এবং বন্ধুদের challenge করুন!
              </p>
              <Link
                href="/custom-exam/create"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold"
              >
                <Plus size={16} /> প্রথম Exam বানান
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} onPublish={handlePublish} />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "joined" && (
        <>
          {!joinedExams?.length ? (
            <div className="bg-white dark:bg-darksurface rounded-card-lg p-10 text-center shadow-card border border-slate-100 dark:border-slate-700">
              <div className="text-5xl mb-3">👥</div>
              <h3 className="font-bold mb-2">এখনো কোনো exam-এ join করেননি</h3>
              <p className="text-sm text-textsecondary">
                বন্ধুদের share করা link দিয়ে join করুন!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {joinedExams.map((exam) => (
                <div
                  key={exam.id}
                  className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Link
                      href={`/q/${exam.code}`}
                      className="flex-1 min-w-0 hover:text-primary transition"
                    >
                      <div className="font-bold text-sm truncate">{exam.title}</div>
                      <div className="text-xs text-textsecondary mt-0.5">
                        {exam.code} · {exam.question_count} প্রশ্ন · {exam.duration} মি.
                      </div>
                    </Link>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      exam.my_attempt_status === "submitted" ? "bg-success/10 text-success" :
                      exam.my_attempt_status === "in_progress" ? "bg-warning/10 text-warning" :
                      "bg-slate-100 dark:bg-slate-700 text-textsecondary"
                    }`}>
                      {exam.my_attempt_status === "submitted" ? "সম্পন্ন" :
                       exam.my_attempt_status === "in_progress" ? "চলমান" :
                       "শুরু করেনি"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/q/${exam.code}`}
                      className="flex-1 h-9 rounded-lg bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Eye size={12} /> Exam Details
                    </Link>
                    {exam.my_attempt_id && exam.my_attempt_status === "submitted" && (
                      <Link
                        href={`/q/${exam.code}/result?attempt=${exam.my_attempt_id}`}
                        className="flex-1 h-9 rounded-lg bg-success text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Trophy size={12} /> ফলাফল
                      </Link>
                    )}
                    {exam.my_attempt_id && exam.my_attempt_status === "in_progress" && (
                      <Link
                        href={`/q/${exam.code}/take?attempt=${exam.my_attempt_id}`}
                        className="flex-1 h-9 rounded-lg bg-warning text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Play size={12} /> চালিয়ে যান
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </UserLayout>
  );
}

function ExamCard({ exam, onPublish }) {
  const AccessIcon = ACCESS_ICONS[exam.access_type] || Globe;
  const accessColor = ACCESS_COLORS[exam.access_type] || "from-emerald-500 to-teal-500";

  return (
    <div className="bg-white dark:bg-darksurface rounded-card-lg shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden">
      {/* Header */}
      <div className={`h-1.5 bg-gradient-to-r ${accessColor}`} />
      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h3 className="font-bold text-textprimary dark:text-darktext truncate">
                {exam.title}
              </h3>
              <span className={`px-2 py-0.5 rounded-full bg-gradient-to-r ${accessColor} text-white text-[10px] font-bold flex items-center gap-1`}>
                <AccessIcon size={10} />
                {ACCESS_LABELS[exam.access_type]}
              </span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <code className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                {exam.code}
              </code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(exam.code);
                  toast.success("Code কপি হয়েছে!");
                }}
                className="p-1 rounded hover:bg-primary/10 text-primary"
              >
                <Copy size={12} />
              </button>
            </div>
          </div>
          <Link
            href={`/q/${exam.code}`}
            className="p-2 rounded-lg hover:bg-primary/10 text-primary shrink-0"
            title="Exam Details"
          >
            <Eye size={18} />
          </Link>
        </div>

        {/* Stats */}
        <div className="flex flex-wrap gap-3 text-xs text-textsecondary mb-3">
          <span className="flex items-center gap-1">
            <FileText size={12} /> {exam.question_count} প্রশ্ন
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} /> {exam.duration} মি.
          </span>
          <span className="flex items-center gap-1">
            <Users size={12} /> {exam.participant_count} জন join
          </span>
          <span className="flex items-center gap-1 text-success">
            <CheckCircle2 size={12} /> {exam.submitted_count} submit
          </span>
        </div>

        {/* Winner Card */}
        {exam.winner ? (
          <div className="bg-gradient-to-r from-yellow-400/10 to-orange-500/10 border-2 border-yellow-500/30 rounded-xl p-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center text-white shadow-md relative shrink-0">
                {exam.winner.avatar ? (
                  <img src={exam.winner.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  exam.winner.name.charAt(0).toUpperCase()
                )}
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-yellow-500 flex items-center justify-center shadow">
                  <Crown size={10} className="text-white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-bold text-yellow-600 dark:text-yellow-400 uppercase tracking-wide">
                  🏆 বিজয়ী
                </div>
                <div className="font-bold text-sm text-textprimary dark:text-darktext truncate">
                  {exam.winner.name}
                </div>
                <div className="text-xs text-textsecondary">
                  Score: <span className="font-bold text-primary">{exam.winner.score}</span>
                  {exam.winner.time_taken && (
                    <> · Time: {Math.floor(exam.winner.time_taken / 60)}:{String(exam.winner.time_taken % 60).padStart(2, "0")}</>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : exam.participant_count === 1 ? (
          <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 mb-3 text-center text-xs text-textsecondary">
            🔗 Link share করুন — বন্ধুদের invite করুন!
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 mb-3 text-center text-xs text-textsecondary">
            ⏳ কেউ এখনো পরীক্ষা দেননি
          </div>
        )}

        {/* Top 3 */}
        {exam.top3 && exam.top3.length > 1 && (
          <div className="mb-3">
            <div className="text-[11px] font-bold text-textsecondary uppercase tracking-wide mb-2">
              টপ ৩
            </div>
            <div className="space-y-1.5">
              {exam.top3.map((u) => (
                <div key={u.rank} className="flex items-center gap-2 text-xs">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${
                    u.rank === 1 ? "bg-yellow-500" :
                    u.rank === 2 ? "bg-slate-400" :
                    "bg-orange-500"
                  }`}>
                    {u.rank}
                  </div>
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px] shrink-0">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 truncate font-medium text-textprimary dark:text-darktext">
                    {u.name}
                  </div>
                  <div className="font-bold text-primary shrink-0">{u.score}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Average */}
        {exam.submitted_count > 0 && (
          <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800 rounded-lg p-2 mb-3">
            <span className="text-textsecondary flex items-center gap-1.5">
              <TrendingUp size={12} /> গড় স্কোর
            </span>
            <span className="font-bold text-primary">{exam.avg_score}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Link
            href={`/q/${exam.code}`}
            className="flex-1 h-10 rounded-xl bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Play size={14} /> Exam Details
          </Link>
          <Link
            href={`/q/${exam.code}/leaderboard`}
            className="flex-1 h-10 rounded-xl bg-secondary text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Trophy size={14} /> Leaderboard
          </Link>
          {exam.result_visibility === "manual" && !exam.result_published_at && exam.submitted_count > 0 && (
            <button
              onClick={() => onPublish(exam.code)}
              className="h-10 px-3 rounded-xl bg-warning text-white text-xs font-bold flex items-center justify-center gap-1.5"
              title="Publish Result"
            >
              <Send size={14} />
            </button>
          )}
        </div>

        {/* Status messages */}
        {exam.result_visibility === "manual" && exam.result_published_at && (
          <div className="mt-2 text-[10px] text-success flex items-center gap-1 font-medium">
            <CheckCircle2 size={11} /> ফলাফল প্রকাশিত হয়েছে
          </div>
        )}
        {exam.result_visibility === "after_all_submit" && exam.submitted_count < exam.participant_count && (
          <div className="mt-2 text-[10px] text-warning flex items-center gap-1 font-medium">
            <Clock size={11} /> সবাই শেষ করলে ফলাফল দেখাবে ({exam.submitted_count}/{exam.participant_count})
          </div>
        )}
      </div>
    </div>
  );
}
