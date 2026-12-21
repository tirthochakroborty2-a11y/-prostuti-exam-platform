"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Google login প্রসেস হচ্ছে...");

  useEffect(() => {
    const access_token = searchParams.get("access_token");
    const refresh_token = searchParams.get("refresh_token");
    const is_new_user = searchParams.get("is_new_user") === "true";
    const userStr = searchParams.get("user");

    if (!access_token || !refresh_token || !userStr) {
      setStatus("error");
      setMessage("Login তথ্য অসম্পূর্ণ — আবার চেষ্টা করুন");
      return;
    }

    try {
      const user = JSON.parse(userStr);
      localStorage.setItem("access_token", access_token);
      localStorage.setItem("refresh_token", refresh_token);
      login(user, access_token, refresh_token);

      setStatus("success");
      setMessage(
        is_new_user
          ? "নতুন অ্যাকাউন্ট তৈরি হয়েছে! স্বাগতম 🎉"
          : "স্বাগতম ফিরে! 🎉"
      );
      toast.success(
        is_new_user
          ? "নতুন অ্যাকাউন্ট তৈরি হয়েছে! 🎉"
          : "স্বাগতম ফিরে! 🎉"
      );

      // ⭐ FASTER redirect — 500ms
      setTimeout(() => {
        const target =
          user.role === "admin" || user.role === "super_admin"
            ? "/admin/dashboard"
            : "/home";
        window.location.replace(target);
      }, 500);
    } catch (e) {
      setStatus("error");
      setMessage("Login প্রসেস fail হয়েছে");
    }
  }, [searchParams, login, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-secondary flex items-center justify-center p-4">
      <div className="bg-white dark:bg-darksurface rounded-[24px] p-8 shadow-2xl max-w-md w-full text-center">
        {status === "loading" && (
          <>
            <Loader2 className="animate-spin text-primary mx-auto mb-4" size={40} />
            <h2 className="text-xl font-bold mb-2">অপেক্ষা করুন...</h2>
            <p className="text-sm text-textsecondary">{message}</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} className="text-success" />
            </div>
            <h2 className="text-xl font-bold text-success mb-2">সফল! 🎉</h2>
            <p className="text-sm text-textsecondary mb-2">{message}</p>
            <p className="text-xs text-textsecondary">Redirect হচ্ছে...</p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-16 h-16 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-4">
              <XCircle size={32} className="text-danger" />
            </div>
            <h2 className="text-xl font-bold text-danger mb-2">Login ব্যর্থ</h2>
            <p className="text-sm text-textsecondary mb-4">{message}</p>
            <button
              onClick={() => router.push("/login")}
              className="h-11 px-6 rounded-xl bg-primary text-white text-sm font-bold"
            >
              লগইনে ফিরে যান
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary to-secondary">
          <Loader2 className="animate-spin text-white" size={40} />
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
