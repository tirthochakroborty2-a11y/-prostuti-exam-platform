"use client";
import { useEffect, useState } from "react";
import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search, SlidersHorizontal, Clock, FileText, Award, X, Loader2,
  ChevronDown, Radio, Zap, Plus,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";

const CATEGORY_LABELS = {
  board_questions: "বোর্ড প্রশ্ন",
  normal_practice: "প্র্যাকটিস",
  chapter_exam: "চ্যাপ্টার পরীক্ষা",
  full_subject_practice: "পূর্ণ বিষয় প্র্যাকটিস",
  full_subject_exam: "মডেল টেস্ট",
};

const CATEGORY_COLORS = {
  board_questions: "from-blue-500 to-indigo-500",
  normal_practice: "from-emerald-500 to-teal-500",
  chapter_exam: "from-amber-500 to-orange-500",
  full_subject_practice: "from-purple-500 to-pink-500",
  full_subject_exam: "from-rose-500 to-red-500",
};

function ExamsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const [classId, setClassId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [partId, setPartId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [examTypeFilter, setExamTypeFilter] = useState(searchParams.get("exam_type") || "");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data: classes } = useQuery({
    queryKey: ["filter-classes"],
    queryFn: async () => (await api.get("/filters/classes")).data.data,
  });

  const { data: groups } = useQuery({
    queryKey: ["filter-groups", classId],
    queryFn: async () => (await api.get(`/filters/groups?class_id=${classId}`)).data.data,
    enabled: !!classId,
  });

  const { data: subjects } = useQuery({
    queryKey: ["filter-subjects", classId, groupId],
    queryFn: async () => {
      const params = new URLSearchParams({ class_id: classId });
      if (groupId) params.append("group_id", groupId);
      return (await api.get(`/filters/subjects?${params}`)).data.data;
    },
    enabled: !!classId,
  });

  const selectedSubject = subjects?.find((s) => s.id === subjectId);
  const subjectParts = selectedSubject?.subject_parts || [];

  const { data: examsData, isLoading } = useQuery({
    queryKey: ["public-exams", classId, groupId, subjectId, partId, categoryId, examTypeFilter, search, page],
    queryFn: async () => {
      const params = { page, limit: 12 };
      if (classId) params.class_id = classId;
      if (groupId) params.group_id = groupId;
      if (subjectId) params.subject_id = subjectId;
      if (partId) params.part_id = partId;
      if (categoryId) params.content_category = categoryId;
      if (examTypeFilter) params.exam_type = examTypeFilter;
      if (search) params.search = search;
      const res = await api.get("/exams", { params });
      return res.data.data;
    },
    enabled: !!user,
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  function resetDependents(level) {
    if (level === "class") { setGroupId(""); setSubjectId(""); setPartId(""); }
    else if (level === "group") { setSubjectId(""); setPartId(""); }
    else if (level === "subject") { setPartId(""); }
    setPage(1);
  }

  function clearAll() {
    setClassId(""); setGroupId(""); setSubjectId(""); setPartId("");
    setCategoryId(""); setExamTypeFilter(""); setSearch(""); setPage(1);
  }

  const hasFilters = classId || groupId || subjectId || partId || categoryId || examTypeFilter || search;
  const examCount = examsData?.pagination?.total || 0;

  return (
    <UserLayout title="পরীক্ষা">
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-2xl font-bold text-textprimary dark:text-darktext">
            {examTypeFilter === "live" ? "লাইভ পরীক্ষা" : "পরীক্ষা খুঁজুন"}
          </h2>
          <Link
            href="/custom-exam/create"
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
          >
            <Plus size={14} /> Custom Exam
          </Link>
        </div>
        <p className="text-sm text-textsecondary mt-0.5">
          {examCount > 0 ? `${examCount}টি পরীক্ষা পাওয়া গেছে` : "ফিল্টার দিয়ে পরীক্ষা খুঁজুন"}
        </p>
      </div>

      {/* Live Toggle */}
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => { setExamTypeFilter(""); setPage(1); }}
          className={`flex-1 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            !examTypeFilter
              ? "bg-primary text-white shadow-md"
              : "bg-white dark:bg-darksurface border border-slate-200 dark:border-slate-700 text-textsecondary"
          }`}
        >
          সব পরীক্ষা
        </button>
        <button
          onClick={() => { setExamTypeFilter("live"); setPage(1); }}
          className={`flex-1 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            examTypeFilter === "live"
              ? "bg-danger text-white shadow-md"
              : "bg-white dark:bg-darksurface border border-slate-200 dark:border-slate-700 text-textsecondary"
          }`}
        >
          <Radio size={14} className={examTypeFilter === "live" ? "animate-pulse" : ""} />
          লাইভ পরীক্ষা
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-textsecondary" />
        <input
          type="text"
          placeholder="পরীক্ষার নাম খুঁজুন..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full h-12 pl-12 pr-12 rounded-input border-2 border-borderlight dark:border-slate-700 bg-white dark:bg-darksurface text-sm outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(79,70,229,0.10)] transition-all"
        />
        {search && (
          <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <X size={14} className="text-textsecondary" />
          </button>
        )}
      </div>

      <button
        onClick={() => setShowFilters(!showFilters)}
        className="w-full mb-3 h-11 px-4 rounded-input bg-white dark:bg-darksurface border-2 border-borderlight dark:border-slate-700 flex items-center justify-between text-sm font-medium"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-primary" />
          ফিল্টার
          {hasFilters && (
            <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">সক্রিয়</span>
          )}
        </span>
        <ChevronDown size={16} className={`text-textsecondary transition-transform ${showFilters ? "rotate-180" : ""}`} />
      </button>

      {showFilters && (
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4 space-y-3">
          {/* Class */}
          <div>
            <label className="block text-xs font-bold text-textsecondary mb-1.5 uppercase tracking-wide">ক্লাস</label>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => { setClassId(""); resetDependents("class"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${!classId ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>সব</button>
              {classes?.map((c) => (
                <button key={c.id} onClick={() => { setClassId(c.id); resetDependents("class"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${classId === c.id ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Group */}
          {groups?.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-textsecondary mb-1.5 uppercase tracking-wide">গ্রুপ</label>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => { setGroupId(""); resetDependents("group"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${!groupId ? "bg-secondary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>সব</button>
                {groups.map((g) => (
                  <button key={g.id} onClick={() => { setGroupId(g.id); resetDependents("group"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${groupId === g.id ? "bg-secondary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                    {g.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subject */}
          {subjects?.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-textsecondary mb-1.5 uppercase tracking-wide">বিষয়</label>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => { setSubjectId(""); resetDependents("subject"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${!subjectId ? "bg-accent text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>সব</button>
                {subjects.map((s) => (
                  <button key={s.id} onClick={() => { setSubjectId(s.id); resetDependents("subject"); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${subjectId === s.id ? "bg-accent text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Part (only if subject has parts) */}
          {subjectParts.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-textsecondary mb-1.5 uppercase tracking-wide">পার্ট</label>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => { setPartId(""); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${!partId ? "bg-warning text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>সব</button>
                {subjectParts.map((p) => (
                  <button key={p.id} onClick={() => { setPartId(p.id); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${partId === p.id ? "bg-warning text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-textsecondary mb-1.5 uppercase tracking-wide">পরীক্ষার ধরন</label>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => { setCategoryId(""); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${!categoryId ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>সব</button>
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <button key={v} onClick={() => { setCategoryId(v); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${categoryId === v ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-textsecondary"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {hasFilters && (
            <button onClick={clearAll} className="w-full h-9 rounded-lg bg-danger/10 text-danger text-xs font-bold flex items-center justify-center gap-1.5">
              <X size={14} /> সব ফিল্টার মুছুন
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin text-primary" size={28} />
        </div>
      ) : examsData?.exams?.length === 0 ? (
        <div className="bg-white dark:bg-darksurface rounded-card p-10 text-center shadow-card">
          <div className="text-5xl mb-3">📋</div>
          <div className="font-bold mb-1">কোনো পরীক্ষা নেই</div>
          <div className="text-sm text-textsecondary mb-4">এই ফিল্টারে কোনো পরীক্ষা পাওয়া যায়নি।</div>
          {hasFilters && (
            <button onClick={clearAll} className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold">ফিল্টার রিসেট করুন</button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {examsData.exams.map((exam) => {
            const catColor = CATEGORY_COLORS[exam.content_category] || "from-primary to-secondary";
            const isLive = exam.exam_type === "live";
            const now = new Date();
            const start = exam.start_at ? new Date(exam.start_at) : null;
            const end = exam.end_at ? new Date(exam.end_at) : null;
            const liveStatus = isLive
              ? (start && now < start ? "upcoming" : end && now > end ? "ended" : "live")
              : null;

            return (
              <Link
                key={exam.id}
                href={`/exam/${exam.id}`}
                className={`block bg-white dark:bg-darksurface rounded-card-lg shadow-card border overflow-hidden transition-all group ${
                  isLive
                    ? "border-danger/30 hover:border-danger/60"
                    : "border-slate-100 dark:border-slate-700 hover:border-primary/30"
                }`}
              >
                <div className={`h-1.5 bg-gradient-to-r ${isLive ? "from-danger to-warning" : catColor}`} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {isLive && liveStatus === "live" && (
                          <span className="px-2 py-0.5 rounded-full bg-danger text-white text-[10px] font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            LIVE NOW
                          </span>
                        )}
                        {isLive && liveStatus === "upcoming" && (
                          <span className="px-2 py-0.5 rounded-full bg-warning text-white text-[10px] font-bold flex items-center gap-1">
                            <Zap size={10} /> শীঘ্রই
                          </span>
                        )}
                        {isLive && liveStatus === "ended" && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-500 text-white text-[10px] font-bold">
                            শেষ
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full bg-gradient-to-r ${catColor} text-white text-[10px] font-bold`}>
                          {CATEGORY_LABELS[exam.content_category]}
                        </span>
                      </div>
                      <h3 className={`font-bold text-[15px] leading-tight group-hover:text-primary transition ${isLive ? "text-danger" : "text-textprimary dark:text-darktext"}`}>
                        {exam.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-textsecondary font-medium">{exam.classes?.name}</span>
                    {exam.groups?.name && <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-textsecondary font-medium">{exam.groups.name}</span>}
                    {exam.subjects?.name && <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-textsecondary font-medium">{exam.subjects.name}</span>}
                    {exam.subject_parts?.name && <span className="px-2 py-0.5 rounded bg-warning/20 text-warning font-medium">{exam.subject_parts.name}</span>}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700">
                    <div className="flex gap-3 text-xs text-textsecondary">
                      <span className="flex items-center gap-1"><FileText size={13} className="text-primary" />{exam.total_questions}</span>
                      <span className="flex items-center gap-1"><Clock size={13} className="text-primary" />{exam.duration} মি.</span>
                      <span className="flex items-center gap-1"><Award size={13} className="text-primary" />{exam.total_marks}</span>
                    </div>
                    <span className={`text-xs font-bold group-hover:translate-x-1 transition-transform ${isLive ? "text-danger" : "text-primary"}`}>
                      {isLive && liveStatus === "ended" ? "ফলাফল দেখুন →" : "শুরু করুন →"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {examsData?.pagination && examsData.pagination.total_pages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="h-9 px-4 rounded-lg bg-white dark:bg-darksurface border border-slate-200 dark:border-slate-700 text-xs font-medium disabled:opacity-40">পূর্ববর্তী</button>
          <span className="text-textsecondary text-xs">পেজ {page} / {examsData.pagination.total_pages}</span>
          <button onClick={() => setPage(page + 1)} disabled={page >= examsData.pagination.total_pages} className="h-9 px-4 rounded-lg bg-white dark:bg-darksurface border border-slate-200 dark:border-slate-700 text-xs font-medium disabled:opacity-40">পরবর্তী</button>
        </div>
      )}
    </UserLayout>
  );
}

export default function ExamsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    }>
      <ExamsContent />
    </Suspense>
  );
}
