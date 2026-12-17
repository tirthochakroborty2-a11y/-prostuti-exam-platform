"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, Mail, Lock, ArrowLeft } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import FormInput from "@/components/auth/FormInput";
import SubmitButton from "@/components/auth/SubmitButton";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/utils";
import toast from "react-hot-toast";

export default function AdminLoginPage() {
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

      if (user.role !== "admin" && user.role !== "super_admin") {
        toast.error("আপনি অ্যাডমিন নন");
        return;
      }

      login(user, access_token, refresh_token);
      toast.success("স্বাগতম, অ্যাডমিন!");
      router.push("/admin/dashboard");
    } catch (e2) {
      toast.error(getErrorMessage(e2));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title1="অ্যাডমিন"
      title2="প্যানেল"
      subtitle="শুধুমাত্র অনুমোদিত অ্যাডমিনদের জন্য"
    >
      <form onSubmit={onSubmit} noValidate>
        <FormInput
          label="অ্যাডমিন ইমেইল"
          type="email"
          name="email"
          value={form.email}
          onChange={onChange}
          placeholder="admin@examplatform.com"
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
        <SubmitButton loading={loading}>অ্যাডমিন লগইন</SubmitButton>
      </form>

      <div className="mt-4 flex justify-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-primary hover:text-primary-dark transition"
        >
          <ArrowLeft size={14} /> সাধারণ লগইনে ফিরে যান
        </Link>
      </div>

      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-textsecondary">
        <Shield size={13} className="text-success" />
        <span>সব অ্যাডমিন কার্যক্রম লগ করা হয়।</span>
      </div>
    </AuthShell>
  );
}
