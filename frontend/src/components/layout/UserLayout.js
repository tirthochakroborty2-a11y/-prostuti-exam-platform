"use client";
import Header from "./Header";
import BottomNavigation from "@/components/navigation/BottomNavigation";

export default function UserLayout({
  children,
  title,
  showSearch = true,
  showNotif = true,
  showLogo = true,
}) {
  return (
    <div className="min-h-screen bg-background dark:bg-darkbg">
      <Header
        title={title}
        showSearch={showSearch}
        showNotif={showNotif}
        showLogo={showLogo}
      />
      <main className="max-w-6xl mx-auto px-4 pt-4 pb-24">{children}</main>
      <BottomNavigation />
    </div>
  );
}
