"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Loader2, Trophy, Crown, Medal, Award, TrendingUp, Sparkles,
  Flame, Target, Users, Star, Zap, ChevronRight,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const PERIODS = [
  { value: "all", label: "সর্বকালীন", icon: Trophy },
  { value: "month", label: "মাসিক", icon: Star },
  { value: "week", label: "সাপ্তাহিক", icon: Flame },
];

export default function LeaderboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [period, setPeriod] = useState("all");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", period],
    queryFn: async () => (await api.get(`/leaderboard?period=${period}`)).data.data,
    enabled: !!user,
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const list = data?.leaderboard || [];
  const myRank = data?.my_rank;
  const top3 = list.slice(0, 3);
  const rest = list.slice(3);

  return (
    <UserLayout title="র‍্যাঙ্কিং">
      {/* Hero Header */}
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
          <h1 className="text-2xl font-extrabold mb-1">লিডারবোর্ড</h1>
          <p className="text-sm opacity-90">
            সেরা শিক্ষার্থীদের তালিকা
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur text-xs font-bold">
            <Users size={14} /> মোট {list.length} জন অংশগ্রহণকারী
          </div>
        </div>
      </div>

      {/* Period Tabs */}
      <div className="flex gap-1.5 mb-5 bg-white dark:bg-darksurface rounded-card p-1.5 shadow-card border border-slate-100 dark:border-slate-700">
        {PERIODS.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`flex-1 h-11 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                period === p.value
                  ? "bg-gradient-to-r from-primary to-secondary text-white shadow-md shadow-primary/30"
                  : "text-textsecondary hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={14} />
              {p.label}
            </button>
          );
        })}
      </div>

      {/* My Rank Card */}
      {myRank && (
        <div className="relative bg-gradient-to-r from-primary to-secondary rounded-card-lg p-5 text-white shadow-lg mb-5 overflow-hidden">
          <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur border-2 border-white/40 flex items-center justify-center font-extrabold text-xl shrink-0">
              #{myRank.rank}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium opacity-90 flex items-center gap-1.5">
                <Target size={12} /> আপনার অবস্থান
              </div>
              <div className="text-lg font-bold truncate">{myRank.name}</div>
              <div className="text-xs opacity-90 mt-1">
                {myRank.exams}টি পরীক্ষা সম্পন্ন
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-3xl font-extrabold leading-none">
                {myRank.total_score}
              </div>
              <div className="text-[10px] opacity-90 mt-1">মোট নম্বর</div>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin text-primary" size={28} />
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white dark:bg-darksurface rounded-card-lg p-10 text-center shadow-card border border-slate-100 dark:border-slate-700">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Trophy size={36} className="text-primary" />
          </div>
          <h3 className="text-lg font-bold text-textprimary dark:text-darktext mb-2">
            এখনো কোনো ডেটা নেই
          </h3>
          <p className="text-sm text-textsecondary max-w-md mx-auto">
            প্রথম পরীক্ষা দিয়ে তালিকার শীর্ষে উঠুন! 🚀
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {top3.length > 0 && (
            <div className="mb-6">
              <div className="text-center mb-4">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-xs font-bold">
                  <Crown size={14} /> টপ ৩ চ্যাম্পিয়ন
                </div>
              </div>
              <div className="flex items-end justify-center gap-2">
                {/* 2nd Place */}
                {top3[1] && (
                  <PodiumCard
                    user={top3[1]}
                    rank={2}
                    color="from-slate-300 to-slate-500"
                    icon={<Medal size={22} />}
                    height="h-[180px]"
                  />
                )}
                {/* 1st Place */}
                {top3[0] && (
                  <PodiumCard
                    user={top3[0]}
                    rank={1}
                    color="from-yellow-400 to-yellow-600"
                    icon={<Crown size={28} />}
                    height="h-[220px]"
                    highlight
                  />
                )}
                {/* 3rd Place */}
                {top3[2] && (
                  <PodiumCard
                    user={top3[2]}
                    rank={3}
                    color="from-orange-400 to-orange-600"
                    icon={<Award size={22} />}
                    height="h-[160px]"
                  />
                )}
              </div>
            </div>
          )}

          {/* Rest of the list */}
          {rest.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-2 px-1">
                <h3 className="text-sm font-bold text-textprimary dark:text-darktext flex items-center gap-2">
                  <TrendingUp size={16} className="text-primary" />
                  বাকি র‍্যাঙ্কিং
                </h3>
                <span className="text-xs text-textsecondary">
                  {rest.length} জন
                </span>
              </div>
              {rest.map((u) => (
                <RankRow key={u.user_id} user={u} isMe={u.user_id === user.id} />
              ))}
            </div>
          )}
        </>
      )}
    </UserLayout>
  );
}

function PodiumCard({ user, rank, color, icon, height, highlight }) {
  return (
    <div
      className={`relative flex-1 max-w-[140px] bg-white dark:bg-darksurface rounded-card-lg p-3 shadow-card flex flex-col items-center justify-end ${height} ${
        highlight ? "border-2 border-yellow-400 shadow-yellow-400/20" : "border border-slate-100 dark:border-slate-700"
      } overflow-hidden transition-transform hover:scale-105`}
    >
      {/* Top decoration */}
      {highlight && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-yellow-400 to-yellow-600" />
      )}

      {/* Rank badge */}
      <div
        className={`absolute top-3 left-3 w-8 h-8 rounded-full bg-gradient-to-br ${color} text-white flex items-center justify-center text-xs font-extrabold shadow-lg`}
      >
        {rank}
      </div>

      {/* Icon */}
      <div className={`mb-2 ${highlight ? "text-yellow-500" : "text-slate-400"}`}>
        {icon}
      </div>

      {/* Avatar */}
      <div className="relative mb-2">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-lg border-4 border-white dark:border-slate-700 shadow-lg overflow-hidden">
          {user.avatar ? (
            <img src={user.avatar} alt="" className="w-full h-full object-cover" />
          ) : (
            user.name.charAt(0).toUpperCase()
          )}
        </div>
        {highlight && (
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-yellow-500 flex items-center justify-center shadow-md">
            <Star size={12} className="text-white fill-white" />
          </div>
        )}
      </div>

      {/* Name */}
      <div className="font-bold text-xs text-textprimary dark:text-darktext truncate w-full text-center mb-1">
        {user.name}
      </div>

      {/* Score */}
      <div className={`text-lg font-extrabold ${highlight ? "text-yellow-600 dark:text-yellow-400" : "text-primary"}`}>
        {user.total_score}
      </div>

      {/* Exams count */}
      <div className="text-[10px] text-textsecondary mt-0.5">
        {user.exams}টি পরীক্ষা
      </div>
    </div>
  );
}

function RankRow({ user, isMe }) {
  return (
    <div
      className={`relative bg-white dark:bg-darksurface rounded-card p-3 shadow-card flex items-center gap-3 transition-all hover:shadow-md ${
        isMe
          ? "border-2 border-primary bg-primary/5"
          : "border border-slate-100 dark:border-slate-700"
      }`}
    >
      {isMe && (
        <div className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-primary text-white text-[9px] font-bold shadow-md">
          আপনি
        </div>
      )}

      {/* Rank */}
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center shrink-0">
        <span className="text-sm font-extrabold text-primary">
          #{user.rank}
        </span>
      </div>

      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
        {user.avatar ? (
          <img src={user.avatar} alt="" className="w-full h-full object-cover" />
        ) : (
          user.name.charAt(0).toUpperCase()
        )}
      </div>

      {/* Name */}
      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm text-textprimary dark:text-darktext truncate">
          {user.name}
        </div>
        <div className="text-[11px] text-textsecondary flex items-center gap-1 mt-0.5">
          <Zap size={10} className="text-warning" />
          {user.exams}টি পরীক্ষা
        </div>
      </div>

      {/* Score */}
      <div className="text-right shrink-0">
        <div className="font-extrabold text-base text-primary">
          {user.total_score}
        </div>
        <div className="text-[10px] text-textsecondary">নম্বর</div>
      </div>
    </div>
  );
}
