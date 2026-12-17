"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LoadingSpinner from "./LoadingSpinner";

export default function RequireAuth({ children, adminOnly = false }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(adminOnly ? "/login/admin" : "/login");
    } else if (adminOnly && user.role !== "admin" && user.role !== "super_admin") {
      router.replace("/home");
    }
  }, [loading, user, router, adminOnly]);

  if (loading) return <LoadingSpinner fullScreen />;
  if (!user) return null;
  if (adminOnly && user.role !== "admin" && user.role !== "super_admin") return null;

  return children;
}
