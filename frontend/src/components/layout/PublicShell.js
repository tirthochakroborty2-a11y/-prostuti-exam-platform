"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, HelpCircle, Shield, FileText, Headphones, LogIn, UserPlus } from "lucide-react";

const PUBLIC_LINKS = [
  { href: "/", label: "হোম", icon: Home },
  { href: "/faq", label: "FAQ", icon: HelpCircle },
  { href: "/privacy", label: "Privacy", icon: Shield },
  { href: "/terms", label: "Terms", icon: FileText },
  { href: "/support", label: "Support", icon: Headphones },
];

export default function PublicShell({ children, title }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background dark:bg-darkbg">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-darksurface/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary text-white font-bold flex items-center justify-center">P</div>
            <span className="text-lg font-bold text-textprimary dark:text-darktext">Pros<span className="text-primary">tuti</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="px-4 py-2 rounded-xl text-sm font-bold text-primary hover:bg-primary/10 transition">লগইন</Link>
            <Link href="/register" className="px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold shadow-lg shadow-primary/30">রেজিস্টার</Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-6 pb-24">
        {title && (
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-extrabold text-textprimary dark:text-darktext">{title}</h1>
          </div>
        )}
        {children}
      </main>

      {/* Bottom Navigation (mobile app-like) */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-darksurface/95 backdrop-blur-xl border-t border-slate-200 dark:border-slate-700 shadow-bottomnav safe-bottom">
        <div className="grid grid-cols-5 max-w-2xl mx-auto">
          {PUBLIC_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center py-2.5 gap-0.5">
                <div className={`w-10 h-6 rounded-full flex items-center justify-center transition ${active ? "bg-primary/10" : ""}`}>
                  <Icon size={18} className={active ? "text-primary" : "text-textsecondary"} />
                </div>
                <span className={`text-[10px] font-medium ${active ? "text-primary" : "text-textsecondary"}`}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
