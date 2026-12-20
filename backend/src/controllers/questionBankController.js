const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// ==================== QUESTION BANK CRUD ====================

async function createQuestionBank(req, res, next) {
  try {
    const {
      education_level, group_name, subject_id, paper, chapter_id,
      question_type, question_text, question_image,
      options_json, correct_answer, explanation,
      cq_passage, cq_questions, written_answer,
      marks, negative_marks, difficulty, status = "pending",
    } = req.body;

    if (!education_level || !question_type || !question_text) {
      return error(res, "education_level, question_type, question_text প্রয়োজন", [], 400);
    }

    if (question_type === "mcq" && (!Array.isArray(options_json) || options_json.length < 2)) {
      return error(res, "MCQ-এর জন্য options_json প্রয়োজন", [], 400);
    }

    const payload = {
      education_level,
      group_name: group_name || null,
      subject_id: subject_id || null,
      paper: paper || null,
      chapter_id: chapter_id || null,
      question_type,
      question_text,
      question_image: question_image || null,
      options_json: options_json || null,
      correct_answer: correct_answer !== undefined ? Number(correct_answer) : null,
      explanation: explanation || null,
      cq_passage: cq_passage || null,
      cq_questions: cq_questions || null,
      written_answer: written_answer || null,
      marks: Number(marks || 1),
      negative_marks: Number(negative_marks || 0),
      difficulty: difficulty || "medium",
      status,
      is_public: status === "public",
      created_by: req.user.id,
    };

    const { data, error: dbErr } = await supabase
      .from("question_bank")
      .insert(payload)
      .select("*")
      .single();

    if (dbErr) throw dbErr;
    return success(res, data, "প্রশ্ন তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function listQuestionBank(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;

    const {
      education_level, group_name, subject_id, paper, chapter_id,
      question_type, difficulty, status, search,
    } = req.query;

    let q = supabase
      .from("question_bank")
      .select("*, subjects(name), chapters(name)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (education_level) q = q.eq("education_level", education_level);
    if (group_name) q = q.eq("group_name", group_name);
    if (subject_id) q = q.eq("subject_id", subject_id);
    if (paper) q = q.eq("paper", paper);
    if (chapter_id) q = q.eq("chapter_id", chapter_id);
    if (question_type) q = q.eq("question_type", question_type);
    if (difficulty) q = q.eq("difficulty", difficulty);
    if (status) q = q.eq("status", status);
    if (search) q = q.ilike("question_text", `%${search}%`);

    const { data, error: dbErr, count } = await q;
    if (dbErr) throw dbErr;

    return success(res, {
      questions: data || [],
      pagination: { page, limit, total: count || 0, total_pages: Math.ceil((count || 0) / limit) },
    }, "Questions fetched");
  } catch (e) { next(e); }
}

async function updateQuestionBank(req, res, next) {
  try {
    const { id } = req.params;
    const allowed = [
      "education_level","group_name","subject_id","paper","chapter_id",
      "question_type","question_text","question_image",
      "options_json","correct_answer","explanation",
      "cq_passage","cq_questions","written_answer",
      "marks","negative_marks","difficulty","status","is_public",
    ];
    const patch = {};
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) patch[f] = req.body[f];
    });

    if (patch.status === "public") {
      patch.is_public = true;
      patch.approved_by = req.user.id;
      patch.approved_at = new Date().toISOString();
    } else if (patch.status === "approved" || patch.status === "pending") {
      patch.is_public = false;
    }

    const { data, error: dbErr } = await supabase
      .from("question_bank").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "প্রশ্ন আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteQuestionBank(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("question_bank").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "প্রশ্ন ডিলিট সফল");
  } catch (e) { next(e); }
}

async function approveQuestionBank(req, res, next) {
  try {
    const { id } = req.params;
    const { action } = req.body; // "approve" | "reject" | "publish"
    let status = "approved";
    if (action === "reject") status = "rejected";
    if (action === "publish") status = "public";

    const patch = {
      status,
      is_public: status === "public",
      approved_by: req.user.id,
      approved_at: new Date().toISOString(),
    };

    const { data, error: dbErr } = await supabase
      .from("question_bank").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, `প্রশ্ন ${status} করা হয়েছে`);
  } catch (e) { next(e); }
}

// ==================== PUBLIC QUESTION BANK (Users) ====================

async function listPublicQuestionBank(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;

    const {
      education_level, group_name, subject_id, paper, chapter_id,
      question_type, difficulty, search,
    } = req.query;

    let q = supabase
      .from("question_bank")
      .select("id, education_level, group_name, subject_id, paper, chapter_id, question_type, question_text, question_image, options_json, marks, negative_marks, difficulty, subjects(name), chapters(name)", { count: "exact" })
      .eq("is_public", true)
      .eq("status", "public")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (education_level) q = q.eq("education_level", education_level);
    if (group_name) q = q.eq("group_name", group_name);
    if (subject_id) q = q.eq("subject_id", subject_id);
    if (paper) q = q.eq("paper", paper);
    if (chapter_id) q = q.eq("chapter_id", chapter_id);
    if (question_type) q = q.eq("question_type", question_type);
    if (difficulty) q = q.eq("difficulty", difficulty);
    if (search) q = q.ilike("question_text", `%${search}%`);

    const { data, error: dbErr, count } = await q;
    if (dbErr) throw dbErr;

    // SECURITY: correct_answer hide করো
    const safe = (data || []).map((q) => ({
      ...q,
      correct_answer: undefined,
      explanation: undefined,
      cq_questions: q.cq_questions ? q.cq_questions.map((cq) => ({ question: cq.question, marks: cq.marks })) : null,
      written_answer: undefined,
    }));

    return success(res, {
      questions: safe,
      pagination: { page, limit, total: count || 0, total_pages: Math.ceil((count || 0) / limit) },
    }, "Public questions fetched");
  } catch (e) { next(e); }
}

// ==================== IMPORT TO CUSTOM EXAM (Snapshot) ====================

async function importQuestionsToCustomExam(req, res, next) {
  try {
    const { id: customExamId } = req.params;
    const { question_ids } = req.body;

    if (!Array.isArray(question_ids) || question_ids.length === 0) {
      return error(res, "question_ids array প্রয়োজন", [], 400);
    }

    // Verify exam is owned by user
    const { data: exam } = await supabase
      .from("custom_exams").select("id, creator_id").eq("id", customExamId).single();
    if (!exam) return error(res, "Exam পাওয়া যায়নি", [], 404);
    if (exam.creator_id !== req.user.id) return error(res, "Unauthorized", [], 403);

    // Fetch public questions
    const { data: questions, error: qErr } = await supabase
      .from("question_bank")
      .select("*")
      .in("id", question_ids)
      .eq("is_public", true)
      .eq("status", "public");

    if (qErr) throw qErr;
    if (!questions || questions.length === 0) return error(res, "কোনো public প্রশ্ন পাওয়া যায়নি", [], 404);

    // Create snapshots
    const snapshots = questions.map((q, idx) => {
      const snapshot = {
        id: q.id,
        education_level: q.education_level,
        group_name: q.group_name,
        subject_id: q.subject_id,
        paper: q.paper,
        chapter_id: q.chapter_id,
        question_type: q.question_type,
        question_text: q.question_text,
        question_image: q.question_image,
        options_json: q.options_json,
        marks: Number(q.marks || 1),
        negative_marks: Number(q.negative_marks || 0),
        difficulty: q.difficulty,
        // SECURITY: no correct_answer, no explanation, no cq answers
        cq_passage: q.cq_passage,
        cq_questions: q.cq_questions ? q.cq_questions.map((cq) => ({ question: cq.question, marks: cq.marks })) : null,
      };
      return {
        custom_exam_id: customExamId,
        question_bank_id: q.id,
        question_snapshot: snapshot,
        marks: Number(q.marks || 1),
        negative_marks: Number(q.negative_marks || 0),
        order_index: idx,
      };
    });

    const { data: inserted, error: insErr } = await supabase
      .from("custom_exam_questions_v2")
      .upsert(snapshots, { onConflict: "custom_exam_id,question_bank_id" })
      .select("*");

    if (insErr) throw insErr;

    // Update total_questions on custom_exam
    const { count } = await supabase
      .from("custom_exam_questions_v2")
      .select("*", { count: "exact", head: true })
      .eq("custom_exam_id", customExamId);

    await supabase
      .from("custom_exams")
      .update({ question_count: count || 0 })
      .eq("id", customExamId);

    return success(res, { imported: inserted?.length || 0, total: count || 0 }, `${inserted?.length || 0}টি প্রশ্ন import হয়েছে`);
  } catch (e) { next(e); }
}

// ==================== LIST IMPORTED QUESTIONS FOR CUSTOM EXAM ====================

async function listCustomExamQuestions(req, res, next) {
  try {
    const { id: customExamId } = req.params;
    const { data, error: dbErr } = await supabase
      .from("custom_exam_questions_v2")
      .select("*")
      .eq("custom_exam_id", customExamId)
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Imported questions fetched");
  } catch (e) { next(e); }
}

// ==================== REMOVE QUESTION FROM CUSTOM EXAM ====================

async function removeCustomExamQuestion(req, res, next) {
  try {
    const { id: customExamId, questionId } = req.params;
    const { error: dbErr } = await supabase
      .from("custom_exam_questions_v2")
      .delete()
      .eq("custom_exam_id", customExamId)
      .eq("id", questionId);
    if (dbErr) throw dbErr;

    const { count } = await supabase
      .from("custom_exam_questions_v2")
      .select("*", { count: "exact", head: true })
      .eq("custom_exam_id", customExamId);

    await supabase
      .from("custom_exams")
      .update({ question_count: count || 0 })
      .eq("id", customExamId);

    return success(res, { total: count || 0 }, "প্রশ্ন সরানো হয়েছে");
  } catch (e) { next(e); }
}

// ==================== STATS ====================

async function questionBankStats(req, res, next) {
  try {
    const [totalRes, mcqRes, cqRes, approvedRes, publicRes, pendingRes] = await Promise.all([
      supabase.from("question_bank").select("*", { count: "exact", head: true }),
      supabase.from("question_bank").select("*", { count: "exact", head: true }).eq("question_type", "mcq"),
      supabase.from("question_bank").select("*", { count: "exact", head: true }).eq("question_type", "cq"),
      supabase.from("question_bank").select("*", { count: "exact", head: true }).eq("status", "approved"),
      supabase.from("question_bank").select("*", { count: "exact", head: true }).eq("is_public", true),
      supabase.from("question_bank").select("*", { count: "exact", head: true }).eq("status", "pending"),
    ]);

    return success(res, {
      total: totalRes.count || 0,
      mcq: mcqRes.count || 0,
      cq: cqRes.count || 0,
      approved: approvedRes.count || 0,
      public: publicRes.count || 0,
      pending: pendingRes.count || 0,
    }, "Stats fetched");
  } catch (e) { next(e); }
}

module.exports = {
  createQuestionBank,
  listQuestionBank,
  updateQuestionBank,
  deleteQuestionBank,
  approveQuestionBank,
  listPublicQuestionBank,
  importQuestionsToCustomExam,
  listCustomExamQuestions,
  removeCustomExamQuestion,
  questionBankStats,
};
