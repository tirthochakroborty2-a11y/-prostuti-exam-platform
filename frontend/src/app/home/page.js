"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Loader2, TrendingUp, BookOpen, Award, Clock,
  Radio, ChevronRight, FileText, Trophy, Zap,
  Target, Calendar, Sparkles, Activity, Users, Plus,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data: stats } = useQuery({
    queryKey: ["user-stats"],
    queryFn: async () => (await api.get("/user/statistics")).data.data,
    enabled: !!user,
  });

  const { data: liveExamsData } = useQuery({
    queryKey: ["live-exams"],
    queryFn: async () => {
      const res = await api.get("/exams", { params: { exam_type: "live", limit: 5 } });
      return res.data.data;
    },
    enabled: !!user,
  });

  const { data: recentExams } = useQuery({
    queryKey: ["recent-exams"],
    queryFn: async () => {
      const res = await api.get("/exams", { params: { limit: 6 } });
      return res.data.data;
    },
    enabled: !!user,
  });

  const { data: leaderboard } = useQuery({
    queryKey: ["home-leaderboard"],
    queryFn: async () => (await api.get("/leaderboard?period=week")).data.data,
    enabled: !!user,
  });

  const { data: notices } = useQuery({
    queryKey: ["home-notices"],
    queryFn: async () => (await api.get("/notices")).data.data,
    enabled: !!user,
  });

  const { data: myCustomExams } = useQuery({
    queryKey: ["home-custom-exams"],
    queryFn: async () => (await api.get("/custom-exams/mine")).data.data,
    enabled: !!user,
  });

  const { data: joinedCustomExams } = useQuery({
    queryKey: ["home-joined-custom-exams"],
    queryFn: async () => (await api.get("/custom-exams/joined")).data.data,
    enabled: !!user,
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const liveExams = liveExamsData?.exams || [];
  const exams = recentExams?.exams || [];
  const topUsers = (leaderboard?.leaderboard || []).slice(0, 3);
  const latestNotices = (notices || []).slice(0, 3);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "শুভ সকাল" : hour < 17 ? "শুভ অপরাহ্ন" : "শুভ সন্ধ্যা";

  return (
    <UserLayout>
      {/* Hero Welcome */}
      <div className="relative bg-gradient-to-br from-primary via-secondary to-accent rounded-card-lg p-5 text-white shadow-xl mb-4 overflow-hidden">
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-12 w-36 h-36 rounded-full bg-white/10" />
        <div className="absolute top-4 right-4 opacity-20">
          <Sparkles size={60} />
        </div>
        <div className="relative">
          <div className="text-xs font-medium opacity-90 mb-1">
            {greeting} 👋
          </div>
          <h2 className="text-2xl font-bold mb-1.5">
            {user?.name || "শিক্ষার্থী"}
          </h2>
          <p className="text-sm opacity-90 mb-4">
            আজ কী শিখবেন? চলুন শুরু করি!
          </p>

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/exams"
              className="bg-white/20 backdrop-blur rounded-xl p-3 flex flex-col items-center gap-1.5 hover:bg-white/30 transition text-center"
            >
              <div className="w-9 h-9 rounded-lg bg-white/30 flex items-center justify-center">
                <BookOpen size={16} />
              </div>
              <div>
                <div className="text-xs font-bold">পরীক্ষা</div>
                <div className="text-[10px] opacity-80">শুরু করুন</div>
              </div>
            </Link>
            <Link
              href="/leaderboard"
              className="bg-white/20 backdrop-blur rounded-xl p-3 flex flex-col items-center gap-1.5 hover:bg-white/30 transition text-center"
            >
              <div className="w-9 h-9 rounded-lg bg-white/30 flex items-center justify-center">
                <Trophy size={16} />
              </div>
              <div>
                <div className="text-xs font-bold">র‍্যাঙ্কিং</div>
                <div className="text-[10px] opacity-80">দেখুন</div>
              </div>
            </Link>
            <Link
              href="/custom-exam"
              className="bg-white/20 backdrop-blur rounded-xl p-3 flex flex-col items-center gap-1.5 hover:bg-white/30 transition text-center relative"
            >
              <div className="w-9 h-9 rounded-lg bg-white/30 flex items-center justify-center">
                <Users size={16} />
              </div>
              <div>
                <div className="text-xs font-bold">Custom Exam</div>
                <div className="text-[10px] opacity-80">
                  {(myCustomExams?.length || 0) + (joinedCustomExams?.length || 0) > 0
                    ? `${(myCustomExams?.length || 0) + (joinedCustomExams?.length || 0)}টি`
                    : "বন্ধুদের সাথে"}
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
            <BookOpen size={15} className="text-primary" />
          </div>
          <div className="text-xl font-bold text-textprimary dark:text-darktext">
            {stats?.total_exams || 0}
          </div>
          <div className="text-[10px] text-textsecondary">সম্পন্ন পরীক্ষা</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center mb-2">
            <Target size={15} className="text-success" />
          </div>
          <div className="text-xl font-bold text-textprimary dark:text-darktext">
            {stats?.total_correct || 0}
          </div>
          <div className="text-[10px] text-textsecondary">সঠিক উত্তর</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center mb-2">
            <TrendingUp size={15} className="text-warning" />
          </div>
          <div className="text-xl font-bold text-textprimary dark:text-darktext">
            {stats?.average_score || 0}
          </div>
          <div className="text-[10px] text-textsecondary">গড় স্কোর</div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center mb-2">
            <Activity size={15} className="text-accent" />
          </div>
          <div className="text-xl font-bold text-textprimary dark:text-darktext">
            {leaderboard?.my_rank?.rank || "—"}
          </div>
          <div className="text-[10px] text-textsecondary">সাপ্তাহিক র‍্যাঙ্ক</div>
        </div>
      </div>

      {/* ⭐ LIVE EXAMS SECTION */}
      {liveExams.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Radio size={18} className="text-danger" />
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-danger animate-ping" />
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-danger" />
              </div>
              <h3 className="font-bold text-textprimary dark:text-darktext">
                লাইভ পরীক্ষা
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-danger text-white text-[10px] font-bold">
                LIVE
              </span>
            </div>
            <Link
              href="/exams?exam_type=live"
              className="text-xs font-bold text-primary flex items-center gap-1"
            >
              সব দেখুন <ChevronRight size={14} />
            </Link>
          </div>

          <div className="space-y-3">
            {liveExams.map((exam) => (
              <LiveExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        </div>
      )}

      {/* Featured/Recent Exams */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-primary" />
            <h3 className="font-bold text-textprimary dark:text-darktext">
              সাম্প্রতিক পরীক্ষা
            </h3>
          </div>
          <Link href="/exams" className="text-xs font-bold text-primary flex items-center gap-1">
            সব দেখুন <ChevronRight size={14} />
          </Link>
        </div>

        {exams.length === 0 ? (
          <div className="bg-white dark:bg-darksurface rounded-card p-8 text-center shadow-card">
            <div className="text-4xl mb-2">📚</div>
            <div className="text-sm text-textsecondary mb-3">এখনো কোনো পরীক্ষা নেই</div>
            <Link href="/exams" className="inline-block px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold">
              পরীক্ষা দেখুন
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {exams.slice(0, 4).map((exam) => (
              <Link
                key={exam.id}
                href={`/exam/${exam.id}`}
                className="group bg-white dark:bg-darksurface rounded-card-lg p-4 shadow-card border border-slate-100 dark:border-slate-700 hover:border-primary/40 hover:shadow-lg transition-all overflow-hidden relative"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary" />
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-textprimary dark:text-darktext line-clamp-2 group-hover:text-primary transition">
                      {exam.title}
                    </h4>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
                        {exam.classes?.name}
                      </span>
                      {exam.subjects?.name && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary/10 text-secondary font-medium">
                          {exam.subjects.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-[11px] text-textsecondary">
                  <span className="flex items-center gap-1">
                    <FileText size={11} /> {exam.total_questions}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={11} /> {exam.duration} মি.
                  </span>
                  <span className="flex items-center gap-1">
                    <Award size={11} /> {exam.total_marks}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Weekly Leaderboard */}
      {topUsers.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Trophy size={18} className="text-warning" />
              <h3 className="font-bold text-textprimary dark:text-darktext">
                এই সপ্তাহের সেরা
              </h3>
            </div>
            <Link href="/leaderboard" className="text-xs font-bold text-primary flex items-center gap-1">
              সব দেখুন <ChevronRight size={14} />
            </Link>
          </div>
          <div className="bg-white dark:bg-darksurface rounded-card-lg shadow-card border border-slate-100 dark:border-slate-700 p-4">
            <div className="space-y-3">
              {topUsers.map((u, idx) => (
                <div key={u.user_id} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    idx === 0 ? "bg-gradient-to-br from-yellow-400 to-yellow-600 text-white" :
                    idx === 1 ? "bg-gradient-to-br from-slate-300 to-slate-500 text-white" :
                    "bg-gradient-to-br from-orange-400 to-orange-600 text-white"
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">{u.name}</div>
                    <div className="text-[10px] text-textsecondary">{u.exams}টি পরীক্ষা</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-primary text-sm">{u.total_score}</div>
                    <div className="text-[10px] text-textsecondary">নম্বর</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Notices */}
      {latestNotices.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-primary" />
              <h3 className="font-bold text-textprimary dark:text-darktext">
                সাম্প্রতিক নোটিশ
              </h3>
            </div>
            <Link href="/notices" className="text-xs font-bold text-primary flex items-center gap-1">
              সব দেখুন <ChevronRight size={14} />
            </Link>
          </div>
          <div className="space-y-2">
            {latestNotices.map((n) => (
              <Link
                key={n.id}
                href={`/notices/${n.id}`}
                className="block bg-white dark:bg-darksurface rounded-card p-3 shadow-card border border-slate-100 dark:border-slate-700 hover:border-primary/40 transition"
              >
                <div className="flex items-start gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Calendar size={14} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-textprimary dark:text-darktext line-clamp-1">
                      {n.title}
                    </div>
                    <div className="text-[11px] text-textsecondary line-clamp-1 mt-0.5">
                      {n.content}
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-textsecondary shrink-0 mt-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </UserLayout>
  );
}

function LiveExamCard({ exam }) {
  const now = new Date();
  const start = exam.start_at ? new Date(exam.start_at) : null;
  const end = exam.end_at ? new Date(exam.end_at) : null;

  let status = "live";
  let timeInfo = "";

  if (start && now < start) {
    status = "upcoming";
    const diff = Math.floor((start - now) / 1000 / 60);
    if (diff < 60) timeInfo = `${diff} মিনিট বাকি`;
    else if (diff < 1440) timeInfo = `${Math.floor(diff / 60)} ঘণ্টা বাকি`;
    else timeInfo = `${Math.floor(diff / 1440)} দিন বাকি`;
  } else if (end && now > end) {
    status = "ended";
    timeInfo = "শেষ হয়েছে";
  } else if (end) {
    const diff = Math.floor((end - now) / 1000 / 60);
    if (diff < 60) timeInfo = `${diff} মিনিট বাকি`;
    else timeInfo = `${Math.floor(diff / 60)} ঘণ্টা বাকি`;
  }

  return (
    <Link
      href={`/exam/${exam.id}`}
      className="block bg-gradient-to-r from-danger/5 to-warning/5 dark:from-danger/10 dark:to-warning/10 rounded-card-lg p-4 shadow-card border-2 border-danger/20 hover:border-danger/40 transition-all relative overflow-hidden"
    >
      <div className="absolute top-3 right-3">
        {status === "live" && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-danger text-white text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE NOW
          </span>
        )}
        {status === "upcoming" && (
          <span className="px-2 py-0.5 rounded-full bg-warning text-white text-[10px] font-bold">
            শীঘ্রই
          </span>
        )}
        {status === "ended" && (
          <span className="px-2 py-0.5 rounded-full bg-slate-500 text-white text-[10px] font-bold">
            শেষ
          </span>
        )}
      </div>

      <div className="pr-20">
        <div className="font-bold text-[15px] text-textprimary dark:text-darktext mb-1">
          {exam.title}
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] mb-2">
          <span className="px-2 py-0.5 rounded bg-white/70 dark:bg-slate-800 text-textsecondary font-medium">
            {exam.classes?.name}
          </span>
          {exam.subjects?.name && (
            <span className="px-2 py-0.5 rounded bg-white/70 dark:bg-slate-800 text-textsecondary font-medium">
              {exam.subjects.name}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-textsecondary">
          <span className="flex items-center gap-1">
            <FileText size={12} /> {exam.total_questions}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} /> {exam.duration} মি.
          </span>
          {timeInfo && (
            <span className={`flex items-center gap-1 font-bold ${status === "live" ? "text-danger" : "text-warning"}`}>
              <Zap size={12} /> {timeInfo}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
