"use client";
import UserLayout from "./UserLayout";
import PublicShell from "./PublicShell";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function AuthAwareShell({ title, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  // Logged-in → UserLayout (Header + BottomNav inside app)
  if (user) {
    return <UserLayout title={title}>{children}</UserLayout>;
  }

  // Logged-out → PublicShell (Login/Register button + public bottom nav)
  return <PublicShell title={title}>{children}</PublicShell>;
}
