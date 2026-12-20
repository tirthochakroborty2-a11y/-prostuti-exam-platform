const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// ==================== PARSE CSV / EXCEL ====================

function normalizeRow(row) {
  // Handle both English and Bengali headers
  const get = (keys) => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== null && row[k] !== "") return row[k];
    }
    return null;
  };

  const education = get(["education_level", "Education Level", "education", "শিক্ষা স্তর", "class"]);
  const group = get(["group_name", "Group", "group", "গ্রুপ"]);
  const subject = get(["subject", "Subject", "subject_name", "বিষয়"]);
  const paper = get(["paper", "Paper", "পত্র"]);
  const chapter = get(["chapter", "Chapter", "chapter_name", "অধ্যায়"]);
  const type = get(["question_type", "Question Type", "type", "ধরন"]) || "mcq";
  const text = get(["question_text", "Question", "question", "প্রশ্ন"]);
  const optA = get(["option_a", "Option A", "A", "ক"]);
  const optB = get(["option_b", "Option B", "B", "খ"]);
  const optC = get(["option_c", "Option C", "C", "গ"]);
  const optD = get(["option_d", "Option D", "D", "ঘ"]);
  const correct = get(["correct_answer", "Correct Answer", "answer", "সঠিক উত্তর"]);
  const explanation = get(["explanation", "Explanation", "ব্যাখ্যা"]);
  const marks = Number(get(["marks", "Marks", "নম্বর"]) || 1);
  const negative = Number(get(["negative_marks", "Negative Marks", "নেগেটিভ"]) || 0);
  const difficulty = (get(["difficulty", "Difficulty", "কঠিনতা"]) || "medium").toString().toLowerCase();

  let correctIdx = null;
  if (correct !== null) {
    const c = correct.toString().trim().toUpperCase();
    if (c === "A" || c === "ক" || c === "1") correctIdx = 0;
    else if (c === "B" || c === "খ" || c === "2") correctIdx = 1;
    else if (c === "C" || c === "গ" || c === "3") correctIdx = 2;
    else if (c === "D" || c === "ঘ" || c === "4") correctIdx = 3;
    else if (!isNaN(Number(c))) correctIdx = Number(c);
  }

  const options = [optA, optB, optC, optD].filter((o) => o !== null && o !== undefined);

  return {
    education_level: education ? education.toString().trim() : null,
    group_name: group ? group.toString().trim() : null,
    subject_name: subject ? subject.toString().trim() : null,
    paper: paper ? paper.toString().trim() : null,
    chapter_name: chapter ? chapter.toString().trim() : null,
    question_type: type ? type.toString().trim().toLowerCase() : "mcq",
    question_text: text ? text.toString().trim() : null,
    options_json: options.length >= 2 ? options : null,
    correct_answer: correctIdx,
    explanation: explanation ? explanation.toString().trim() : null,
    marks: isNaN(marks) ? 1 : marks,
    negative_marks: isNaN(negative) ? 0 : negative,
    difficulty: ["easy","medium","hard"].includes(difficulty) ? difficulty : "medium",
  };
}

function validateQuestion(q) {
  const errors = [];
  if (!q.education_level) errors.push("education_level missing");
  if (!q.question_text || q.question_text.length < 3) errors.push("question_text missing");
  if (q.question_type === "mcq") {
    if (!q.options_json || q.options_json.length < 2) errors.push("options missing (need 2+)");
    if (q.correct_answer === null || q.correct_answer === undefined) errors.push("correct_answer missing/invalid");
  }
  return errors;
}

// ==================== TEXT PARSER ====================
// Format:
// Q: question text
// A) option A
// B) option B
// C) option C
// D) option D
// ANSWER: B
// EXPLANATION: text

function parseTextQuestions(text) {
  const blocks = text.split(/\n\s*\n|\n(?=Q[:.\s])/g).filter((b) => b.trim());
  const results = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    let q = { question_text: "", options: [], correct_answer: null, explanation: null };

    for (const line of lines) {
      if (/^(Q|প্রশ্ন)[:.\s)]/i.test(line)) {
        q.question_text = line.replace(/^(Q|প্রশ্ন)[:.\s)]+/i, "").trim();
      } else if (/^[A-D][).]\s*/i.test(line) || /^[ABCD]\s*[:.-]\s*/i.test(line)) {
        const m = line.match(/^([A-D])[).:\-]\s*(.*)/i);
        if (m) q.options.push(m[2].trim());
      } else if (/^(ANSWER|উত্তর)[:\s]/i.test(line)) {
        const val = line.replace(/^(ANSWER|উত্তর)[:\s]+/i, "").trim().toUpperCase();
        if (val === "A") q.correct_answer = 0;
        else if (val === "B") q.correct_answer = 1;
        else if (val === "C") q.correct_answer = 2;
        else if (val === "D") q.correct_answer = 3;
        else if (!isNaN(Number(val))) q.correct_answer = Number(val);
      } else if (/^(EXPLANATION|ব্যাখ্যা)[:\s]/i.test(line)) {
        q.explanation = line.replace(/^(EXPLANATION|ব্যাখ্যা)[:\s]+/i, "").trim();
      }
    }

    if (q.question_text) {
      results.push({
        education_level: null,
        group_name: null,
        subject_name: null,
        paper: null,
        chapter_name: null,
        question_type: "mcq",
        question_text: q.question_text,
        options_json: q.options.length >= 2 ? q.options : null,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        marks: 1,
        negative_marks: 0,
        difficulty: "medium",
      });
    }
  }
  return results;
}

// ==================== IMPORT EXCEL / CSV ====================

async function importExcelCSV(req, res, next) {
  try {
    const XLSX = require("xlsx");
    const { file_data, filename, default_category } = req.body;
    // file_data = base64 encoded file

    if (!file_data) return error(res, "file_data প্রয়োজন", [], 400);

    const buffer = Buffer.from(file_data, "base64");
    const wb = XLSX.read(buffer, { type: "buffer" });
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });

    if (!rows.length) return error(res, "ফাইলে কোনো ডেটা নেই", [], 400);

    const parsed = rows.map(normalizeRow);

    // Apply default category if provided
    if (default_category) {
      parsed.forEach((q) => {
        if (!q.education_level && default_category.education_level) q.education_level = default_category.education_level;
        if (!q.group_name && default_category.group_name) q.group_name = default_category.group_name;
        if (!q.paper && default_category.paper) q.paper = default_category.paper;
        if (!q.subject_name && default_category.subject_name) q.subject_name = default_category.subject_name;
        if (!q.chapter_name && default_category.chapter_name) q.chapter_name = default_category.chapter_name;
      });
    }

    // Validate each
    const valid = [];
    const invalid = [];
    parsed.forEach((q, i) => {
      const errs = validateQuestion(q);
      if (errs.length) invalid.push({ row: i + 1, errors: errs, data: q });
      else valid.push(q);
    });

    return success(res, {
      total: parsed.length,
      valid_count: valid.length,
      invalid_count: invalid.length,
      valid_questions: valid,
      invalid_questions: invalid,
    }, "File parsed successfully");
  } catch (e) { next(e); }
}

// ==================== IMPORT TEXT ====================

async function importText(req, res, next) {
  try {
    const { text, default_category } = req.body;
    if (!text || !text.trim()) return error(res, "text প্রয়োজন", [], 400);

    const parsed = parseTextQuestions(text);

    if (default_category) {
      parsed.forEach((q) => {
        if (!q.education_level && default_category.education_level) q.education_level = default_category.education_level;
        if (!q.group_name && default_category.group_name) q.group_name = default_category.group_name;
        if (!q.paper && default_category.paper) q.paper = default_category.paper;
      });
    }

    const valid = [];
    const invalid = [];
    parsed.forEach((q, i) => {
      const errs = validateQuestion(q);
      if (errs.length) invalid.push({ row: i + 1, errors: errs, data: q });
      else valid.push(q);
    });

    return success(res, {
      total: parsed.length,
      valid_count: valid.length,
      invalid_count: invalid.length,
      valid_questions: valid,
      invalid_questions: invalid,
    }, "Text parsed successfully");
  } catch (e) { next(e); }
}

// ==================== IMPORT JSON ====================

async function importJSON(req, res, next) {
  try {
    const { questions, default_category } = req.body;
    if (!Array.isArray(questions) || !questions.length) return error(res, "questions array প্রয়োজন", [], 400);

    const parsed = questions.map((q) => ({
      education_level: q.education_level || default_category?.education_level || null,
      group_name: q.group_name || default_category?.group_name || null,
      subject_name: q.subject_name || default_category?.subject_name || null,
      paper: q.paper || default_category?.paper || null,
      chapter_name: q.chapter_name || default_category?.chapter_name || null,
      question_type: q.question_type || "mcq",
      question_text: q.question_text,
      options_json: q.options_json || q.options || null,
      correct_answer: q.correct_answer,
      explanation: q.explanation || null,
      marks: Number(q.marks || 1),
      negative_marks: Number(q.negative_marks || 0),
      difficulty: q.difficulty || "medium",
    }));

    const valid = [];
    const invalid = [];
    parsed.forEach((q, i) => {
      const errs = validateQuestion(q);
      if (errs.length) invalid.push({ row: i + 1, errors: errs, data: q });
      else valid.push(q);
    });

    return success(res, {
      total: parsed.length,
      valid_count: valid.length,
      invalid_count: invalid.length,
      valid_questions: valid,
      invalid_questions: invalid,
    }, "JSON parsed successfully");
  } catch (e) { next(e); }
}

// ==================== CONFIRM IMPORT (Save to DB) ====================

async function confirmImport(req, res, next) {
  try {
    const { questions, import_method = "manual", filename = null, batch_code } = req.body;
    if (!Array.isArray(questions) || !questions.length) return error(res, "questions array প্রয়োজন", [], 400);

    // Create batch
    const bc = batch_code || `BATCH-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const { data: batch } = await supabase
      .from("question_import_batches")
      .insert({
        batch_code: bc,
        import_method,
        filename,
        total_questions: questions.length,
        valid_questions: questions.length,
        error_questions: 0,
        duplicate_questions: 0,
        status: "completed",
        created_by: req.user.id,
      })
      .select("*")
      .single();

    const payloads = questions.map((q) => ({
      education_level: q.education_level,
      group_name: q.group_name || null,
      subject_id: q.subject_id || null,
      paper: q.paper || null,
      chapter_id: q.chapter_id || null,
      question_type: q.question_type || "mcq",
      question_text: q.question_text,
      question_image: q.question_image || null,
      options_json: q.options_json || null,
      correct_answer: q.correct_answer,
      explanation: q.explanation || null,
      marks: Number(q.marks || 1),
      negative_marks: Number(q.negative_marks || 0),
      difficulty: q.difficulty || "medium",
      status: "pending",
      is_public: false,
      created_by: req.user.id,
    }));

    const { data: inserted, error: insErr } = await supabase
      .from("question_bank")
      .insert(payloads)
      .select("id");

    if (insErr) throw insErr;

    return success(res, {
      batch_id: batch?.id,
      batch_code: bc,
      inserted_count: inserted?.length || 0,
    }, `${inserted?.length || 0}টি প্রশ্ন import সফল!`);
  } catch (e) { next(e); }
}

// ==================== IMPORT HISTORY ====================

async function importHistory(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("question_import_batches")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (dbErr) throw dbErr;
    return success(res, data || [], "Import history fetched");
  } catch (e) { next(e); }
}

module.exports = {
  importExcelCSV,
  importText,
  importJSON,
  confirmImport,
  importHistory,
};
