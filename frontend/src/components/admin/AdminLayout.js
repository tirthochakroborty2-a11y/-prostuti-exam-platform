"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, Loader2 } from "lucide-react";
import AdminSidebar from "./AdminSidebar";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminLayout({ children, title, subtitle }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login/admin");
    } else if (user.role !== "admin" && user.role !== "super_admin") {
      router.replace("/home");
    }
  }, [user, loading, router]);

  if (loading || !user || (user.role !== "admin" && user.role !== "super_admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background dark:bg-darkbg">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:flex bg-background dark:bg-darkbg">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-darksurface/95 backdrop-blur border-b border-slate-200 dark:border-slate-700 h-14 flex items-center px-4 gap-3 shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold text-textprimary dark:text-darktext truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[11px] text-textsecondary truncate">{subtitle}</p>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto pb-24">
          {children}
        </main>
      </div>
    </div>
  );
}
