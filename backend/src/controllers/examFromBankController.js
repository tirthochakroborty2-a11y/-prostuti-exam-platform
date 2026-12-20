const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

async function createExamFromQuestionBank(req, res, next) {
  try {
    const {
      title, description, class_id, group_id, subject_id, chapter_id,
      content_category, duration, max_attempts, exam_type,
      result_policy, status, question_ids,
    } = req.body;

    if (!title || !class_id || !subject_id || !duration || !question_ids?.length)
      return error(res, "title, class_id, subject_id, duration, question_ids প্রয়োজন", [], 400);

    // Fetch questions
    const { data: questions, error: qErr } = await supabase
      .from("question_bank")
      .select("*")
      .in("id", question_ids);

    if (qErr) throw qErr;
    if (!questions?.length) return error(res, "প্রশ্ন পাওয়া যায়নি", [], 400);

    const total_marks = questions.reduce((s, q) => s + Number(q.marks || 1), 0);
    const total_questions = questions.length;

    // Create exam
    const { data: exam, error: exErr } = await supabase
      .from("exams")
      .insert({
        title, description: description || null,
        class_id, group_id: group_id || null,
        subject_id, chapter_id: chapter_id || null,
        content_category: content_category || "normal_practice",
        duration: Number(duration),
        total_questions, total_marks,
        negative_marking: 0,
        max_attempts: Number(max_attempts) || 1,
        exam_type: exam_type || "normal",
        result_policy: result_policy || "immediate",
        status: status || "draft",
        is_random_pool: false,
        created_by: req.user.id,
      })
      .select("*")
      .single();

    if (exErr) throw exErr;

    // Link questions (exam_questions)
    const eqRows = questions.map((q, i) => ({
      exam_id: exam.id,
      question_id: q.id,
      order_index: i,
    }));

    const { error: eqErr } = await supabase
      .from("exam_questions")
      .insert(eqRows);
    if (eqErr) throw eqErr;

    return success(res, exam, "Exam তৈরি সফল", 201);
  } catch (e) { next(e); }
}

module.exports = { createExamFromQuestionBank };
