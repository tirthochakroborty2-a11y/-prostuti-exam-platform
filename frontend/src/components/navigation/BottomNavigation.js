"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, Trophy, User, Settings } from "lucide-react";

const items = [
  { href: "/home", label: "হোম", icon: Home },
  { href: "/exams", label: "পরীক্ষা", icon: BookOpen },
  { href: "/leaderboard", label: "র‍্যাঙ্কিং", icon: Trophy },
  { href: "/profile", label: "প্রোফাইল", icon: User },
  { href: "/settings", label: "সেটিংস", icon: Settings },
];

function NavContent() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-surface/95 dark:bg-darksurface/95 backdrop-blur-xl border-t border-borderlight dark:border-slate-700 shadow-bottomnav safe-bottom">
      <div className="grid grid-cols-5 max-w-6xl mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center pt-2 pb-2.5 gap-0.5 transition"
            >
              <div
                className={`w-11 h-7 rounded-full flex items-center justify-center transition-all duration-200 ${
                  active ? "bg-primary/12" : ""
                }`}
              >
                <Icon
                  size={21}
                  strokeWidth={active ? 2.5 : 2}
                  className={
                    active
                      ? "text-primary"
                      : "text-textsecondary dark:text-slate-400"
                  }
                />
              </div>
              <span
                className={`text-[10.5px] leading-none font-medium ${
                  active
                    ? "text-primary"
                    : "text-textsecondary dark:text-slate-400"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function BottomNavigation() {
  return (
    <Suspense fallback={null}>
      <NavContent />
    </Suspense>
  );
}
