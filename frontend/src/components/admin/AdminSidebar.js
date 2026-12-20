"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, BookOpen, FileQuestion, Flag,
  Bell, Headphones, Settings, LogOut, X, Filter,
  Shield, Loader2, Database,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Modal from "@/components/common/Modal";
import toast from "react-hot-toast";

const items = [
  { href: "/admin/dashboard", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { href: "/admin/users", label: "ইউজার", icon: Users },
  { href: "/admin/question-bank", label: "Question Bank", icon: Database },
  { href: "/admin/exams", label: "পরীক্ষা", icon: BookOpen },
  { href: "/admin/questions", label: "প্রশ্ন (পুরনো)", icon: FileQuestion },
  { href: "/admin/filters", label: "ফিল্টার", icon: Filter },
  { href: "/admin/notices", label: "নোটিশ", icon: Bell },
  { href: "/admin/support", label: "সাপোর্ট", icon: Headphones },
  { href: "/admin/settings", label: "সেটিংস", icon: Settings },
];

export default function AdminSidebar({ open, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogoutConfirm() {
    setLoggingOut(true);
    await logout();
    toast.success("লগআউট সফল");
    router.push("/login/admin");
  }

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed top-0 left-0 z-50 h-[100dvh] w-64 bg-white dark:bg-darksurface border-r border-slate-200 dark:border-slate-700 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-14 flex items-center justify-between px-5 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary text-white font-bold flex items-center justify-center">
              P
            </div>
            <div>
              <div className="text-sm font-bold text-textprimary dark:text-darktext">Prostuti</div>
              <div className="text-[10px] text-textsecondary">Admin Panel</div>
            </div>
          </Link>
          <button onClick={onClose} className="lg:hidden w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center">
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-textsecondary hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-textprimary"
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.5 : 2} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-3 px-2 py-2 mb-2">
            <div className="w-9 h-9 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-[11px] text-textsecondary truncate">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-danger/10 text-danger text-sm font-medium hover:bg-danger/20 transition"
          >
            <LogOut size={16} /> লগআউট
          </button>
        </div>
      </aside>

      <Modal
        open={showLogoutModal}
        onClose={() => !loggingOut && setShowLogoutModal(false)}
        icon={<LogOut size={28} />}
        title="লগআউট করবেন?"
        subtitle="আপনি কি নিশ্চিত যে আপনি লগআউট করতে চান?"
      >
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 mb-4 flex items-start gap-2">
          <Shield size={16} className="text-primary shrink-0 mt-0.5" />
          <div className="text-xs text-textsecondary leading-relaxed">
            লগআউট করার পর আবার লগইন করতে হবে।
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowLogoutModal(false)}
            disabled={loggingOut}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold text-textprimary dark:text-darktext hover:bg-slate-200 transition disabled:opacity-50"
          >
            ফিরে যান
          </button>
          <button
            onClick={handleLogoutConfirm}
            disabled={loggingOut}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-danger/30 disabled:opacity-60"
          >
            {loggingOut ? (
              <><Loader2 size={16} className="animate-spin" /> লগআউট হচ্ছে...</>
            ) : (
              <><LogOut size={16} /> লগআউট করুন</>
            )}
          </button>
        </div>
      </Modal>
    </>
  );
}
