"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function RootPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
    } else if (user.role === "admin" || user.role === "super_admin") {
      router.replace("/admin/dashboard");
    } else {
      router.replace("/home");
    }
  }, [loading, user, router]);

  return (
    <div className="min-h-screen bg-background dark:bg-darkbg flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-3">
          <Loader2 className="animate-spin text-white" size={28} />
        </div>
        <div className="text-sm text-textsecondary">লোড হচ্ছে...</div>
      </div>
    </div>
  );
}
