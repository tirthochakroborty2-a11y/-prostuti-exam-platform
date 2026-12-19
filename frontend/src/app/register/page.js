"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Lock, ShieldCheck, CheckCircle2, ArrowRight } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import FormInput from "@/components/auth/FormInput";
import SubmitButton from "@/components/auth/SubmitButton";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [agree, setAgree] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  }

  function getStrength() {
    const p = form.password;
    if (!p) return { level: 0, label: "", color: "" };
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[a-z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    if (s <= 2) return { level: 1, label: "দুর্বল", color: "bg-danger" };
    if (s <= 3) return { level: 2, label: "মাঝারি", color: "bg-warning" };
    return { level: 3, label: "শক্তিশালী", color: "bg-success" };
  }

  function validate() {
    const err = {};
    if (!form.name || form.name.trim().length < 2) err.name = "নাম কমপক্ষে ২ অক্ষর";
    if (!form.email) err.email = "ইমেইল দিন";
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "সঠিক ইমেইল দিন";
    if (!form.password) err.password = "পাসওয়ার্ড দিন";
    else {
      if (form.password.length < 8) err.password = "কমপক্ষে ৮ অক্ষর";
      else if (!/[A-Z]/.test(form.password)) err.password = "বড় হাতের অক্ষর দিন";
      else if (!/[a-z]/.test(form.password)) err.password = "ছোট হাতের অক্ষর দিন";
      else if (!/[0-9]/.test(form.password)) err.password = "সংখ্যা দিন";
    }
    if (form.password !== form.confirmPassword) err.confirmPassword = "পাসওয়ার্ড মিলছে না";
    if (!agree) err.agree = "শর্তাবলীতে সম্মতি দিন";
    setErrors(err);
    return Object.keys(err).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await api.post("/auth/register", {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      toast.success("রেজিস্ট্রেশন সফল! OTP পাঠানো হয়েছে।");
      localStorage.setItem("verify_email", form.email.trim().toLowerCase());
      router.push(`/otp-verify?purpose=verify&email=${encodeURIComponent(form.email.trim().toLowerCase())}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const strength = getStrength();

  return (
    <AuthShell
      title1="নতুন"
      title2="অ্যাকাউন্ট"
      subtitle="আজই যুক্ত হোন এবং শেখা শুরু করুন"
    >
      <form onSubmit={onSubmit} noValidate>
        <FormInput
          label="পূর্ণ নাম"
          name="name"
          value={form.name}
          onChange={onChange}
          placeholder="আপনার পুরো নাম লিখুন"
          error={errors.name}
          autoComplete="name"
          icon={User}
        />
        <FormInput
          label="ইমেইল"
          type="email"
          name="email"
          value={form.email}
          onChange={onChange}
          placeholder="আপনার জিমেইল অ্যাড্রেস"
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
          placeholder="পাসওয়ার্ড দিন"
          error={errors.password}
          autoComplete="new-password"
          icon={Lock}
        />
        {form.password && (
          <div className="mb-3 -mt-1">
            <div className="flex gap-1">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-all ${
                    i <= strength.level ? strength.color : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>
            <p className="text-[10.5px] text-textsecondary mt-1">
              শক্তিমাত্রা: <span className="font-semibold">{strength.label}</span>
            </p>
          </div>
        )}
        <FormInput
          label="পাসওয়ার্ড নিশ্চিত করুন"
          type="password"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={onChange}
          placeholder="পুনরায় পাসওয়ার্ড"
          error={errors.confirmPassword}
          autoComplete="new-password"
          icon={ShieldCheck}
        />
        <label className="flex items-start gap-2 mb-3.5 text-[11.5px] text-textsecondary cursor-pointer">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => {
              setAgree(e.target.checked);
              setErrors({ ...errors, agree: "" });
            }}
            className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-primary focus:ring-primary"
          />
          <span className="leading-snug">
            আমি{" "}
            <Link href="/terms" className="text-primary underline font-bold">
              শর্তাবলী
            </Link>{" "}
            ও{" "}
            <Link href="/privacy" className="text-primary underline font-bold">
              প্রাইভেসি পলিসি
            </Link>{" "}
            মেনে নিচ্ছি।
          </span>
        </label>
        {errors.agree && (
          <p className="text-[11px] text-danger -mt-2 mb-2 font-medium">⚠ {errors.agree}</p>
        )}
        <SubmitButton loading={loading}>রেজিস্ট্রেশন করুন</SubmitButton>
      </form>

      <div className="mt-4 w-full min-h-[48px] rounded-[15px] bg-primary/5 border-[1.5px] border-primary/25 px-3 py-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-primary/10 hover:border-primary/40 hover:-translate-y-[1px] transition-all">
        <CheckCircle2 size={15} className="text-primary" />
        <span>ইতিমধ্যেই অ্যাকাউন্ট আছে?</span>
        <Link href="/login" className="text-primary font-extrabold hover:underline">
          লগইন করুন
        </Link>
      </div>

      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-textsecondary">
        <ShieldCheck size={13} className="text-success" />
        <span>আপনার তথ্য সম্পূর্ণ নিরাপদ ও সুরক্ষিত।</span>
      </div>
    </AuthShell>
  );
}
