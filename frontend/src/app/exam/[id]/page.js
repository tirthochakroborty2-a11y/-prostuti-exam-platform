"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Clock, FileText, Users, Award, Play } from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

function ExamDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const { data: exam, isLoading, error } = useQuery({
    queryKey: ["exam", id],
    queryFn: async () => (await api.get(`/exams/${id}`)).data.data,
    enabled: !!user && !!id,
  });

  async function startExam() {
    setStarting(true);
    try {
      if (exam.active_attempt) {
        router.push(`/take-exam/${exam.active_attempt.id}`);
      } else {
        const res = await api.post(`/exams/${id}/start`);
        router.push(`/take-exam/${res.data.data.id}`);
      }
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setStarting(false);
    }
  }

  if (loading || !user || isLoading) {
    return (
      <UserLayout title="পরীক্ষা">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </UserLayout>
    );
  }

  if (error || !exam) {
    return (
      <UserLayout title="পরীক্ষা">
        <div className="bg-danger/10 text-danger p-4 rounded-xl text-center">
          পরীক্ষা পাওয়া যায়নি
        </div>
      </UserLayout>
    );
  }

  const hasActive = !!exam.active_attempt;

  return (
    <UserLayout title="পরীক্ষা">
      <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <h2 className="text-xl font-bold text-textprimary dark:text-darktext mb-1">
          {exam.title}
        </h2>
        {exam.description && (
          <p className="text-sm text-textsecondary">{exam.description}</p>
        )}
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="px-2 py-1 rounded bg-primary/10 text-primary text-xs font-medium">
            {exam.classes?.name}
          </span>
          {exam.subjects?.name && (
            <span className="px-2 py-1 rounded bg-secondary/10 text-secondary text-xs font-medium">
              {exam.subjects.name}
            </span>
          )}
          {exam.groups?.name && (
            <span className="px-2 py-1 rounded bg-accent/10 text-accent text-xs font-medium">
              {exam.groups.name}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-textsecondary mb-1">
            <FileText size={14} /> <span className="text-xs">মোট প্রশ্ন</span>
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {exam.total_questions}
          </div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-textsecondary mb-1">
            <Clock size={14} /> <span className="text-xs">সময়</span>
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {exam.duration} <span className="text-sm font-normal">মি.</span>
          </div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-textsecondary mb-1">
            <Award size={14} /> <span className="text-xs">মোট নম্বর</span>
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {exam.total_marks}
          </div>
        </div>
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-textsecondary mb-1">
            <Users size={14} /> <span className="text-xs">অংশগ্রহণকারী</span>
          </div>
          <div className="text-2xl font-bold text-textprimary dark:text-darktext">
            {exam.participant_count}
          </div>
        </div>
      </div>

      {exam.user_attempts?.length > 0 && (
        <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card mb-4">
          <h3 className="font-bold mb-3">আপনার Attempt History</h3>
          <div className="space-y-2">
            {exam.user_attempts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <div>
                  <div className="font-medium">Attempt #{a.attempt_number}</div>
                  <div className="text-[11px] text-textsecondary">
                    {a.status === "submitted" ? `স্কোর: ${a.score}` : "চলমান"}
                  </div>
                </div>
                {a.status === "submitted" ? (
                  <button
                    onClick={() => router.push(`/result/${a.id}`)}
                    className="px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-medium"
                  >
                    ফলাফল দেখুন
                  </button>
                ) : (
                  <button
                    onClick={() => router.push(`/take-exam/${a.id}`)}
                    className="px-3 py-1.5 rounded-lg bg-warning/10 text-warning text-xs font-medium"
                  >
                    চালিয়ে যান
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {hasActive && (
        <div className="bg-warning/10 border border-warning/30 rounded-card p-4 mb-4 text-sm">
          <div className="font-bold text-warning mb-1">চলমান Attempt আছে!</div>
          <p className="text-textsecondary text-xs">
            আপনি এই পরীক্ষা শুরু করেছেন। "চালিয়ে যান" বাটনে ক্লিক করে আবার শুরু করুন।
          </p>
        </div>
      )}

      {!hasActive && exam.attempts_remaining === 0 && (
        <div className="bg-danger/10 border border-danger/30 rounded-card p-4 mb-4 text-sm">
          <div className="font-bold text-danger mb-1">সর্বোচ্চ Attempt শেষ</div>
          <p className="text-textsecondary text-xs">
            আপনি এই পরীক্ষায় আর অংশ নিতে পারবেন না।
          </p>
        </div>
      )}

      {exam.can_attempt ? (
        <button
          onClick={startExam}
          disabled={starting}
          className="w-full h-12 rounded-btn bg-gradient-to-r from-primary to-secondary text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-60"
        >
          {starting ? (
            <><Loader2 size={18} className="animate-spin" /> শুরু হচ্ছে...</>
          ) : (
            <><Play size={18} /> পরীক্ষা শুরু করুন</>
          )}
        </button>
      ) : hasActive ? (
        <button
          onClick={startExam}
          disabled={starting}
          className="w-full h-12 rounded-btn bg-warning text-white font-semibold text-sm flex items-center justify-center gap-2"
        >
          <Play size={18} /> চালিয়ে যান
        </button>
      ) : null}
    </UserLayout>
  );
}

export default function ExamDetailPage() {
  return (
    <Suspense fallback={
      <UserLayout title="পরীক্ষা">
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </UserLayout>
    }>
      <ExamDetailContent />
    </Suspense>
  );
}
