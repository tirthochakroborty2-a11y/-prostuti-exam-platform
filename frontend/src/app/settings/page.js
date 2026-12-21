"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  Loader2, Lock, Bell, Shield, LogOut, ChevronRight,
  Sun, Moon, Trash2, Eye, EyeOff, Headphones, Users, AlertTriangle,
} from "lucide-react";
import UserLayout from "@/components/layout/UserLayout";
import Modal from "@/components/common/Modal";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

export default function SettingsPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
    if (typeof document !== "undefined") {
      setDarkMode(document.documentElement.classList.contains("dark"));
    }
  }, [loading, user, router]);

  const changePwMutation = useMutation({
    mutationFn: (payload) => api.put("/user/change-password", payload),
    onSuccess: () => {
      toast.success("পাসওয়ার্ড পরিবর্তন সফল! আবার লগইন করুন");
      setPwForm({ current_password: "", new_password: "", confirm: "" });
      setShowPasswordForm(false);
      setTimeout(() => { logout(); router.push("/login"); }, 1500);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  function submitPassword(e) {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm) {
      toast.error("পাসওয়ার্ড মিলছে না");
      return;
    }
    changePwMutation.mutate({
      current_password: pwForm.current_password,
      new_password: pwForm.new_password,
    });
  }

  function toggleDarkMode() {
    const newVal = !darkMode;
    setDarkMode(newVal);
    if (newVal) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }

  async function handleLogoutConfirm() {
    setLoggingOut(true);
    await logout();
    toast.success("লগআউট সফল");
    router.push("/login");
  }

  function handleDeleteConfirm() {
    setShowDeleteModal(false);
    toast.error("Account deletion API এখনো তৈরি হয়নি");
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <UserLayout title="সেটিংস">
      {/* Security */}
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden mb-4">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
          <h3 className="font-bold flex items-center gap-2 text-sm">
            <Shield size={16} className="text-primary" /> নিরাপত্তা
          </h3>
        </div>
        <button
          onClick={() => setShowPasswordForm(!showPasswordForm)}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Lock size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">পাসওয়ার্ড পরিবর্তন</div>
              <div className="text-[11px] text-textsecondary">নতুন পাসওয়ার্ড সেট করুন</div>
            </div>
          </div>
          <ChevronRight size={16} className={`text-textsecondary transition-transform ${showPasswordForm ? "rotate-90" : ""}`} />
        </button>

        {showPasswordForm && (
          <form onSubmit={submitPassword} className="p-5 border-t border-slate-100 dark:border-slate-700 space-y-3">
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                placeholder="বর্তমান পাসওয়ার্ড"
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                required
                className="w-full h-11 px-4 pr-12 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <button type="button" onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-textsecondary">
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <input
              type={showPw ? "text" : "password"}
              placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"
              value={pwForm.new_password}
              onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              required
              className="w-full h-11 px-4 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <input
              type={showPw ? "text" : "password"}
              placeholder="নতুন পাসওয়ার্ড নিশ্চিত করুন"
              value={pwForm.confirm}
              onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
              required
              className="w-full h-11 px-4 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <button type="submit" disabled={changePwMutation.isLoading}
              className="w-full h-11 rounded-btn bg-primary text-white text-sm font-bold disabled:opacity-60">
              {changePwMutation.isLoading ? "পরিবর্তন হচ্ছে..." : "পাসওয়ার্ড পরিবর্তন করুন"}
            </button>
          </form>
        )}
      </div>

      {/* Appearance */}
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden mb-4">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
          <h3 className="font-bold flex items-center gap-2 text-sm">
            <Sun size={16} className="text-primary" /> চেহারা
          </h3>
        </div>
        <button
          onClick={toggleDarkMode}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              {darkMode ? <Moon size={16} className="text-primary" /> : <Sun size={16} className="text-primary" />}
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">ডার্ক মোড</div>
              <div className="text-[11px] text-textsecondary">{darkMode ? "চালু" : "বন্ধ"}</div>
            </div>
          </div>
          <div className={`w-12 h-7 rounded-full relative transition ${darkMode ? "bg-primary" : "bg-slate-300"}`}>
            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${darkMode ? "translate-x-6" : "translate-x-1"}`} />
          </div>
        </button>
      </div>

      {/* Quick Links */}
      <div className="bg-white dark:bg-darksurface rounded-card shadow-card border border-slate-100 dark:border-slate-700 overflow-hidden mb-4">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
          <h3 className="font-bold flex items-center gap-2 text-sm">
            <Bell size={16} className="text-primary" /> অন্যান্য
          </h3>
        </div>
        <a href="/notifications" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Bell size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">নোটিফিকেশন</div>
              <div className="text-[11px] text-textsecondary">সব নোটিফিকেশন দেখুন</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
        <a href="/notices" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Bell size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">নোটিশ</div>
              <div className="text-[11px] text-textsecondary">সাম্প্রতিক নোটিশ</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
        <a href="/faq" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Shield size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">সাধারণ প্রশ্ন (FAQ)</div>
              <div className="text-[11px] text-textsecondary">সাহায্য ও উত্তর</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
        <a href="/custom-exam" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Users size={16} className="text-white" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">Custom Exam</div>
              <div className="text-[11px] text-textsecondary">নিজে exam বানান ও বন্ধুদের challenge করুন</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
        <a href="/privacy" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Shield size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">Privacy Policy</div>
              <div className="text-[11px] text-textsecondary">গোপনীয়তা নীতি</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
        <a href="/terms" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Shield size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">Terms of Service</div>
              <div className="text-[11px] text-textsecondary">ব্যবহারের শর্তাবলী</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
        <a href="/support" className="px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Headphones size={16} className="text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">সাপোর্ট</div>
              <div className="text-[11px] text-textsecondary">আমাদের সাথে যোগাযোগ করুন</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-textsecondary" />
        </a>
      </div>

      {/* Danger Zone */}
      <div className="bg-danger/5 border-2 border-danger/30 rounded-card overflow-hidden mb-4">
        <div className="px-5 py-3 border-b border-danger/20">
          <h3 className="font-bold text-danger text-sm">বিপদজনক এলাকা</h3>
        </div>
        <button onClick={() => setShowDeleteModal(true)}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-danger/10 transition">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-danger/10 flex items-center justify-center">
              <Trash2 size={16} className="text-danger" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold text-danger">অ্যাকাউন্ট ডিলিট</div>
              <div className="text-[11px] text-textsecondary">সব ডেটা মুছে যাবে</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-danger" />
        </button>
      </div>

      {/* Logout */}
      <button onClick={() => setShowLogoutModal(true)}
        className="w-full h-12 rounded-btn bg-danger text-white text-sm font-bold flex items-center justify-center gap-2 mb-6">
        <LogOut size={16} /> লগআউট করুন
      </button>

      {/* ⭐ LOGOUT MODAL */}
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
            লগআউট করার পর আবার লগইন করতে হবে। আপনার সব ডেটা সুরক্ষিত থাকবে।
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

      {/* ⭐ DELETE MODAL */}
      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        icon={<AlertTriangle size={28} />}
        title="অ্যাকাউন্ট ডিলিট করবেন?"
        subtitle="এই কাজ ফিরিয়ে আনা যাবে না"
      >
        <div className="bg-danger/10 border-2 border-danger/30 rounded-xl p-3 mb-4">
          <div className="text-xs text-danger font-bold mb-1">⚠️ সতর্কতা!</div>
          <div className="text-xs text-textsecondary leading-relaxed">
            আপনার সব পরীক্ষা, ফলাফল, প্রোফাইল এবং সব ডেটা স্থায়ীভাবে মুছে যাবে। এই কাজ ফিরিয়ে আনা সম্ভব নয়।
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setShowDeleteModal(false)}
            className="h-12 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm font-semibold text-textprimary dark:text-darktext hover:bg-slate-200 transition"
          >
            বাতিল
          </button>
          <button
            onClick={handleDeleteConfirm}
            className="h-12 rounded-xl bg-gradient-to-r from-danger to-red-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-danger/30"
          >
            <Trash2 size={16} /> ডিলিট করুন
          </button>
        </div>
      </Modal>
    </UserLayout>
  );
}
