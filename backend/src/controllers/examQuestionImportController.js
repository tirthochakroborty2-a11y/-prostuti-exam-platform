const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

// Import questions from question_bank to exam (snapshot)
async function importQuestionsToExam(req, res, next) {
  try {
    const { id: examId } = req.params;
    const { question_ids } = req.body;
    if (!Array.isArray(question_ids) || !question_ids.length)
      return error(res, "question_ids প্রয়োজন", [], 400);

    // Fetch questions from bank
    const { data: questions, error: qErr } = await supabase
      .from("question_bank")
      .select("*")
      .in("id", question_ids);

    if (qErr) throw qErr;
    if (!questions?.length) return error(res, "প্রশ্ন পাওয়া যায়নি", [], 404);

    // Insert snapshots (exam_questions table already exists — use it with snapshot)
    const snaps = questions.map((q, idx) => ({
      exam_id: examId,
      question_id: q.id, // reference only
      order_index: idx,
      // Save snapshot in a JSON column — assume table has question_snapshot
      // If not, store as JSON in exam record later
    }));

    // Insert into exam_questions
    const { error: insErr } = await supabase
      .from("exam_questions")
      .upsert(snaps, { onConflict: "exam_id,question_id" });
    if (insErr) throw insErr;

    // Update total_questions
    const { count } = await supabase
      .from("exam_questions")
      .select("*", { count: "exact", head: true })
      .eq("exam_id", examId);

    await supabase
      .from("exams")
      .update({ total_questions: count || 0 })
      .eq("id", examId);

    return success(res, { imported: snaps.length, total: count }, `${snaps.length}টি প্রশ্ন import হয়েছে`);
  } catch (e) { next(e); }
}

async function listExamQuestions(req, res, next) {
  try {
    const { id: examId } = req.params;
    const { data, error: dbErr } = await supabase
      .from("exam_questions")
      .select(`id, order_index, question_id, questions(*)`)
      .eq("exam_id", examId)
      .order("order_index", { ascending: true });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Exam questions fetched");
  } catch (e) { next(e); }
}

async function removeExamQuestion(req, res, next) {
  try {
    const { id: examId, questionId } = req.params;
    const { error: dbErr } = await supabase
      .from("exam_questions")
      .delete()
      .eq("exam_id", examId)
      .eq("id", questionId);
    if (dbErr) throw dbErr;
    return success(res, {}, "প্রশ্ন সরানো হয়েছে");
  } catch (e) { next(e); }
}

module.exports = { importQuestionsToExam, listExamQuestions, removeExamQuestion };
