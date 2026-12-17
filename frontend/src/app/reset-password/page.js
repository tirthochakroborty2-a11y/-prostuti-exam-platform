"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import FormInput from "@/components/auth/FormInput";
import SubmitButton from "@/components/auth/SubmitButton";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({ password: "", confirmPassword: "" });

  useEffect(() => {
    if (!sessionStorage.getItem("reset_token")) router.replace("/forgot-password");
  }, [router]);

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  }

  function validate() {
    const err = {};
    if (form.password.length < 8) err.password = "কমপক্ষে ৮ অক্ষর";
    else if (!/[A-Z]/.test(form.password)) err.password = "বড় হাতের অক্ষর দিন";
    else if (!/[a-z]/.test(form.password)) err.password = "ছোট হাতের অক্ষর দিন";
    else if (!/[0-9]/.test(form.password)) err.password = "সংখ্যা দিন";
    if (form.password !== form.confirmPassword) err.confirmPassword = "পাসওয়ার্ড মিলছে না";
    setErrors(err);
    return Object.keys(err).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const reset_token = sessionStorage.getItem("reset_token");
      await api.post("/auth/reset-password", { reset_token, password: form.password });
      toast.success("পাসওয়ার্ড পরিবর্তন সফল! লগইন করুন");
      sessionStorage.removeItem("reset_token");
      sessionStorage.removeItem("verify_email");
      router.push("/login");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title1="নতুন"
      title2="পাসওয়ার্ড"
      subtitle="শক্তিশালী একটি পাসওয়ার্ড দিন — কমপক্ষে ৮ অক্ষর, বড়-ছোট হাতের অক্ষর ও একটি সংখ্যা সহ।"
    >
      <form onSubmit={onSubmit} noValidate>
        <FormInput
          label="নতুন পাসওয়ার্ড"
          type="password"
          name="password"
          value={form.password}
          onChange={onChange}
          placeholder="কমপক্ষে ৮ অক্ষর"
          error={errors.password}
          autoComplete="new-password"
          icon={Lock}
        />
        <FormInput
          label="পাসওয়ার্ড নিশ্চিত করুন"
          type="password"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={onChange}
          placeholder="পুনরায় পাসওয়ার্ড দিন"
          error={errors.confirmPassword}
          autoComplete="new-password"
          icon={Lock}
        />
        <SubmitButton loading={loading}>পাসওয়ার্ড সংরক্ষণ করুন</SubmitButton>
      </form>

      <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-textsecondary">
        <ShieldCheck size={13} className="text-success" />
        <span>পাসওয়ার্ড bcrypt দিয়ে সুরক্ষিতভাবে সংরক্ষিত হয়।</span>
      </div>
    </AuthShell>
  );
}
