"use client";
import Link from "next/link";
import { Shield } from "lucide-react";
import AuthAwareShell from "@/components/layout/AuthAwareShell";

export default function PrivacyPage() {
  return (
    <AuthAwareShell title="Privacy Policy">
      <div className="bg-white dark:bg-darksurface rounded-card-lg p-6 md:p-10 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center">
            <Shield size={24} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-textprimary dark:text-darktext">
              Privacy Policy
            </h1>
            <p className="text-xs text-textsecondary mt-0.5">Last updated: December 2024</p>
          </div>
        </div>

        <div className="text-sm text-textprimary dark:text-darktext leading-relaxed space-y-6">
          <section>
            <h2 className="text-lg font-bold mb-2">১. ভূমিকা</h2>
            <p>Prostuti (প্রস্তুতি) — একটি অনলাইন পরীক্ষা প্রস্তুতি প্ল্যাটফর্ম। আমরা আপনার গোপনীয়তাকে গুরুত্ব দিই। এই Privacy Policy-তে বলা হয়েছে আমরা কী তথ্য সংগ্রহ করি, কীভাবে ব্যবহার করি এবং কীভাবে সুরক্ষিত রাখি।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">২. আমরা যা তথ্য সংগ্রহ করি</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li><strong>অ্যাকাউন্ট তথ্য:</strong> নাম, ইমেইল, পাসওয়ার্ড (hashed), Google অ্যাকাউন্ট থেকে নাম ও ইমেইল</li>
              <li><strong>প্রোফাইল তথ্য:</strong> ফোন নম্বর, প্রতিষ্ঠান, শ্রেণি</li>
              <li><strong>পরীক্ষার তথ্য:</strong> আপনার পরীক্ষার উত্তর, ফলাফল, স্কোর, র‍্যাঙ্কিং</li>
              <li><strong>টেকনিক্যাল তথ্য:</strong> IP address, device info, browser info</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৩. তথ্য ব্যবহারের উদ্দেশ্য</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>অ্যাকাউন্ট তৈরি ও পরিচালনা</li>
              <li>পরীক্ষা দেওয়া, ফলাফল তৈরি ও ব্যাখ্যা দেখানো</li>
              <li>লিডারবোর্ড ও র‍্যাঙ্কিং তৈরি</li>
              <li>OTP ও সিকিউরিটি নোটিফিকেশন পাঠানো</li>
              <li>প্ল্যাটফর্মের উন্নতি ও নিরাপত্তা বজায় রাখা</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৪. Google OAuth</h2>
            <p>আপনি যদি Google দিয়ে লগইন করেন, আমরা শুধু আপনার নাম, ইমেইল এবং প্রোফাইল ছবি সংগ্রহ করি। আমরা আপনার Google পাসওয়ার্ড কখনোই দেখি না বা সংরক্ষণ করি না। Google-এর Privacy Policy প্রযোজ্য: <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline">policies.google.com/privacy</a></p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৫. ডেটা শেয়ারিং</h2>
            <p>আমরা আপনার ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি করি না। শুধু নিম্নলিখিত ক্ষেত্রে শেয়ার করি:</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>আইনি বাধ্যবাধকতা থাকলে</li>
              <li>প্ল্যাটফর্মের নিরাপত্তা রক্ষার জন্য</li>
              <li>Trusted service providers (Supabase, Resend, Vercel, Render)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৬. ডেটা সিকিউরিটি</h2>
            <p>আপনার ডেটা সুরক্ষিত রাখতে আমরা ব্যবহার করি:</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>HTTPS এনক্রিপশন</li>
              <li>bcrypt পাসওয়ার্ড hashing</li>
              <li>JWT টোকেন authentication</li>
              <li>Row-level security (Supabase)</li>
              <li>Rate limiting</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৭. আপনার অধিকার</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>আপনার তথ্য দেখতে ও আপডেট করতে পারবেন</li>
              <li>অ্যাকাউন্ট ডিলিট করতে পারবেন</li>
              <li>আপনার ডেটা export করতে পারবেন</li>
              <li>যেকোনো প্রশ্নের জন্য যোগাযোগ করতে পারবেন</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৮. Cookies</h2>
            <p>আমরা সেশন ম্যানেজমেন্টের জন্য cookie ব্যবহার করি।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৯. শিশুদের গোপনীয়তা</h2>
            <p>আমাদের প্ল্যাটফর্ম ১৩ বছরের বেশি বয়সী ব্যবহারকারীদের জন্য।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">১০. যোগাযোগ</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Email: <a href="mailto:tirthochakroborty04@gmail.com" className="text-primary underline">tirthochakroborty04@gmail.com</a></li>
              <li>Support: <Link href="/support" className="text-primary underline">/support</Link></li>
            </ul>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700 text-center">
          <Link href="/terms" className="text-sm text-primary font-medium hover:underline">
            Terms of Service দেখুন →
          </Link>
        </div>
      </div>
    </AuthAwareShell>
  );
}
