"use client";
import { Suspense, useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Loader2 } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import SubmitButton from "@/components/auth/SubmitButton";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/utils";
import toast from "react-hot-toast";

function OtpVerifyContent() {
  const router = useRouter();
  const params = useSearchParams();
  const purpose = params.get("purpose") || "verify";
  const urlEmail = params.get("email"); // ← URL থেকে email
  const { login } = useAuth();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const inputs = useRef([]);
  const [email, setEmail] = useState("");

  useEffect(() => {
    // Priority: URL email > localStorage
    const storedEmail = urlEmail || localStorage.getItem("verify_email");
    if (!storedEmail) {
      router.replace("/login");
      return;
    }
    setEmail(storedEmail);
    // Sync to localStorage for future
    localStorage.setItem("verify_email", storedEmail);
    setTimeout(() => inputs.current[0]?.focus(), 100);
  }, [router, urlEmail]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  function handleChange(i, val) {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 5) inputs.current[i + 1]?.focus();
  }

  function handleKeyDown(i, e) {
    if (e.key === "Backspace" && !otp[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    const next = text.split("").concat(Array(6 - text.length).fill(""));
    setOtp(next);
    inputs.current[Math.min(text.length, 5)]?.focus();
    e.preventDefault();
  }

  function clearOtp() {
    setOtp(["", "", "", "", "", ""]);
    inputs.current[0]?.focus();
  }

  async function onSubmit(e) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length !== 6) {
      toast.error("৬ ডিজিট OTP দিন");
      return;
    }

    const emailToUse = urlEmail || localStorage.getItem("verify_email");
    if (!emailToUse) {
      toast.error("ইমেইল পাওয়া যায়নি — আবার চেষ্টা করুন");
      router.replace("/forgot-password");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/verify-otp", {
        email: emailToUse,
        otp: code,
        purpose,
      });

      if (purpose === "reset") {
        localStorage.setItem("reset_token", res.data.data.reset_token);
        toast.success("OTP সঠিক — নতুন পাসওয়ার্ড দিন");
        router.push(`/reset-password?email=${encodeURIComponent(emailToUse)}`);
      } else {
        // Auto-login
        const data = res.data.data;
        if (data.auto_login && data.access_token) {
          login(data.user, data.access_token, data.refresh_token);
          toast.success("ইমেইল ভেরিফাই সফল! স্বাগতম 🎉");
          localStorage.removeItem("verify_email");
          router.push("/home");
        } else {
          toast.success("ইমেইল ভেরিফাই সফল! এখন লগইন করুন");
          localStorage.removeItem("verify_email");
          router.push("/login");
        }
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      clearOtp();
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    const emailToUse = urlEmail || localStorage.getItem("verify_email");
    if (!emailToUse) {
      toast.error("ইমেইল পাওয়া যায়নি");
      return;
    }

    setResending(true);
    try {
      if (purpose === "reset") {
        await api.post("/auth/forgot-password", { email: emailToUse });
      } else {
        await api.post("/auth/resend-verify-otp", { email: emailToUse });
      }
      toast.success("নতুন OTP পাঠানো হয়েছে");
      setCountdown(60);
      clearOtp();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      title1="OTP"
      title2="ভেরিফিকেশন"
      subtitle="আপনার ইমেইলে পাঠানো ৬ ডিজিটের কোডটি নিচে লিখুন"
    >
      {email && (
        <div className="mb-4 p-3 rounded-xl bg-primary/5 border border-primary/20 text-center">
          <div className="text-[11px] text-textsecondary mb-0.5">OTP পাঠানো হয়েছে</div>
          <div className="text-sm font-bold text-primary break-all">{email}</div>
        </div>
      )}
      <form onSubmit={onSubmit}>
        <div className="flex justify-between gap-2 mb-5" onPaste={handlePaste}>
          {otp.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-full aspect-square text-center text-[22px] font-bold rounded-[14px] border-[1.5px] border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-textprimary dark:text-darktext focus:border-primary focus:bg-white focus:shadow-[0_0_0_4px_rgba(79,70,229,0.14)] outline-none transition-all"
            />
          ))}
        </div>
        <SubmitButton loading={loading}>যাচাই করুন</SubmitButton>
      </form>

      <div className="text-center mt-4 text-[13px] text-textsecondary">
        {countdown > 0 ? (
          <>পুনরায় পাঠাতে পারবেন <span className="font-bold text-primary">{countdown}</span> সেকেন্ড পর</>
        ) : (
          <button
            onClick={resend}
            disabled={resending}
            className="text-primary font-bold disabled:opacity-60 hover:underline"
          >
            {resending ? "পাঠানো হচ্ছে..." : "OTP পুনরায় পাঠান"}
          </button>
        )}
      </div>

      <div className="text-center mt-3 text-[12px] text-textsecondary">
        <button
          onClick={() => {
            localStorage.removeItem("verify_email");
            router.push("/login");
          }}
          className="hover:underline"
        >
          ← লগইন পেজে ফিরে যান
        </button>
      </div>

      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-textsecondary">
        <ShieldCheck size={13} className="text-success" />
        <span>OTP ৫ মিনিট পর্যন্ত বৈধ।</span>
      </div>
    </AuthShell>
  );
}

export default function OtpVerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    }>
      <OtpVerifyContent />
    </Suspense>
  );
}
