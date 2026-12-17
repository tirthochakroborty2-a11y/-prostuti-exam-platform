"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2, HelpCircle, Search, ChevronDown, ChevronUp } from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const CATEGORIES = [
  { value: "", label: "সব" },
  { value: "account", label: "অ্যাকাউন্ট" },
  { value: "exam", label: "পরীক্ষা" },
  { value: "result", label: "ফলাফল" },
  { value: "technical", label: "টেকনিক্যাল" },
];

export default function FaqPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState(null);

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const { data: faqs, isLoading } = useQuery({
    queryKey: ["faqs", category],
    queryFn: async () => (await api.get(category ? `/faq?category=${category}` : "/faq")).data.data,
    enabled: !!user,
  });

  const filtered = (faqs || []).filter((f) =>
    !search || f.question.toLowerCase().includes(search.toLowerCase()) || f.answer.toLowerCase().includes(search.toLowerCase())
  );

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>;

  return (
    <UserLayout title="সাধারণ প্রশ্ন">
      <div className="relative mb-3">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-textsecondary" />
        <input type="text" placeholder="FAQ খুঁজুন..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full h-11 pl-10 pr-3 rounded-input border border-slate-200 dark:border-slate-700 bg-white dark:bg-darksurface text-sm" />
      </div>

      <div className="flex gap-1.5 mb-4 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setCategory(c.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              category === c.value ? "bg-primary text-white" : "bg-white dark:bg-darksurface border border-slate-200 dark:border-slate-700 text-textsecondary"
            }`}>
            {c.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" size={28} /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-darksurface rounded-card p-10 text-center shadow-card">
          <HelpCircle size={48} className="mx-auto text-textsecondary mb-3" />
          <div className="text-textsecondary">কোনো প্রশ্ন পাওয়া যায়নি</div>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((f) => (
            <div key={f.id} className="bg-white dark:bg-darksurface rounded-card shadow-card overflow-hidden">
              <button onClick={() => setOpen(open === f.id ? null : f.id)}
                className="w-full p-4 flex items-start gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition">
                <HelpCircle size={18} className="text-primary shrink-0 mt-0.5" />
                <div className="flex-1 text-sm font-semibold">{f.question}</div>
                {open === f.id ? <ChevronUp size={18} className="text-textsecondary shrink-0" /> : <ChevronDown size={18} className="text-textsecondary shrink-0" />}
              </button>
              {open === f.id && (
                <div className="px-4 pb-4 pl-12 text-sm text-textsecondary leading-relaxed border-t border-slate-100 dark:border-slate-700 pt-3">
                  {f.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </UserLayout>
  );
}
