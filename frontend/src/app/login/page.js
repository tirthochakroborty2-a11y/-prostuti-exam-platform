"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, UserPlus, ShieldCheck } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import FormInput from "@/components/auth/FormInput";
import SubmitButton from "@/components/auth/SubmitButton";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/utils";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({ email: "", password: "" });

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  }

  async function onSubmit(e) {
    e.preventDefault();
    const err = {};
    if (!form.email) err.email = "ইমেইল দিন";
    if (!form.password) err.password = "পাসওয়ার্ড দিন";
    setErrors(err);
    if (Object.keys(err).length) return;

    setLoading(true);
    try {
      const res = await api.post("/auth/login", form);
      const { user, access_token, refresh_token } = res.data.data;
      login(user, access_token, refresh_token);
      toast.success("স্বাগতম!");
      if (user.role === "admin" || user.role === "super_admin") {
        router.push("/admin/dashboard");
      } else {
        router.push("/home");
      }
    } catch (err2) {
      toast.error(getErrorMessage(err2));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title1="আবারও"
      title2="স্বাগতম"
      subtitle="আপনার অ্যাকাউন্টে লগইন করতে নিচের তথ্যগুলো দিন"
    >
      <form onSubmit={onSubmit} noValidate>
        <FormInput
          label="ইমেইল"
          type="email"
          name="email"
          value={form.email}
          onChange={onChange}
          placeholder="আপনার ইমেইল লিখুন..."
          error={errors.email}
          autoComplete="email"
          icon={Mail}
        />
        <FormInput
          label="পাসওয়ার্ড"
          type="password"
          name="password"
          value={form.password}
          onChange={onChange}
          placeholder="••••••••"
          error={errors.password}
          autoComplete="current-password"
          icon={Lock}
        />
        <div className="flex justify-end mt-1.5 mb-4">
          <Link
            href="/forgot-password"
            className="text-[12.5px] font-bold text-primary hover:text-primary-dark transition"
          >
            পাসওয়ার্ড ভুলে গেছেন?
          </Link>
        </div>
        <SubmitButton loading={loading}>লগইন করুন</SubmitButton>
      </form>

      <div className="flex items-center gap-3 my-4 text-[12px] font-bold text-slate-400">
        <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
        <span>অথবা</span>
        <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
      </div>

      <div className="w-full min-h-[50px] rounded-[16px] bg-primary/5 border-[1.5px] border-primary/25 px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-primary/10 hover:border-primary/40 hover:-translate-y-[1px] transition-all">
        <UserPlus size={15} className="text-primary" />
        <span>অ্যাকাউন্ট নেই?</span>
        <Link href="/register" className="text-primary font-extrabold hover:underline">
          নতুন অ্যাকাউন্ট তৈরি করুন
        </Link>
      </div>

      <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-textsecondary">
        <ShieldCheck size={13} className="text-success" />
        <span>আপনার তথ্য সম্পূর্ণ নিরাপদ ও সুরক্ষিত।</span>
      </div>
    </AuthShell>
  );
}
