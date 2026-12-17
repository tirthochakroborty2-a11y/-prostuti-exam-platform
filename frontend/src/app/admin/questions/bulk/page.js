"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Upload, FileJson, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const SAMPLE = `[
  {
    "class_id": "9df1dfa2-f987-4df3-a4c1-b365d8b9c05a",
    "group_id": "d56a6245-fb89-470c-80ee-7aca654cbef5",
    "subject_id": "58238ce5-20b9-4e5b-9732-8ff6c5c6abcb",
    "question_text": "আলোর বেগ কত?",
    "options_json": ["3×10^8 m/s", "3×10^6 m/s", "3×10^5 m/s", "3×10^7 m/s"],
    "correct_answer": 0,
    "marks": 1,
    "negative_marks": 0.25,
    "explanation": "আলোর বেগ শূন্য মাধ্যমে 3×10^8 m/s",
    "difficulty": "easy",
    "source_type": "practice"
  }
]`;

export default function BulkImportPage() {
  const router = useRouter();
  const [jsonText, setJsonText] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [parseError, setParseError] = useState("");

  function parseJson() {
    setParseError("");
    setPreview(null);
    if (!jsonText.trim()) {
      setParseError("JSON লিখুন");
      return;
    }
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed)) {
        setParseError("একটি array ([...]) হতে হবে");
        return;
      }
      if (parsed.length === 0) {
        setParseError("কমপক্ষে ১টি প্রশ্ন থাকতে হবে");
        return;
      }
      setPreview(parsed);
      toast.success(`${parsed.length}টি প্রশ্ন parsed`);
    } catch (e) {
      setParseError("JSON ভুল: " + e.message);
    }
  }

  async function importNow() {
    if (!preview || preview.length === 0) return;
    setLoading(true);
    try {
      const res = await api.post("/admin/questions/bulk", { questions: preview });
      toast.success(res.data.message);
      router.push("/admin/questions");
    } catch (e) {
      const errs = e.response?.data?.errors;
      if (Array.isArray(errs) && errs.length) {
        toast.error(`${errs.length}টি প্রশ্নে সমস্যা আছে`);
      } else {
        toast.error(getErrorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AdminLayout title="Bulk Import" subtitle="একসাথে অনেক প্রশ্ন যোগ করুন">
      <div className="max-w-4xl space-y-4">
        <div className="bg-secondary/10 border border-secondary/30 rounded-card p-4 flex items-start gap-3">
          <AlertCircle size={20} className="text-secondary shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-bold text-secondary mb-1">কিভাবে ব্যবহার করবেন?</div>
            <div className="text-textsecondary text-xs leading-relaxed">
              নিচের বক্সে প্রশ্নগুলোর <strong>JSON Array</strong> paste করুন। প্রতিটি প্রশ্নে
              থাকতে হবে: <code className="px-1 bg-white dark:bg-slate-800 rounded">class_id</code>,
              <code className="px-1 bg-white dark:bg-slate-800 rounded">subject_id</code>,
              <code className="px-1 bg-white dark:bg-slate-800 rounded">question_text</code>,
              <code className="px-1 bg-white dark:bg-slate-800 rounded">options_json</code> (৪টি),
              <code className="px-1 bg-white dark:bg-slate-800 rounded">correct_answer</code> (০-৩)।
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold flex items-center gap-2">
              <FileJson size={18} className="text-primary" /> JSON Data
            </h3>
            <button
              onClick={() => setJsonText(SAMPLE)}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 font-medium"
            >
              Sample দেখান
            </button>
          </div>
          <textarea
            value={jsonText}
            onChange={(e) => { setJsonText(e.target.value); setPreview(null); setParseError(""); }}
            rows={16}
            placeholder='[{"class_id":"...", "question_text":"...", ...}]'
            className="w-full px-4 py-3 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono outline-none focus:border-primary"
          />

          {parseError && (
            <div className="mt-3 p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs font-medium flex items-start gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {parseError}
            </div>
          )}

          <div className="flex gap-2 mt-4">
            <button
              onClick={parseJson}
              className="h-11 px-5 rounded-input bg-secondary text-white text-sm font-medium flex items-center gap-2"
            >
              <FileJson size={16} /> Parse & Preview
            </button>
          </div>
        </div>

        {preview && preview.length > 0 && (
          <>
            <div className="bg-success/10 border border-success/30 rounded-card p-4 flex items-start gap-3">
              <CheckCircle2 size={20} className="text-success shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-bold text-success mb-1">
                  {preview.length}টি প্রশ্ন ready
                </div>
                <div className="text-textsecondary text-xs">
                  নিচে preview দেখুন, তারপর "Import করুন" ক্লিক করুন
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700">
              <h3 className="font-bold mb-3">Preview (প্রথম ৫টি)</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {preview.slice(0, 5).map((q, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs">
                    <div className="font-semibold mb-1">{idx + 1}. {q.question_text}</div>
                    <div className="grid grid-cols-2 gap-1 mt-1">
                      {q.options_json?.map((o, i) => (
                        <div
                          key={i}
                          className={i === q.correct_answer ? "text-success font-medium" : "text-textsecondary"}
                        >
                          {String.fromCharCode(65 + i)}. {o}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {preview.length > 5 && (
                  <div className="text-xs text-textsecondary text-center py-2">
                    ... এবং আরো {preview.length - 5}টি
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 pb-10">
              <Link
                href="/admin/questions"
                className="h-11 px-5 rounded-input bg-slate-100 dark:bg-slate-700 text-sm font-medium flex items-center gap-2"
              >
                <ArrowLeft size={16} /> বাতিল
              </Link>
              <button
                onClick={importNow}
                disabled={loading}
                className="h-11 px-6 rounded-input bg-gradient-to-r from-success to-primary text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60 shadow-lg shadow-success/30"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                {loading ? "Import হচ্ছে..." : `${preview.length}টি প্রশ্ন Import করুন`}
              </button>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
