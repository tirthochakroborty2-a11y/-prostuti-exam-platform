"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, ArrowLeft, ShieldCheck } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import FormInput from "@/components/auth/FormInput";
import SubmitButton from "@/components/auth/SubmitButton";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setError("সঠিক ইমেইল দিন");
      return;
    }
    const cleanedEmail = email.trim().toLowerCase();
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", {
        email: cleanedEmail,
      });

      const data = res.data.data;

      // Save in localStorage
      localStorage.setItem("verify_email", cleanedEmail);

      if (data.needs_verification) {
        toast.success("নতুন OTP পাঠানো হয়েছে। আগে ইমেইল verify করুন।");
        router.push(`/otp-verify?purpose=verify&email=${encodeURIComponent(cleanedEmail)}`);
      } else {
        toast.success("OTP পাঠানো হয়েছে আপনার ইমেইলে");
        localStorage.removeItem("reset_token");
        router.push(`/otp-verify?purpose=reset&email=${encodeURIComponent(cleanedEmail)}`);
      }
    } catch (err) {
      if (err?.response?.data?.message) {
        toast.error(err.response.data.message);
        setError(err.response.data.message);
      } else {
        toast.error(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title1="পাসওয়ার্ড"
      title2="রিসেট"
      subtitle="আপনার ইমেইলে একটি ৬ ডিজিট OTP পাঠাব, যেটা দিয়ে নতুন পাসওয়ার্ড সেট করতে পারবেন।"
    >
      <form onSubmit={onSubmit} noValidate>
        <FormInput
          label="ইমেইল"
          type="email"
          name="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          placeholder="আপনার ইমেইল লিখুন..."
          error={error}
          autoComplete="email"
          icon={Mail}
        />
        <SubmitButton loading={loading}>OTP পাঠান</SubmitButton>
      </form>

      <div className="mt-4 flex justify-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-primary hover:text-primary-dark transition"
        >
          <ArrowLeft size={14} /> লগইনে ফিরে যান
        </Link>
      </div>

      <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-textsecondary">
        <ShieldCheck size={13} className="text-success" />
        <span>OTP ৫ মিনিট পর্যন্ত বৈধ।</span>
      </div>
    </AuthShell>
  );
}
