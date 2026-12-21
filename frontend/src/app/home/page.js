"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Loader2, TrendingUp, BookOpen, Award, Clock,
  Radio, ChevronRight, FileText, Trophy, Zap,
  Target, Calendar, Sparkles, Activity, Users,
  ArrowUpRight, Star, Flame, Crown, Rocket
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
      const res = await api.get("/exams", {
        params: { exam_type: "live", limit: 5 },
      });
      return res.data.data;
    },
    enabled: !!user,
  });

  const { data: recentExams } = useQuery({
    queryKey: ["recent-exams"],
    queryFn: async () => {
      const res = await api.get("/exams", {
        params: { limit: 6 },
      });
      return res.data.data;
    },
    enabled: !!user,
  });

  const { data: leaderboard } = useQuery({
    queryKey: ["home-leaderboard"],
    queryFn: async () =>
      (await api.get("/leaderboard?period=week")).data.data,
    enabled: !!user,
  });

  const { data: notices } = useQuery({
    queryKey: ["home-notices"],
    queryFn: async () =>
      (await api.get("/notices")).data.data,
    enabled: !!user,
  });

  const { data: myCustomExams } = useQuery({
    queryKey: ["home-custom-exams"],
    queryFn: async () =>
      (await api.get("/custom-exams/mine")).data.data,
    enabled: !!user,
  });

  const { data: joinedCustomExams } = useQuery({
    queryKey: ["home-joined-custom-exams"],
    queryFn: async () =>
      (await api.get("/custom-exams/joined")).data.data,
    enabled: !!user,
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#080d1b]">
        <div className="relative">
          <div className="absolute inset-0 rounded-full blur-xl bg-primary/30 animate-pulse" />
          <Loader2 className="relative animate-spin text-primary" size={38} />
        </div>
      </div>
    );
  }

  const liveExams = liveExamsData?.exams || [];
  const exams = recentExams?.exams || [];
  const topUsers = (leaderboard?.leaderboard || []).slice(0, 3);
  const latestNotices = (notices || []).slice(0, 3);

  const customCount =
    (myCustomExams?.length || 0) +
    (joinedCustomExams?.length || 0);

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "শুভ সকাল"
      : hour < 17
      ? "শুভ অপরাহ্ন"
      : "শুভ সন্ধ্যা";

  return (
    <UserLayout>
      <style jsx global>{`
        @keyframes dashboardFade {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes floatOrb {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(12px, -18px) scale(1.08);
          }
        }

        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }

        @keyframes livePulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(239,68,68,.35);
          }
          50% {
            box-shadow: 0 0 0 7px rgba(239,68,68,0);
          }
        }

        @keyframes softGlow {
          0%, 100% { opacity: .35; }
          50% { opacity: .8; }
        }

        @keyframes iconFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        .dashboard-enter {
          animation: dashboardFade .65s ease both;
        }

        .dashboard-delay-1 { animation-delay: .08s; }
        .dashboard-delay-2 { animation-delay: .16s; }
        .dashboard-delay-3 { animation-delay: .24s; }
        .dashboard-delay-4 { animation-delay: .32s; }
        .dashboard-delay-5 { animation-delay: .40s; }

        .hero-orb {
          animation: floatOrb 7s ease-in-out infinite;
        }

        .hero-orb-2 {
          animation: floatOrb 9s ease-in-out infinite reverse;
        }

        .live-dot {
          animation: livePulse 1.7s infinite;
        }

        .premium-card {
          transition:
            transform .3s ease,
            box-shadow .3s ease,
            border-color .3s ease;
        }

        .premium-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 14px 32px rgba(37,99,235,.10);
          border-color: rgba(59,130,246,.35);
        }

        .quick-action {
          transition: all .3s cubic-bezier(.2,.8,.2,1);
        }

        .quick-action:hover {
          transform: translateY(-5px);
          background: rgba(255,255,255,.30);
        }

        .quick-action:hover .quick-icon {
          transform: rotate(-7deg) scale(1.1);
        }

        .quick-icon {
          transition: transform .3s ease;
        }

        .gradient-shimmer {
          background-size: 200% 100%;
          animation: shimmer 5s linear infinite;
        }

        .section-heading {
          letter-spacing: -.3px;
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="space-y-5 pb-6">

        {/* HERO SECTION */}

        <section className="dashboard-enter relative overflow-hidden rounded-[26px] p-5 sm:p-7 text-white shadow-xl bg-gradient-to-br from-[#1648b8] via-[#3658d6] to-[#8138c8]">

          <div className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />

          <div className="hero-orb absolute -top-16 -right-12 w-52 h-52 rounded-full bg-cyan-300/20 blur-2xl" />

          <div className="hero-orb-2 absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-pink-400/20 blur-3xl" />

          <div className="absolute top-6 right-6 opacity-20 animate-pulse">
            <Sparkles size={75} />
          </div>

          <div className="absolute bottom-5 right-8 opacity-10">
            <Rocket size={85} />
          </div>

          <div className="relative z-10">

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/20 backdrop-blur-md text-[11px] font-semibold mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              Welcome to Prostuti
              <Sparkles size={12} />
            </div>

            <div className="text-sm font-medium text-white/80 mb-1">
              {greeting} 👋
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold mb-2 tracking-tight">
              {user?.name || "শিক্ষার্থী"}
            </h2>

            <p className="text-sm text-white/85 mb-5">
              আজ কী শিখবেন? চলুন নিজের সেরাটা দিয়ে শুরু করি!
            </p>

            <div className="grid grid-cols-3 gap-2.5">

              <Link
                href="/exams"
                className="quick-action group rounded-2xl p-3 bg-white/15 border border-white/20 backdrop-blur-xl text-center"
              >
                <div className="quick-icon mx-auto w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-2">
                  <BookOpen size={19} />
                </div>
                <div className="text-xs font-bold">পরীক্ষা</div>
                <div className="text-[10px] text-white/70 mt-0.5">শুরু করুন</div>
              </Link>

              <Link
                href="/leaderboard"
                className="quick-action group rounded-2xl p-3 bg-white/15 border border-white/20 backdrop-blur-xl text-center"
              >
                <div className="quick-icon mx-auto w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-2">
                  <Trophy size={19} />
                </div>
                <div className="text-xs font-bold">র‍্যাঙ্কিং</div>
                <div className="text-[10px] text-white/70 mt-0.5">দেখুন</div>
              </Link>

              <Link
                href="/custom-exam"
                className="quick-action group rounded-2xl p-3 bg-white/15 border border-white/20 backdrop-blur-xl text-center"
              >
                <div className="quick-icon mx-auto w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-2">
                  <Users size={19} />
                </div>
                <div className="text-xs font-bold">Custom Exam</div>
                <div className="text-[10px] text-white/70 mt-0.5">
                  {customCount > 0 ? `${customCount}টি পরীক্ষা` : "বন্ধুদের সাথে"}
                </div>
              </Link>

            </div>
          </div>
        </section>

        {/* STATISTICS */}

        <section className="dashboard-enter dashboard-delay-1 grid grid-cols-2 sm:grid-cols-4 gap-3">

          {[
            {
              label: "সম্পন্ন পরীক্ষা",
              value: stats?.total_exams || 0,
              icon: BookOpen,
              color: "text-blue-500",
              bg: "bg-blue-500/10",
            },
            {
              label: "সঠিক উত্তর",
              value: stats?.total_correct || 0,
              icon: Target,
              color: "text-emerald-500",
              bg: "bg-emerald-500/10",
            },
            {
              label: "গড় স্কোর",
              value: stats?.average_score || 0,
              icon: TrendingUp,
              color: "text-amber-500",
              bg: "bg-amber-500/10",
            },
            {
              label: "সাপ্তাহিক র‍্যাঙ্ক",
              value: leaderboard?.my_rank?.rank || "—",
              icon: Activity,
              color: "text-purple-500",
              bg: "bg-purple-500/10",
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                style={{ animationDelay: `${index * 80}ms` }}
                className="dashboard-enter premium-card bg-white dark:bg-darksurface rounded-2xl p-3.5 border border-slate-100 dark:border-slate-700 shadow-sm"
              >
                <div className={`w-10 h-10 rounded-xl ${item.bg} ${item.color} flex items-center justify-center mb-3`}>
                  <Icon size={19} />
                </div>

                <div className="text-2xl font-extrabold text-textprimary dark:text-darktext tracking-tight">
                  {item.value}
                </div>

                <div className="text-[11px] font-medium text-textsecondary mt-1">
                  {item.label}
                </div>
              </div>
            );
          })}

        </section>

        {/* LIVE EXAMS */}

        {liveExams.length > 0 && (
          <section className="dashboard-enter dashboard-delay-2">

            <SectionHeader
              icon={<Radio size={19} className="text-danger" />}
              title="লাইভ পরীক্ষা"
              badge="LIVE"
              href="/exams?exam_type=live"
            />

            <div className="space-y-3">
              {liveExams.map((exam, index) => (
                <div
                  key={exam.id}
                  style={{ animationDelay: `${index * 100}ms` }}
                  className="dashboard-enter"
                >
                  <LiveExamCard exam={exam} />
                </div>
              ))}
            </div>

          </section>
        )}

        {/* RECENT EXAMS */}

        <section className="dashboard-enter dashboard-delay-3">

          <SectionHeader
            icon={<Zap size={19} className="text-primary" />}
            title="সাম্প্রতিক পরীক্ষা"
            href="/exams"
          />

          {exams.length === 0 ? (
            <div className="bg-white dark:bg-darksurface rounded-2xl p-8 text-center border border-slate-100 dark:border-slate-700 shadow-sm">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                <BookOpen size={30} className="text-primary" />
              </div>
              <div className="font-bold text-textprimary dark:text-darktext mb-1">
                এখনো কোনো পরীক্ষা নেই
              </div>
              <p className="text-xs text-textsecondary mb-4">
                নতুন পরীক্ষা শুরু করতে প্রস্তুত?
              </p>
              <Link
                href="/exams"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:opacity-90 transition"
              >
                পরীক্ষা দেখুন <ArrowUpRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

              {exams.slice(0, 4).map((exam, index) => (
                <Link
                  key={exam.id}
                  href={`/exam/${exam.id}`}
                  style={{ animationDelay: `${index * 80}ms` }}
                  className="dashboard-enter premium-card group relative overflow-hidden bg-white dark:bg-darksurface rounded-2xl p-4 border border-slate-100 dark:border-slate-700 shadow-sm"
                >

                  <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary via-secondary to-accent gradient-shimmer" />

                  <div className="flex items-start justify-between gap-2">

                    <div className="flex-1 min-w-0">

                      <h4 className="font-bold text-sm text-textprimary dark:text-darktext line-clamp-2 group-hover:text-primary transition-colors">
                        {exam.title}
                      </h4>

                      <div className="flex flex-wrap gap-1.5 mt-2">

                        <span className="text-[10px] px-2 py-1 rounded-lg bg-primary/10 text-primary font-semibold">
                          {exam.classes?.name}
                        </span>

                        {exam.subjects?.name && (
                          <span className="text-[10px] px-2 py-1 rounded-lg bg-secondary/10 text-secondary font-semibold">
                            {exam.subjects.name}
                          </span>
                        )}

                      </div>

                    </div>

                    <div className="w-8 h-8 rounded-lg bg-primary/5 group-hover:bg-primary/10 flex items-center justify-center text-primary transition shrink-0">
                      <ArrowUpRight size={16} />
                    </div>

                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">

                    <InfoItem icon={<FileText size={12} />} value={exam.total_questions} />

                    <InfoItem icon={<Clock size={12} />} value={`${exam.duration} মি.`} />

                    <InfoItem icon={<Award size={12} />} value={exam.total_marks} />

                  </div>

                </Link>
              ))}

            </div>
          )}

        </section>

        {/* LEADERBOARD */}

        {topUsers.length > 0 && (
          <section className="dashboard-enter dashboard-delay-4">

            <SectionHeader
              icon={<Trophy size={19} className="text-amber-500" />}
              title="এই সপ্তাহের সেরা"
              href="/leaderboard"
            />

            <div className="bg-white dark:bg-darksurface rounded-2xl p-4 border border-slate-100 dark:border-slate-700 shadow-sm">

              <div className="flex items-center gap-2 mb-4">
                <Crown size={17} className="text-amber-500" />
                <span className="text-xs font-bold text-textsecondary">
                  WEEKLY TOP PERFORMERS
                </span>
              </div>

              <div className="space-y-4">

                {topUsers.map((u, idx) => (
                  <div
                    key={u.user_id}
                    className="flex items-center gap-3 group"
                  >

                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm text-white shadow-sm ${
                        idx === 0
                          ? "bg-gradient-to-br from-yellow-400 to-amber-600"
                          : idx === 1
                          ? "bg-gradient-to-br from-slate-300 to-slate-500"
                          : "bg-gradient-to-br from-orange-400 to-orange-600"
                      }`}
                    >
                      {idx === 0 ? <Crown size={17} /> : idx + 1}
                    </div>

                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center font-bold text-primary text-sm border-2 border-white dark:border-slate-700">
                      {u.name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-textprimary dark:text-darktext truncate">
                        {u.name}
                      </div>
                      <div className="text-[10px] text-textsecondary mt-0.5">
                        {u.exams}টি পরীক্ষা সম্পন্ন
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-extrabold text-primary text-sm">
                        {u.total_score}
                      </div>
                      <div className="text-[10px] text-textsecondary">
                        নম্বর
                      </div>
                    </div>

                  </div>
                ))}

              </div>

            </div>

          </section>
        )}

        {/* NOTICES */}

        {latestNotices.length > 0 && (
          <section className="dashboard-enter dashboard-delay-5">

            <SectionHeader
              icon={<Calendar size={19} className="text-primary" />}
              title="সাম্প্রতিক নোটিশ"
              href="/notices"
            />

            <div className="space-y-2.5">

              {latestNotices.map((n, index) => (
                <Link
                  key={n.id}
                  href={`/notices/${n.id}`}
                  style={{ animationDelay: `${index * 100}ms` }}
                  className="dashboard-enter premium-card flex items-center gap-3 bg-white dark:bg-darksurface rounded-2xl p-3.5 border border-slate-100 dark:border-slate-700 shadow-sm group"
                >

                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition">
                    <Calendar size={18} />
                  </div>

                  <div className="flex-1 min-w-0">

                    <div className="font-bold text-sm text-textprimary dark:text-darktext line-clamp-1 group-hover:text-primary transition">
                      {n.title}
                    </div>

                    <div className="text-[11px] text-textsecondary line-clamp-1 mt-1">
                      {n.content}
                    </div>

                  </div>

                  <ChevronRight
                    size={17}
                    className="text-textsecondary group-hover:text-primary group-hover:translate-x-1 transition shrink-0"
                  />

                </Link>
              ))}

            </div>

          </section>
        )}

      </div>
    </UserLayout>
  );
}


/* SECTION HEADER */

function SectionHeader({ icon, title, href, badge }) {
  return (
    <div className="flex items-center justify-between mb-3">

      <div className="flex items-center gap-2">

        <div className="w-9 h-9 rounded-xl bg-white dark:bg-darksurface shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center">
          {icon}
        </div>

        <h3 className="section-heading font-extrabold text-[15px] text-textprimary dark:text-darktext">
          {title}
        </h3>

        {badge && (
          <span className="px-2 py-1 rounded-full bg-danger text-white text-[9px] font-extrabold tracking-wider animate-pulse">
            {badge}
          </span>
        )}

      </div>

      <Link
        href={href}
        className="flex items-center gap-1 text-xs font-bold text-primary hover:gap-2 transition-all"
      >
        সব দেখুন <ChevronRight size={14} />
      </Link>

    </div>
  );
}


/* INFO ITEM */

function InfoItem({ icon, value }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] text-textsecondary font-medium">
      {icon}
      {value}
    </span>
  );
}


/* LIVE EXAM CARD */

function LiveExamCard({ exam }) {
  const now = new Date();

  const start = exam.start_at
    ? new Date(exam.start_at)
    : null;

  const end = exam.end_at
    ? new Date(exam.end_at)
    : null;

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
      className="premium-card block relative overflow-hidden rounded-2xl p-4 bg-white dark:bg-darksurface border border-danger/20 shadow-sm group"
    >

      <div className="absolute inset-0 bg-gradient-to-r from-red-500/[0.035] via-transparent to-orange-500/[0.05] pointer-events-none" />

      {status === "live" && (
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-red-500 via-orange-400 to-red-500 gradient-shimmer" />
      )}

      <div className="relative">

        <div className="flex items-start justify-between gap-3">

          <div className="flex-1 min-w-0">

            <div className="flex items-center gap-2 mb-2">

              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                status === "live"
                  ? "bg-red-500/10 text-red-500"
                  : status === "upcoming"
                  ? "bg-amber-500/10 text-amber-500"
                  : "bg-slate-500/10 text-slate-500"
              }`}>
                <Radio size={16} />
              </div>

              <h4 className="font-extrabold text-[15px] text-textprimary dark:text-darktext line-clamp-2">
                {exam.title}
              </h4>

            </div>

            <div className="flex flex-wrap gap-1.5">

              <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-textsecondary text-[10px] font-semibold">
                {exam.classes?.name}
              </span>

              {exam.subjects?.name && (
                <span className="px-2 py-1 rounded-lg bg-primary/10 text-primary text-[10px] font-semibold">
                  {exam.subjects.name}
                </span>
              )}

            </div>

          </div>

          <div className="shrink-0">

            {status === "live" && (
              <span className="live-dot flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                LIVE NOW
              </span>
            )}

            {status === "upcoming" && (
              <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                শীঘ্রই
              </span>
            )}

            {status === "ended" && (
              <span className="px-2.5 py-1 rounded-full bg-slate-500 text-white text-[10px] font-bold">
                শেষ
              </span>
            )}

          </div>

        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">

          <InfoItem icon={<FileText size={12} />} value={`${exam.total_questions} প্রশ্ন`} />

          <InfoItem icon={<Clock size={12} />} value={`${exam.duration} মিনিট`} />

          {timeInfo && (
            <span className={`flex items-center gap-1.5 text-[11px] font-bold ${
              status === "live"
                ? "text-red-500"
                : status === "upcoming"
                ? "text-amber-500"
                : "text-slate-500"
            }`}>
              <Zap size={12} />
              {timeInfo}
            </span>
          )}

          <div className="ml-auto flex items-center gap-1 text-xs font-bold text-primary opacity-0 group-hover:opacity-100 transition">
            দেখুন <ArrowUpRight size={14} />
          </div>

        </div>

      </div>

    </Link>
  );
}
