"use client";
import { Suspense, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Loader2, Calendar, Bell } from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatDateTime } from "@/lib/utils";

function NoticeDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const { data: notice, isLoading } = useQuery({
    queryKey: ["notice", id],
    queryFn: async () => (await api.get(`/notices/${id}`)).data.data,
    enabled: !!user && !!id,
  });

  if (loading || !user || isLoading) return <UserLayout title="নোটিশ"><div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div></UserLayout>;
  if (!notice) return <UserLayout title="নোটিশ"><div className="text-center text-danger p-10">নোটিশ পাওয়া যায়নি</div></UserLayout>;

  return (
    <UserLayout title="নোটিশ">
      <Link href="/notices" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> সব নোটিশে ফিরে যান
      </Link>
      <div className="bg-white dark:bg-darksurface rounded-card-lg p-6 shadow-card">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Bell size={18} className="text-primary" />
          </div>
          <span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">{notice.category}</span>
        </div>
        <h1 className="text-xl font-bold text-textprimary dark:text-darktext mb-2">{notice.title}</h1>
        <div className="flex items-center gap-1.5 text-xs text-textsecondary mb-4">
          <Calendar size={12} /> {formatDateTime(notice.published_at || notice.created_at)}
        </div>
        <div className="text-sm leading-relaxed text-textprimary dark:text-darktext whitespace-pre-wrap">
          {notice.content}
        </div>
      </div>
    </UserLayout>
  );
}

export default function NoticeDetailPage() {
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>}><NoticeDetailContent /></Suspense>;
}
