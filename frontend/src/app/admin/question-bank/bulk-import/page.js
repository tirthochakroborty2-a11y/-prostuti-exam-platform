"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ArrowLeft, Upload, FileSpreadsheet, FileText, FileJson,
  Loader2, CheckCircle2, AlertCircle, X, Save, Clock,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/utils";

const METHODS = [
  { id: "excel", label: "Excel / CSV", icon: FileSpreadsheet, desc: "xlsx, xls, csv" },
  { id: "text", label: "Copy-Paste Text", icon: FileText, desc: "একাধিক প্রশ্ন paste করুন" },
  { id: "json", label: "JSON", icon: FileJson, desc: "Structured JSON" },
  { id: "word", label: "Word", icon: FileText, desc: ".docx file" },
  { id: "pdf", label: "PDF", icon: FileText, desc: ".pdf (text-based)" },
  { id: "ocr", label: "Image / OCR", icon: FileText, desc: "JPG, PNG" },
];

const SAMPLE_TEXT = `Q: একক ভেক্টরের মান কত?
A) 0
B) 1
C) 2
D) 10
ANSWER: B
EXPLANATION: একক ভেক্টরের মান ১।

Q: স্কেলার রাশির উদাহরণ কোনটি?
A) বেগ
B) বল
C) দ্রুতি
D) সরণ
ANSWER: C`;

const EDUCATION_LEVELS = ["HSC", "SSC", "Class 9", "Class 8", "Admission", "Job"];
const PAPERS = ["1st Paper", "2nd Paper", "Full Subject"];

export default function BulkImportPage() {
  const router = useRouter();
  const [method, setMethod] = useState("excel");
  const [textInput, setTextInput] = useState("");
  const [jsonInput, setJsonInput] = useState("");
  const [fileBase64, setFileBase64] = useState(null);
  const [filename, setFilename] = useState("");
  const [defaultCat, setDefaultCat] = useState({
    education_level: "HSC", group_name: "", paper: "", subject_name: "", chapter_name: "",
  });
  const [parsed, setParsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  const { data: subjects } = useQuery({
    queryKey: ["bi-subjects"],
    queryFn: async () => (await api.get("/admin/subjects-full")).data.data,
  });

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      setFileBase64(base64);
    };
    reader.readAsDataURL(file);
  }

  async function handleParse() {
    setLoading(true);
    setParsed(null);
    try {
      let res;
      if (method === "excel") {
        if (!fileBase64) { toast.error("File select করুন"); setLoading(false); return; }
        res = await api.post("/admin/bulk-import/excel-csv", {
          file_data: fileBase64,
          filename,
          default_category: defaultCat,
        });
      } else if (method === "word") {
        if (!fileBase64) { toast.error("File select করুন"); setLoading(false); return; }
        res = await api.post("/admin/bulk-import/word", {
          file_data: fileBase64,
          filename,
          default_category: defaultCat,
        });
      } else if (method === "pdf") {
        if (!fileBase64) { toast.error("File select করুন"); setLoading(false); return; }
        res = await api.post("/admin/bulk-import/pdf", {
          file_data: fileBase64,
          filename,
          default_category: defaultCat,
        });
      } else if (method === "ocr") {
        if (!fileBase64) { toast.error("File select করুন"); setLoading(false); return; }
        res = await api.post("/admin/bulk-import/ocr", {
          file_data: fileBase64,
          filename,
          default_category: defaultCat,
        });
      } else if (method === "text") {
        if (!textInput.trim()) { toast.error("Text দিন"); setLoading(false); return; }
        res = await api.post("/admin/bulk-import/text", {
          text: textInput,
          default_category: defaultCat,
        });
      } else if (method === "json") {
        if (!jsonInput.trim()) { toast.error("JSON দিন"); setLoading(false); return; }
        let arr;
        try { arr = JSON.parse(jsonInput); } catch (e) { toast.error("Invalid JSON"); setLoading(false); return; }
        res = await api.post("/admin/bulk-import/json", {
          questions: arr,
          default_category: defaultCat,
        });
      }
      setParsed(res.data.data);
      toast.success(`Parsed: ${res.data.data.valid_count} valid, ${res.data.data.invalid_count} invalid`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmImport() {
    if (!parsed || !parsed.valid_questions?.length) {
      toast.error("Import করার মতো কোনো প্রশ্ন নেই");
      return;
    }
    setImporting(true);
    try {
      const res = await api.post("/admin/bulk-import/confirm", {
        questions: parsed.valid_questions,
        import_method: method,
        filename,
      });
      toast.success(res.data.message);
      router.push("/admin/question-bank");
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setImporting(false);
    }
  }

  function removeInvalid(idx) {
    if (!parsed) return;
    const newValid = [...parsed.valid_questions];
    const [removed] = newValid.splice(idx, 1);
    setParsed({ ...parsed, valid_questions: newValid, valid_count: newValid.length });
  }

  return (
    <AdminLayout title="Bulk Import" subtitle="একসাথে অনেক প্রশ্ন যোগ করুন">
      <Link href="/admin/question-bank" className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mb-4">
        <ArrowLeft size={16} /> Question Bank
      </Link>

      {/* Method Selection */}
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <h3 className="font-bold mb-3 text-sm">Import Method</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {METHODS.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => { setMethod(m.id); setParsed(null); }}
                className={`p-3 rounded-xl text-left border-2 transition ${method === m.id ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
              >
                <Icon size={20} className={method === m.id ? "text-primary" : "text-textsecondary"} />
                <div className="text-xs font-bold mt-1">{m.label}</div>
                <div className="text-[10px] text-textsecondary">{m.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Default Category */}
      <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        <h3 className="font-bold mb-3 text-sm">Default Category (সব প্রশ্নে apply হবে)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <select value={defaultCat.education_level} onChange={(e) => setDefaultCat({ ...defaultCat, education_level: e.target.value })} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
            <option value="">Education Level</option>
            {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select value={defaultCat.subject_name} onChange={(e) => setDefaultCat({ ...defaultCat, subject_name: e.target.value })} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
            <option value="">Subject</option>
            {subjects?.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          <select value={defaultCat.paper} onChange={(e) => setDefaultCat({ ...defaultCat, paper: e.target.value })} className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
            <option value="">Paper</option>
            {PAPERS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input type="text" value={defaultCat.chapter_name} onChange={(e) => setDefaultCat({ ...defaultCat, chapter_name: e.target.value })} placeholder="Chapter" className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
          <input type="text" value={defaultCat.group_name} onChange={(e) => setDefaultCat({ ...defaultCat, group_name: e.target.value })} placeholder="Group" className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        </div>
      </div>

      {/* Input Method */}
      <div className="bg-white dark:bg-darksurface rounded-card p-5 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
        {method === "excel" && (
          <div>
            <h3 className="font-bold mb-3 flex items-center gap-2"><FileSpreadsheet size={18} className="text-primary" /> Excel / CSV Upload</h3>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
            {filename && <div className="mt-2 text-xs text-textsecondary">Selected: {filename}</div>}
            <div className="mt-3 p-3 rounded-xl bg-primary/5 border border-primary/20 text-xs text-textsecondary">
              <strong>Columns:</strong> education_level, group_name, subject, paper, chapter, question_type, question_text, option_a, option_b, option_c, option_d, correct_answer (A/B/C/D), explanation, marks, negative_marks, difficulty
            </div>
          </div>
        )}

        {method === "word" && (
          <div>
            <h3 className="font-bold mb-3 flex items-center gap-2"><FileText size={18} className="text-primary" /> Word (.docx) Upload</h3>
            <input type="file" accept=".docx" onChange={handleFile} className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
            {filename && <div className="mt-2 text-xs text-textsecondary">Selected: {filename}</div>}
            <div className="mt-3 p-3 rounded-xl bg-primary/5 border border-primary/20 text-xs text-textsecondary">
              Word file-এ Q:, A), B), C), D), ANSWER:, EXPLANATION: format-এ প্রশ্ন থাকতে হবে।
            </div>
          </div>
        )}

        {method === "pdf" && (
          <div>
            <h3 className="font-bold mb-3 flex items-center gap-2"><FileText size={18} className="text-primary" /> PDF Upload</h3>
            <input type="file" accept=".pdf" onChange={handleFile} className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
            {filename && <div className="mt-2 text-xs text-textsecondary">Selected: {filename}</div>}
            <div className="mt-3 p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-warning">
              Text-based PDF কাজ করবে। Scanned PDF হলে OCR ব্যবহার করুন।
            </div>
          </div>
        )}

        {method === "ocr" && (
          <div>
            <h3 className="font-bold mb-3 flex items-center gap-2"><FileText size={18} className="text-primary" /> Image / OCR Upload</h3>
            <input type="file" accept="image/*" onChange={handleFile} className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
            {filename && <div className="mt-2 text-xs text-textsecondary">Selected: {filename}</div>}
            <div className="mt-3 p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-warning">
              OCR-এ ভুল হতে পারে — Preview-তে দেখে edit করুন। Math/Diagram extraction সীমিত।
            </div>
          </div>
        )}

        {method === "text" && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold flex items-center gap-2"><FileText size={18} className="text-primary" /> Copy-Paste Text</h3>
              <button onClick={() => setTextInput(SAMPLE_TEXT)} className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 font-medium">Sample দেখান</button>
            </div>
            <textarea value={textInput} onChange={(e) => setTextInput(e.target.value)} rows={12} placeholder="Q: প্রশ্ন...\nA) option A\nB) option B\nC) option C\nD) option D\nANSWER: B\nEXPLANATION: ..." className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono" />
          </div>
        )}

        {method === "json" && (
          <div>
            <h3 className="font-bold mb-2 flex items-center gap-2"><FileJson size={18} className="text-primary" /> JSON Input</h3>
            <textarea value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} rows={12} placeholder='[{"question_text": "...", "options_json": [...], "correct_answer": 0, ...}]' className="w-full px-3 py-2 rounded-input border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono" />
          </div>
        )}

        <button
          onClick={handleParse}
          disabled={loading}
          className="mt-4 h-11 px-6 rounded-input bg-primary text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          {loading ? "Parsing..." : "Parse & Preview"}
        </button>
      </div>

      {/* Preview */}
      {parsed && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-white dark:bg-darksurface rounded-card p-3 text-center shadow-card">
              <div className="text-2xl font-bold text-primary">{parsed.total}</div>
              <div className="text-[11px] text-textsecondary">মোট</div>
            </div>
            <div className="bg-success/10 border border-success/30 rounded-card p-3 text-center">
              <div className="text-2xl font-bold text-success">{parsed.valid_count}</div>
              <div className="text-[11px] text-success">সফল</div>
            </div>
            <div className="bg-danger/10 border border-danger/30 rounded-card p-3 text-center">
              <div className="text-2xl font-bold text-danger">{parsed.invalid_count}</div>
              <div className="text-[11px] text-danger">ভুল</div>
            </div>
          </div>

          {parsed.valid_questions?.length > 0 && (
            <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-slate-100 dark:border-slate-700 mb-4">
              <h3 className="font-bold mb-3 flex items-center gap-2 text-sm">
                <CheckCircle2 size={16} className="text-success" /> Valid ({parsed.valid_count})
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {parsed.valid_questions.map((q, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-success/10 text-success text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium line-clamp-2">{q.question_text}</div>
                      {q.options_json && (
                        <div className="grid grid-cols-2 gap-1 mt-1.5 text-[11px]">
                          {q.options_json.map((o, i) => (
                            <div key={i} className={i === q.correct_answer ? "text-success font-bold" : "text-textsecondary"}>
                              {String.fromCharCode(65 + i)}. {o}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <button onClick={() => removeInvalid(idx)} className="p-1.5 rounded-lg hover:bg-danger/10 text-danger shrink-0">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {parsed.invalid_questions?.length > 0 && (
            <div className="bg-white dark:bg-darksurface rounded-card p-4 shadow-card border border-danger/30 mb-4">
              <h3 className="font-bold mb-3 flex items-center gap-2 text-sm text-danger">
                <AlertCircle size={16} /> Invalid ({parsed.invalid_count}) — এগুলো Import হবে না
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {parsed.invalid_questions.map((iq, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-xs">
                    <div className="font-bold">Row {iq.row}: {iq.errors?.join(", ")}</div>
                    <div className="text-textsecondary mt-1">{iq.data?.question_text || "(no text)"}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {parsed.valid_count > 0 && (
            <button
              onClick={handleConfirmImport}
              disabled={importing}
              className="w-full h-14 rounded-btn bg-gradient-to-r from-success to-primary text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-success/30 disabled:opacity-60"
            >
              {importing ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
              {importing ? "Import হচ্ছে..." : `${parsed.valid_count}টি প্রশ্ন Import করুন`}
            </button>
          )}
        </>
      )}
    </AdminLayout>
  );
}
