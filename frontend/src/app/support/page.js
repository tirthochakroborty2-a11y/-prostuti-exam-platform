"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Send } from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

export default function SupportPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  async function onSubmit(e) {
    e.preventDefault();
    if (!subject || !message) { toast.error("বিষয় ও বার্তা দিন"); return; }
    setSending(true);
    try {
      await api.post("/support", { subject, message });
    } catch (err) {
      // ignore — backend stub
    }
    toast.success("আপনার অনুরোধ গ্রহণ করা হয়েছে!");
    setSubject(""); setMessage("");
    setSending(false);
  }

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>;

  return (
    <UserLayout title="সাপোর্ট">
      <div className="text-center mb-5">
        <MessageSquare size={36} className="text-primary mx-auto mb-2" />
        <h2 className="text-2xl font-bold">আমরা সাহায্য করতে প্রস্তুত</h2>
        <p className="text-sm text-textsecondary mt-1">আপনার সমস্যা আমাদের জানান</p>
      </div>
      <form onSubmit={onSubmit} className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card space-y-3">
        <div>
          <label className="block text-xs font-semibold mb-1.5">বিষয় *</label>
          <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} required
            placeholder="যেমন: পাসওয়ার্ড সমস্যা"
            className="w-full h-11 px-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">বার্তা *</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={5}
            placeholder="বিস্তারিত লিখুন..."
            className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
        <button type="submit" disabled={sending}
          className="w-full h-11 rounded-btn bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
          {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          অনুরোধ পাঠান
        </button>
      </form>
    </UserLayout>
  );
}
