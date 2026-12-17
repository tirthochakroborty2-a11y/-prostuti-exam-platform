const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

async function createDynamicExam(req, res, next) {
  try {
    const {
      title, description, class_id, group_id, subject_id, part_id, chapter_id,
      content_category, duration, max_attempts, exam_type, start_at, end_at,
      result_policy, status, question_count, filters, is_random_pool,
    } = req.body;

    if (!title || !class_id || !subject_id || !content_category || !duration)
      return error(res, "title, class_id, subject_id, content_category, duration প্রয়োজন", [], 400);

    let qQuery = supabase
      .from("questions")
      .select("id, marks, negative_marks")
      .eq("class_id", class_id)
      .eq("subject_id", subject_id)
      .eq("is_active", true);

    if (group_id) qQuery = qQuery.or(`group_id.eq.${group_id},group_id.is.null`);
    if (part_id) qQuery = qQuery.or(`part_id.eq.${part_id},part_id.is.null`);
    if (chapter_id) qQuery = qQuery.eq("chapter_id", chapter_id);
    if (filters?.source_type) qQuery = qQuery.eq("source_type", filters.source_type);
    if (filters?.difficulty) qQuery = qQuery.eq("difficulty", filters.difficulty);
    if (filters?.board_id) qQuery = qQuery.eq("board_id", filters.board_id);
    if (filters?.year_id) qQuery = qQuery.eq("year_id", filters.year_id);

    const { data: pool, error: qErr } = await qQuery;
    if (qErr) throw qErr;
    if (!pool || pool.length === 0)
      return error(res, "কোনো প্রশ্ন পাওয়া যায়নি এই ফিল্টারে", [], 400);

    let selectedQuestions = pool;
    const desired = question_count || pool.length;
    if (is_random_pool && desired < pool.length) {
      selectedQuestions = [...pool].sort(() => Math.random() - 0.5).slice(0, desired);
    } else if (desired < pool.length) {
      selectedQuestions = pool.slice(0, desired);
    }

    const total_questions = selectedQuestions.length;
    const total_marks = selectedQuestions.reduce((s, q) => s + Number(q.marks || 0), 0);
    const avgNegative = selectedQuestions[0]?.negative_marks || 0;

    const { data: exam, error: exErr } = await supabase
      .from("exams")
      .insert({
        title, description: description || null,
        class_id, group_id: group_id || null,
        subject_id, part_id: part_id || null,
        chapter_id: chapter_id || null,
        content_category,
        duration: Number(duration),
        total_questions, total_marks,
        negative_marking: Number(avgNegative),
        max_attempts: Number(max_attempts) || 1,
        exam_type: exam_type || "normal",
        start_at: start_at || null, end_at: end_at || null,
        result_policy: result_policy || "immediate",
        status: status || "draft",
        is_random_pool: !!is_random_pool,
        created_by: req.user.id,
      })
      .select("*")
      .single();
    if (exErr) throw exErr;

    const eqRows = selectedQuestions.map((q, i) => ({
      exam_id: exam.id, question_id: q.id, order_index: i,
    }));
    const { error: eqErr } = await supabase.from("exam_questions").insert(eqRows);
    if (eqErr) throw eqErr;

    return success(res, exam, "পরীক্ষা তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function listAdminExams(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);
    const offset = (page - 1) * limit;
    const { search, status, class_id, subject_id, exam_type } = req.query;

    let q = supabase
      .from("exams")
      .select("*, classes(name), subjects(name), groups(name), chapters(name), subject_parts(name)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) q = q.ilike("title", `%${search}%`);
    if (status) q = q.eq("status", status);
    if (class_id) q = q.eq("class_id", class_id);
    if (subject_id) q = q.eq("subject_id", subject_id);
    if (exam_type) q = q.eq("exam_type", exam_type);

    const { data, error: dbErr, count } = await q;
    if (dbErr) throw dbErr;

    return success(res, {
      exams: data || [],
      pagination: { page, limit, total: count || 0, total_pages: Math.ceil((count || 0) / limit) },
    }, "Exams fetched");
  } catch (e) { next(e); }
}

async function updateExam(req, res, next) {
  try {
    const { id } = req.params;
    const allowed = ["title","description","duration","max_attempts","exam_type","start_at","end_at","result_policy","status"];
    const patch = {};
    allowed.forEach((f) => { if (req.body[f] !== undefined) patch[f] = req.body[f]; });
    const { data, error: dbErr } = await supabase
      .from("exams").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "পরীক্ষা আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteExam(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("exams").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "পরীক্ষা ডিলিট সফল");
  } catch (e) { next(e); }
}

async function publishResult(req, res, next) {
  try {
    const { id } = req.params;
    const now = new Date().toISOString();

    const { data: exam } = await supabase
      .from("exams")
      .select("title")
      .eq("id", id)
      .single();

    const { error: e1 } = await supabase
      .from("exams")
      .update({ result_published_at: now })
      .eq("id", id);
    if (e1) throw e1;

    const { data: attempts } = await supabase
      .from("attempts")
      .select("user_id")
      .eq("exam_id", id)
      .eq("status", "submitted");

    const { error: e2 } = await supabase
      .from("attempts")
      .update({ is_result_published: true })
      .eq("exam_id", id);
    if (e2) throw e2;

    try {
      const { createNotification } = require("../utils/notification");
      const uniqueUsers = [...new Set((attempts || []).map((a) => a.user_id))];
      const examTitle = exam?.title || "পরীক্ষা";
      for (const uid of uniqueUsers) {
        await createNotification(
          uid,
          "ফলাফল প্রকাশিত হয়েছে",
          examTitle + " এর ফলাফল প্রকাশিত হয়েছে। এখন সঠিক উত্তর ও ব্যাখ্যা দেখতে পারবেন।",
          "result"
        );
      }
    } catch (notifErr) {
      console.error("Notification error:", notifErr.message);
    }

    return success(res, { published_at: now }, "রেজাল্ট প্রকাশ সফল");
  } catch (e) {
    next(e);
  }
}

async function listPublicExams(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(30, parseInt(req.query.limit) || 12);
    const offset = (page - 1) * limit;
    const { class_id, group_id, subject_id, part_id, chapter_id, content_category, exam_type, search } = req.query;

    let q = supabase
      .from("exams")
      .select("*, classes(name), subjects(name), groups(name), chapters(name), subject_parts(name)", { count: "exact" })
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (class_id) q = q.eq("class_id", class_id);
    if (group_id) q = q.or(`group_id.eq.${group_id},group_id.is.null`);
    if (subject_id) q = q.eq("subject_id", subject_id);
    if (part_id) q = q.or(`part_id.eq.${part_id},part_id.is.null`);
    if (chapter_id) q = q.eq("chapter_id", chapter_id);
    if (content_category) q = q.eq("content_category", content_category);
    if (exam_type) q = q.eq("exam_type", exam_type);
    if (search) q = q.ilike("title", `%${search}%`);

    const { data, error: dbErr, count } = await q;
    if (dbErr) throw dbErr;

    return success(res, {
      exams: data || [],
      pagination: { page, limit, total: count || 0, total_pages: Math.ceil((count || 0) / limit) },
    }, "Exams fetched");
  } catch (e) { next(e); }
}

async function getPublicExam(req, res, next) {
  try {
    const { id } = req.params;
    const { data: exam, error: dbErr } = await supabase
      .from("exams")
      .select("*, classes(name), subjects(name), groups(name), chapters(name), subject_parts(name)")
      .eq("id", id).eq("status", "published").single();
    if (dbErr || !exam) return error(res, "পরীক্ষা পাওয়া যায়নি", [], 404);

    const { data: attempts } = await supabase
      .from("attempts")
      .select("id, attempt_number, score, status, submitted_at, started_at, is_result_published")
      .eq("user_id", req.user.id).eq("exam_id", id)
      .order("created_at", { ascending: false });

    const activeAttempt = (attempts || []).find((a) => a.status === "in_progress");
    const { count } = await supabase
      .from("attempts").select("*", { count: "exact", head: true })
      .eq("exam_id", id).eq("status", "submitted");

    return success(res, {
      ...exam,
      participant_count: count || 0,
      user_attempts: attempts || [],
      active_attempt: activeAttempt || null,
      attempts_used: (attempts || []).length,
      attempts_remaining: Math.max(0, (exam.max_attempts || 1) - (attempts || []).length),
      can_attempt: !activeAttempt && (attempts || []).length < (exam.max_attempts || 1) &&
        (exam.exam_type !== "live" ||
          (!exam.start_at || new Date() >= new Date(exam.start_at)) &&
          (!exam.end_at || new Date() <= new Date(exam.end_at))),
    }, "Exam fetched");
  } catch (e) { next(e); }
}

async function startExam(req, res, next) {
  try {
    const { id } = req.params;
    const { data: exam, error: eErr } = await supabase
      .from("exams").select("*").eq("id", id).eq("status", "published").single();
    if (eErr || !exam) return error(res, "পরীক্ষা পাওয়া যায়নি", [], 404);

    if (exam.exam_type === "live") {
      const now = new Date();
      if (exam.start_at && now < new Date(exam.start_at)) return error(res, "লাইভ পরীক্ষা এখনো শুরু হয়নি", [], 400);
      if (exam.end_at && now > new Date(exam.end_at)) return error(res, "লাইভ পরীক্ষার সময় শেষ", [], 400);
    }

    const { data: active } = await supabase
      .from("attempts").select("*")
      .eq("user_id", req.user.id).eq("exam_id", id).eq("status", "in_progress").maybeSingle();

    if (active) {
      if (new Date() > new Date(active.deadline_at)) {
        await finalizeAttempt(active.id);
        return error(res, "সময় শেষ — আগের attempt জমা হয়েছে", [], 400);
      }
      return success(res, active, "চলমান attempt");
    }

    const { count } = await supabase
      .from("attempts").select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id).eq("exam_id", id);

    if ((count || 0) >= (exam.max_attempts || 1))
      return error(res, "সর্বোচ্চ attempt সীমা শেষ", [], 403);

    const startedAt = new Date();
    const deadline = new Date(startedAt.getTime() + exam.duration * 60 * 1000);

    const { data: attempt, error: aErr } = await supabase
      .from("attempts")
      .insert({
        user_id: req.user.id, exam_id: id,
        attempt_number: (count || 0) + 1,
        started_at: startedAt.toISOString(),
        deadline_at: deadline.toISOString(),
        status: "in_progress",
      }).select("*").single();
    if (aErr) throw aErr;

    return success(res, attempt, "পরীক্ষা শুরু হয়েছে", 201);
  } catch (e) { next(e); }
}

async function getAttempt(req, res, next) {
  try {
    const { id } = req.params;
    const { data: attempt, error: aErr } = await supabase
      .from("attempts").select("*").eq("id", id).single();
    if (aErr || !attempt) return error(res, "Attempt পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);

    if (attempt.status === "in_progress" && new Date() > new Date(attempt.deadline_at)) {
      await finalizeAttempt(attempt.id);
      return error(res, "সময় শেষ — auto submit হয়েছে", [], 400);
    }

    const { data: eq } = await supabase
      .from("exam_questions")
      .select(`order_index, questions(id, question_text, image_url, options_json, marks, negative_marks, difficulty)`)
      .eq("exam_id", attempt.exam_id).order("order_index", { ascending: true });

    const { data: answers } = await supabase
      .from("attempt_answers").select("question_id, selected_answer, is_marked").eq("attempt_id", id);

    const answerMap = {};
    (answers || []).forEach((a) => { answerMap[a.question_id] = a; });

    const questions = (eq || []).map((row, idx) => ({
      id: row.questions.id, number: idx + 1,
      question_text: row.questions.question_text,
      image_url: row.questions.image_url,
      options: row.questions.options_json,
      marks: row.questions.marks, negative_marks: row.questions.negative_marks,
      difficulty: row.questions.difficulty,
      selected_answer: answerMap[row.questions.id]?.selected_answer ?? null,
      is_marked: answerMap[row.questions.id]?.is_marked ?? false,
    }));

    const { data: examInfo } = await supabase
      .from("exams").select("title, duration, total_questions, total_marks").eq("id", attempt.exam_id).single();

    return success(res, {
      attempt: { ...attempt, exams: examInfo },
      questions,
      server_time: new Date().toISOString(),
    }, "Attempt fetched");
  } catch (e) { next(e); }
}

async function saveAnswer(req, res, next) {
  try {
    const { id } = req.params;
    const { question_id, selected_answer, is_marked } = req.body;
    if (!question_id) return error(res, "question_id প্রয়োজন", [], 400);

    const { data: attempt } = await supabase.from("attempts").select("*").eq("id", id).single();
    if (!attempt) return error(res, "Attempt পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);
    if (attempt.status !== "in_progress") return error(res, "Attempt শেষ", [], 400);
    if (new Date() > new Date(attempt.deadline_at)) {
      await finalizeAttempt(attempt.id);
      return error(res, "সময় শেষ", [], 400);
    }

    const { data, error: dbErr } = await supabase
      .from("attempt_answers")
      .upsert({
        attempt_id: id, question_id,
        selected_answer: selected_answer ?? null,
        is_marked: is_marked ?? false,
        answered_at: new Date().toISOString(),
      }, { onConflict: "attempt_id,question_id" }).select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Answer saved");
  } catch (e) { next(e); }
}

async function markForReview(req, res, next) {
  try {
    const { id } = req.params;
    const { question_id, is_marked } = req.body;
    if (!question_id) return error(res, "question_id প্রয়োজন", [], 400);

    const { data: attempt } = await supabase.from("attempts").select("*").eq("id", id).single();
    if (!attempt || attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);
    if (attempt.status !== "in_progress") return error(res, "Attempt শেষ", [], 400);

    const { data, error: dbErr } = await supabase
      .from("attempt_answers")
      .upsert({ attempt_id: id, question_id, is_marked: !!is_marked }, { onConflict: "attempt_id,question_id" })
      .select("*").single();
    if (dbErr) throw dbErr;
    return success(res, data, "Marked");
  } catch (e) { next(e); }
}

async function finalizeAttempt(attemptId) {
  const { data: attempt } = await supabase.from("attempts").select("*").eq("id", attemptId).single();
  if (!attempt || attempt.status !== "in_progress") return;

  const { data: eq } = await supabase
    .from("exam_questions")
    .select("questions(id, correct_answer, marks, negative_marks)")
    .eq("exam_id", attempt.exam_id);

  const { data: answers } = await supabase.from("attempt_answers").select("*").eq("attempt_id", attemptId);
  const answerMap = {};
  (answers || []).forEach((a) => { answerMap[a.question_id] = a; });

  let score = 0, correct = 0, wrong = 0, unanswered = 0;
  const updates = [];
  (eq || []).forEach((row) => {
    const q = row.questions;
    const ans = answerMap[q.id];
    if (!ans || ans.selected_answer === null || ans.selected_answer === undefined) {
      unanswered++;
      updates.push({ attempt_id: attemptId, question_id: q.id, selected_answer: null, is_correct: null, is_marked: ans?.is_marked ?? false });
    } else if (ans.selected_answer === q.correct_answer) {
      correct++; score += Number(q.marks || 0);
      updates.push({ attempt_id: attemptId, question_id: q.id, selected_answer: ans.selected_answer, is_correct: true, is_marked: ans.is_marked ?? false });
    } else {
      wrong++; score -= Number(q.negative_marks || 0);
      updates.push({ attempt_id: attemptId, question_id: q.id, selected_answer: ans.selected_answer, is_correct: false, is_marked: ans.is_marked ?? false });
    }
  });

  if (updates.length) await supabase.from("attempt_answers").upsert(updates, { onConflict: "attempt_id,question_id" });

  const now = new Date();
  const timeTaken = Math.max(0, Math.floor((now - new Date(attempt.started_at)) / 1000));

  await supabase.from("attempts").update({
    submitted_at: now.toISOString(),
    score: Number(score.toFixed(2)),
    correct_count: correct, wrong_count: wrong,
    unanswered_count: unanswered, time_taken: timeTaken, status: "submitted",
  }).eq("id", attemptId);
}

async function submitAttempt(req, res, next) {
  try {
    const { id } = req.params;
    const { data: attempt } = await supabase.from("attempts").select("*").eq("id", id).single();
    if (!attempt) return error(res, "Attempt পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);
    if (attempt.status === "submitted") return success(res, { already_submitted: true, attempt_id: id }, "ইতিমধ্যে জমা হয়েছে");
    await finalizeAttempt(id);
    const { data: updated } = await supabase.from("attempts").select("*").eq("id", id).single();
    return success(res, updated, "পরীক্ষা জমা সফল");
  } catch (e) { next(e); }
}

async function getResult(req, res, next) {
  try {
    const { id } = req.params;
    const { data: attempt } = await supabase.from("attempts").select("*, exams(*)").eq("id", id).single();
    if (!attempt) return error(res, "Result পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id && req.user.role === "user") return error(res, "Unauthorized", [], 403);
    const exam = attempt.exams;
    if (attempt.status !== "submitted") return error(res, "পরীক্ষা এখনো জমা হয়নি", [], 400);

    let canSeeResult = true;
    if (exam.result_policy === "after_end") {
      if (!exam.end_at || new Date() < new Date(exam.end_at)) canSeeResult = false;
    } else if (exam.result_policy === "manual") {
      canSeeResult = attempt.is_result_published || req.user.role !== "user";
    }

    const { data: eq } = await supabase
      .from("exam_questions")
      .select(`order_index, questions(id, question_text, image_url, options_json, correct_answer, explanation, marks, negative_marks)`)
      .eq("exam_id", attempt.exam_id).order("order_index", { ascending: true });

    const { data: answers } = await supabase.from("attempt_answers").select("*").eq("attempt_id", id);
    const answerMap = {};
    (answers || []).forEach((a) => { answerMap[a.question_id] = a; });

    const questions = (eq || []).map((row, idx) => {
      const q = row.questions; const ans = answerMap[q.id];
      return {
        number: idx + 1, id: q.id,
        question_text: q.question_text, image_url: q.image_url,
        options: q.options_json, marks: q.marks, negative_marks: q.negative_marks,
        selected_answer: ans?.selected_answer ?? null,
        is_correct: ans?.is_correct ?? null,
        is_marked: ans?.is_marked ?? false,
        correct_answer: canSeeResult ? q.correct_answer : null,
        explanation: canSeeResult ? q.explanation : null,
      };
    });

    const percentage = exam.total_marks > 0 ? Number(((attempt.score / exam.total_marks) * 100).toFixed(2)) : 0;

    const { data: allAttempts } = await supabase
      .from("attempts").select("id, score, time_taken")
      .eq("exam_id", attempt.exam_id).eq("status", "submitted")
      .order("score", { ascending: false }).order("time_taken", { ascending: true });
    const rank = (allAttempts || []).findIndex((a) => a.id === attempt.id) + 1 || null;

    return success(res, {
      attempt: {
        id: attempt.id, attempt_number: attempt.attempt_number,
        score: attempt.score, correct_count: attempt.correct_count,
        wrong_count: attempt.wrong_count, unanswered_count: attempt.unanswered_count,
        time_taken: attempt.time_taken, submitted_at: attempt.submitted_at,
      },
      exam: {
        id: exam.id, title: exam.title, duration: exam.duration,
        total_questions: exam.total_questions, total_marks: exam.total_marks,
        negative_marking: exam.negative_marking, result_policy: exam.result_policy,
      },
      percentage, rank,
      total_participants: (allAttempts || []).length,
      can_see_result: canSeeResult, questions,
    }, "Result fetched");
  } catch (e) { next(e); }
}

module.exports = {
  createDynamicExam, listAdminExams, updateExam, deleteExam, publishResult,
  listPublicExams, getPublicExam, startExam, getAttempt,
  saveAnswer, markForReview, submitAttempt, getResult, finalizeAttempt,
};
