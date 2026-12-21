"use client";
import Link from "next/link";
import { FileText } from "lucide-react";
import AuthAwareShell from "@/components/layout/AuthAwareShell";

export default function TermsPage() {
  return (
    <AuthAwareShell title="Terms of Service">
      <div className="bg-white dark:bg-darksurface rounded-card-lg p-6 md:p-10 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center">
            <FileText size={24} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-textprimary dark:text-darktext">
              Terms of Service
            </h1>
            <p className="text-xs text-textsecondary mt-0.5">Last updated: December 2024</p>
          </div>
        </div>

        <div className="text-sm text-textprimary dark:text-darktext leading-relaxed space-y-6">
          <section>
            <h2 className="text-lg font-bold mb-2">১. সম্মতি</h2>
            <p>Prostuti (প্রস্তুতি) ব্যবহার করে আপনি এই Terms of Service মেনে নিচ্ছেন।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">২. প্ল্যাটফর্মের উদ্দেশ্য</h2>
            <p>Prostuti একটি অনলাইন পরীক্ষা প্রস্তুতি প্ল্যাটফর্ম। HSC, SSC, Admission ও অন্যান্য প্রতিযোগিতামূলক পরীক্ষার প্রস্তুতির জন্য।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৩. অ্যাকাউন্ট শর্তাবলী</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>একটি ইমেইল দিয়ে একটি অ্যাকাউন্ট</li>
              <li>সঠিক ও সত্যিকারের তথ্য দিতে হবে</li>
              <li>আপনার পাসওয়ার্ড গোপন রাখার দায়িত্ব আপনার</li>
              <li>একাধিক অ্যাকাউন্ট খুললে ব্যান করা হবে</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৪. ব্যবহারকারীর আচরণ</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>কোনো প্রকার cheating করবেন না</li>
              <li>পরীক্ষার সময় অন্যকে সাহায্য করবেন না</li>
              <li>প্ল্যাটফর্মের ক্ষতি করবেন না</li>
              <li>অশ্লীল বা বেআইনি কনটেন্ট তৈরি করবেন না</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৫. পরীক্ষা সংক্রান্ত</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>পরীক্ষার সময় ও নিয়ম Admin নির্ধারণ করেন</li>
              <li>সময় শেষ হলে অটো জমা হবে</li>
              <li>ফলাফল Admin-এর policy অনুযায়ী প্রকাশিত হবে</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৬. কনটেন্ট মালিকানা</h2>
            <p>প্ল্যাটফর্মে থাকা সব প্রশ্ন, ব্যাখ্যা, ডিজাইন ও কোড Prostuti-এর সম্পত্তি।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৭. Custom Exam</h2>
            <p>User-রা নিজের Custom Exam তৈরি করতে পারবেন। Admin-এর প্রশ্ন ব্যবহার করলে সেগুলো Admin-এর সম্পত্তি।</p>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৮. নিষিদ্ধ কার্যক্রম</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>প্ল্যাটফর্ম hack করার চেষ্টা</li>
              <li>অন্য user-এর অ্যাকাউন্টে অনুপ্রবেশ</li>
              <li>স্ক্রিপ্ট বা বট দিয়ে পরীক্ষা দেওয়া</li>
              <li>স্প্যাম বা অননুমোদিত বিজ্ঞাপন</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-2">৯. অ্যাকাউন্ট স্থগিত</h2>
            <p>নিয়ম ভঙ্গ করলে আমরা আপনার অ্যাকাউন্ট স্থগিত বা বাতিল করার অধিকার রাখি।</p>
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
          <Link href="/privacy" className="text-sm text-primary font-medium hover:underline">
            Privacy Policy দেখুন →
          </Link>
        </div>
      </div>
    </AuthAwareShell>
  );
}
