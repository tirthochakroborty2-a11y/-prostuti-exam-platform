"use client";
import { Suspense, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Loader2, Trophy, Crown, Medal, Award, Users, Clock, ChevronLeft,
  CheckCircle2, Circle, PlayCircle, Send, Sparkles, TrendingUp,
  Eye, EyeOff, AlertCircle,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { getErrorMessage, formatDuration } from "@/lib/utils";

function LeaderboardContent() {
  const { code } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["custom-leaderboard", code],
    queryFn: async () => (await api.get(`/custom-exams/code/${code}/leaderboard`)).data.data,
    enabled: !!user && !!code,
    refetchInterval: 5000, // Live update every 5s
  });

  const publishMutation = useMutation({
    mutationFn: () => api.post(`/custom-exams/code/${code}/publish`),
    onSuccess: () => {
      toast.success("ফলাফল প্রকাশিত হয়েছে! 🎉");
      refetch();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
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
      <UserLayout title="Leaderboard">
        <div className="bg-danger/10 text-danger p-4 rounded-xl text-center">
          Leaderboard পাওয়া যায়নি
        </div>
      </UserLayout>
    );
  }

  const { exam, leaderboard, my_position, can_see_details, is_creator, is_published, total_participants, submitted_count } = data;
  const submitted = leaderboard.filter((u) => u.status === "submitted");
  const inProgress = leaderboard.filter((u) => u.status === "in_progress");
  const notStarted = leaderboard.filter((u) => u.status === "joined");

  const top3 = submitted.slice(0, 3);
  const rest = submitted.slice(3);

  return (
    <UserLayout title="Leaderboard">
      <Link href={`/q/${code}`} className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ChevronLeft size={16} /> Exam Details
      </Link>

      {/* Hero */}
      <div className="relative bg-gradient-to-br from-primary via-secondary to-accent rounded-card-lg p-6 text-white shadow-xl mb-5 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 -left-16 w-40 h-40 rounded-full bg-white/10" />
        <div className="absolute top-4 right-4 opacity-20">
          <Sparkles size={60} />
        </div>
        <div className="relative text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur mb-3">
            <Trophy size={32} />
          </div>
          <h1 className="text-xl font-extrabold mb-1 line-clamp-2">{exam.title}</h1>
          <p className="text-xs opacity-90 mb-4">Code: {exam.code}</p>
          <div className="flex justify-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-full bg-white/20 backdrop-blur text-xs font-bold flex items-center gap-1.5">
              <Users size={12} /> {total_participants} জন join
            </div>
            <div className="px-3 py-1.5 rounded-full bg-white/20 backdrop-blur text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 size={12} /> {submitted_count} submit
            </div>
          </div>
        </div>
      </div>

      {/* Result Not Visible Warning */}
      {!can_see_details && (
        <div className="bg-warning/10 border-2 border-warning/30 rounded-card-lg p-4 mb-4 flex items-start gap-3">
          <EyeOff size={20} className="text-warning shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-warning mb-1">ফলাফল এখনো প্রকাশিত হয়নি</div>
            <div className="text-xs text-textsecondary leading-relaxed">
              {exam.result_visibility === "after_all_submit" && "সবাই submit করলে ফলাফল দেখা যাবে।"}
              {exam.result_visibility === "manual" && (
                is_creator ? "আপনি Publish করলে সবাই দেখতে পারবে।" : "Creator Publish করলে দেখা যাবে।"
              )}
            </div>
          </div>
        </div>
      )}

      {/* Publish Button (creator) */}
      {is_creator && exam.result_visibility === "manual" && !is_published && (
        <button
          onClick={() => publishMutation.mutate()}
          disabled={publishMutation.isLoading}
          className="w-full h-12 rounded-btn bg-gradient-to-r from-success to-primary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-success/30 mb-4 disabled:opacity-60"
        >
          {publishMutation.isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          ফলাফল Publish করুন
        </button>
      )}

      {is_published && (
        <div className="bg-success/10 border border-success/30 rounded-card p-3 mb-4 flex items-center gap-2 text-sm text-success font-medium">
          <CheckCircle2 size={16} /> ফলাফল প্রকাশিত হয়েছে
        </div>
      )}

      {/* My Position */}
      {my_position && (
        <div className="bg-gradient-to-r from-primary to-secondary rounded-card-lg p-4 text-white shadow-lg mb-5">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur border-2 border-white/40 flex items-center justify-center font-extrabold text-lg shrink-0">
              {my_position.status === "submitted" && my_position.rank ? `#${my_position.rank}` : my_position.status === "in_progress" ? "⏳" : "—"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs opacity-90 mb-0.5">আপনার অবস্থান</div>
              <div className="font-bold truncate">{my_position.name}</div>
              <div className="text-xs opacity-90">
                {my_position.status === "submitted" ? "সম্পন্ন" : my_position.status === "in_progress" ? "চলমান" : "এখনো শুরু করেননি"}
              </div>
            </div>
            {my_position.status === "submitted" && my_position.score !== null && (
              <div className="text-right shrink-0">
                <div className="text-2xl font-extrabold">{my_position.score}</div>
                <div className="text-[10px] opacity-90">নম্বর</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top 3 Podium */}
      {top3.length > 0 && can_see_details && (
        <div className="mb-5">
          <div className="text-center mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-xs font-bold">
              <Crown size={14} /> টপ ৩ চ্যাম্পিয়ন
            </div>
          </div>
          <div className="flex items-end justify-center gap-2">
            {top3[1] && <PodiumCard user={top3[1]} rank={2} color="from-slate-300 to-slate-500" icon={<Medal size={22} />} height="h-[170px]" isMe={top3[1].user_id === user.id} />}
            {top3[0] && <PodiumCard user={top3[0]} rank={1} color="from-yellow-400 to-yellow-600" icon={<Crown size={28} />} height="h-[210px]" highlight isMe={top3[0].user_id === user.id} />}
            {top3[2] && <PodiumCard user={top3[2]} rank={3} color="from-orange-400 to-orange-600" icon={<Award size={22} />} height="h-[150px]" isMe={top3[2].user_id === user.id} />}
          </div>
        </div>
      )}

      {/* Rest of submitted */}
      {rest.length > 0 && (
        <div className="space-y-2 mb-4">
          <h3 className="text-sm font-bold text-textprimary dark:text-darktext flex items-center gap-2 px-1">
            <TrendingUp size={16} className="text-primary" /> বাকি র‍্যাঙ্কিং
          </h3>
          {rest.map((u) => (
            <RankRow key={u.user_id} user={u} canSee={can_see_details} isMe={u.user_id === user.id} />
          ))}
        </div>
      )}

      {/* In Progress */}
      {inProgress.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-bold text-textprimary dark:text-darktext flex items-center gap-2 mb-2 px-1">
            <PlayCircle size={16} className="text-warning" /> চলমান ({inProgress.length})
          </h3>
          <div className="space-y-2">
            {inProgress.map((u) => (
              <PendingRow key={u.user_id} user={u} status="in_progress" isMe={u.user_id === user.id} />
            ))}
          </div>
        </div>
      )}

      {/* Not Started */}
      {notStarted.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-bold text-textprimary dark:text-darktext flex items-center gap-2 mb-2 px-1">
            <Circle size={16} className="text-textsecondary" /> এখনো শুরু করেনি ({notStarted.length})
          </h3>
          <div className="space-y-2">
            {notStarted.map((u) => (
              <PendingRow key={u.user_id} user={u} status="joined" isMe={u.user_id === user.id} />
            ))}
          </div>
        </div>
      )}

      {/* Empty */}
      {leaderboard.length === 0 && (
        <div className="bg-white dark:bg-darksurface rounded-card-lg p-10 text-center shadow-card">
          <div className="text-5xl mb-3">👥</div>
          <h3 className="font-bold mb-2">এখনো কেউ join করেনি</h3>
          <p className="text-sm text-textsecondary">
            Share link পাঠান এবং বন্ধুদের invite করুন!
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2 mb-6 mt-4">
        <Link
          href={`/q/${code}`}
          className="h-11 rounded-btn bg-white dark:bg-darksurface border-2 border-slate-200 dark:border-slate-700 text-sm font-bold flex items-center justify-center gap-2"
        >
          <Eye size={16} /> Exam Details
        </Link>
        <Link
          href="/custom-exam"
          className="h-11 rounded-btn bg-primary text-white text-sm font-bold flex items-center justify-center gap-2"
        >
          <Trophy size={16} /> আমার Exams
        </Link>
      </div>
    </UserLayout>
  );
}

function PodiumCard({ user, rank, color, icon, height, highlight, isMe }) {
  return (
    <div className={`relative flex-1 max-w-[140px] bg-white dark:bg-darksurface rounded-card-lg p-3 shadow-card flex flex-col items-center justify-end ${height} ${
      highlight ? "border-2 border-yellow-400 shadow-yellow-400/20" : "border border-slate-100 dark:border-slate-700"
    } ${isMe ? "ring-2 ring-primary" : ""} overflow-hidden`}>
      {highlight && <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-yellow-400 to-yellow-600" />}
      <div className={`absolute top-3 left-3 w-8 h-8 rounded-full bg-gradient-to-br ${color} text-white flex items-center justify-center text-xs font-extrabold shadow-lg`}>
        {rank}
      </div>
      {isMe && (
        <div className="absolute top-3 right-3 px-1.5 py-0.5 rounded-full bg-primary text-white text-[8px] font-bold">
          YOU
        </div>
      )}
      <div className={`mb-2 ${highlight ? "text-yellow-500" : "text-slate-400"}`}>{icon}</div>
      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-lg border-4 border-white dark:border-slate-700 shadow-lg overflow-hidden mb-2">
        {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name.charAt(0).toUpperCase()}
      </div>
      <div className="font-bold text-xs truncate w-full text-center mb-1">{user.name}</div>
      <div className={`text-lg font-extrabold ${highlight ? "text-yellow-600 dark:text-yellow-400" : "text-primary"}`}>
        {user.score}
      </div>
    </div>
  );
}

function RankRow({ user, canSee, isMe }) {
  return (
    <div className={`relative bg-white dark:bg-darksurface rounded-card p-3 shadow-card flex items-center gap-3 ${
      isMe ? "border-2 border-primary bg-primary/5" : "border border-slate-100 dark:border-slate-700"
    }`}>
      {isMe && (
        <div className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-primary text-white text-[9px] font-bold shadow-md">আপনি</div>
      )}
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center shrink-0">
        <span className="text-sm font-extrabold text-primary">#{user.rank}</span>
      </div>
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
        {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm truncate">{user.name}</div>
        {canSee && user.time_taken !== null && (
          <div className="text-[11px] text-textsecondary flex items-center gap-1 mt-0.5">
            <Clock size={10} /> {formatDuration(user.time_taken)}
          </div>
        )}
      </div>
      {canSee && user.score !== null ? (
        <div className="text-right shrink-0">
          <div className="font-extrabold text-base text-primary">{user.score}</div>
          <div className="text-[10px] text-textsecondary">নম্বর</div>
        </div>
      ) : (
        <EyeOff size={16} className="text-textsecondary shrink-0" />
      )}
    </div>
  );
}

function PendingRow({ user, status, isMe }) {
  return (
    <div className={`bg-white dark:bg-darksurface rounded-card p-3 shadow-card flex items-center gap-3 border ${
      isMe ? "border-2 border-primary" : "border-slate-100 dark:border-slate-700"
    }`}>
      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
        {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : user.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm truncate">{user.name}</div>
        <div className={`text-[11px] flex items-center gap-1 mt-0.5 ${
          status === "in_progress" ? "text-warning" : "text-textsecondary"
        }`}>
          {status === "in_progress" ? (
            <><PlayCircle size={10} /> চলমান</>
          ) : (
            <><Circle size={10} /> এখনো শুরু করেনি</>
          )}
        </div>
      </div>
      {status === "in_progress" && (
        <div className="w-2 h-2 rounded-full bg-warning animate-pulse" />
      )}
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    }>
      <LeaderboardContent />
    </Suspense>
  );
}
