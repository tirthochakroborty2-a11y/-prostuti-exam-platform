const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// Simple parser (same logic as bulkImportController)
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
      } else if (/^(EXPLANATION|ব্যাখ্যা)[:\s]/i.test(line)) {
        q.explanation = line.replace(/^(EXPLANATION|ব্যাখ্যা)[:\s]+/i, "").trim();
      }
    }
    if (q.question_text) {
      results.push({
        education_level: null, group_name: null, subject_name: null,
        paper: null, chapter_name: null, question_type: "mcq",
        question_text: q.question_text,
        options_json: q.options.length >= 2 ? q.options : null,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        marks: 1, negative_marks: 0, difficulty: "medium",
      });
    }
  }
  return results;
}

// ==================== WORD (.docx) IMPORT ====================

async function importWord(req, res, next) {
  try {
    const mammoth = require("mammoth");
    const { file_data, default_category } = req.body;
    if (!file_data) return error(res, "file_data প্রয়োজন", [], 400);

    const buffer = Buffer.from(file_data, "base64");
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value || "";

    if (!text.trim()) return error(res, "Word file-এ কোনো text পাওয়া যায়নি", [], 400);

    const parsed = parseTextQuestions(text);
    if (default_category) {
      parsed.forEach((q) => {
        if (!q.education_level && default_category.education_level) q.education_level = default_category.education_level;
        if (!q.group_name && default_category.group_name) q.group_name = default_category.group_name;
        if (!q.paper && default_category.paper) q.paper = default_category.paper;
      });
    }

    const valid = [], invalid = [];
    parsed.forEach((q, i) => {
      const errs = [];
      if (!q.education_level) errs.push("education_level missing");
      if (!q.question_text || q.question_text.length < 3) errs.push("question_text missing");
      if (q.options_json?.length < 2) errs.push("options missing");
      if (q.correct_answer === null) errs.push("correct_answer missing");
      if (errs.length) invalid.push({ row: i + 1, errors: errs, data: q });
      else valid.push(q);
    });

    return success(res, {
      total: parsed.length,
      valid_count: valid.length,
      invalid_count: invalid.length,
      valid_questions: valid,
      invalid_questions: invalid,
      extracted_text: text.substring(0, 500),
    }, "Word parsed successfully");
  } catch (e) { next(e); }
}

// ==================== PDF IMPORT ====================

async function importPDF(req, res, next) {
  try {
    const pdfParse = require("pdf-parse");
    const { file_data, default_category } = req.body;
    if (!file_data) return error(res, "file_data প্রয়োজন", [], 400);

    const buffer = Buffer.from(file_data, "base64");
    const data = await pdfParse(buffer);
    const text = data.text || "";

    if (!text.trim()) return error(res, "PDF-এ কোনো text পাওয়া যায়নি (scanned PDF হলে OCR ব্যবহার করুন)", [], 400);

    const parsed = parseTextQuestions(text);
    if (default_category) {
      parsed.forEach((q) => {
        if (!q.education_level && default_category.education_level) q.education_level = default_category.education_level;
        if (!q.group_name && default_category.group_name) q.group_name = default_category.group_name;
        if (!q.paper && default_category.paper) q.paper = default_category.paper;
      });
    }

    const valid = [], invalid = [];
    parsed.forEach((q, i) => {
      const errs = [];
      if (!q.education_level) errs.push("education_level missing");
      if (!q.question_text || q.question_text.length < 3) errs.push("question_text missing");
      if (q.options_json?.length < 2) errs.push("options missing");
      if (q.correct_answer === null) errs.push("correct_answer missing");
      if (errs.length) invalid.push({ row: i + 1, errors: errs, data: q });
      else valid.push(q);
    });

    return success(res, {
      total: parsed.length,
      valid_count: valid.length,
      invalid_count: invalid.length,
      valid_questions: valid,
      invalid_questions: invalid,
      extracted_text: text.substring(0, 500),
    }, "PDF parsed successfully");
  } catch (e) { next(e); }
}

// ==================== OCR IMAGE IMPORT ====================

async function importOCR(req, res, next) {
  try {
    const Tesseract = require("tesseract.js");
    const { file_data, default_category } = req.body;
    if (!file_data) return error(res, "file_data প্রয়োজন", [], 400);

    const buffer = Buffer.from(file_data, "base64");

    const { data: { text } } = await Tesseract.recognize(buffer, "eng+ben", {
      logger: () => {},
    });

    if (!text.trim()) return error(res, "Image থেকে কোনো text পাওয়া যায়নি", [], 400);

    const parsed = parseTextQuestions(text);
    if (default_category) {
      parsed.forEach((q) => {
        if (!q.education_level && default_category.education_level) q.education_level = default_category.education_level;
        if (!q.group_name && default_category.group_name) q.group_name = default_category.group_name;
        if (!q.paper && default_category.paper) q.paper = default_category.paper;
      });
    }

    const valid = [], invalid = [];
    parsed.forEach((q, i) => {
      const errs = [];
      if (!q.education_level) errs.push("education_level missing");
      if (!q.question_text || q.question_text.length < 3) errs.push("question_text missing");
      if (q.options_json?.length < 2) errs.push("options missing");
      if (q.correct_answer === null) errs.push("correct_answer missing");
      if (errs.length) invalid.push({ row: i + 1, errors: errs, data: q });
      else valid.push(q);
    });

    return success(res, {
      total: parsed.length,
      valid_count: valid.length,
      invalid_count: invalid.length,
      valid_questions: valid,
      invalid_questions: invalid,
      extracted_text: text.substring(0, 500),
    }, "OCR completed");
  } catch (e) { next(e); }
}

module.exports = { importWord, importPDF, importOCR };
