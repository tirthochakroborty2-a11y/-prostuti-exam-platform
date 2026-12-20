const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const { createNotification } = require("../utils/notification");
const { emitToUser } = require("../config/socket");

// ==================== START CUSTOM EXAM ====================

async function startCustomExam(req, res, next) {
  try {
    const { code } = req.params;
    const user = req.user;

    const { data: exam, error: exErr } = await supabase
      .from("custom_exams")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (exErr || !exam) return error(res, "Exam পাওয়া যায়নি", [], 404);
    if (exam.status !== "active") return error(res, "Exam সক্রিয় নয়", [], 400);

    // Must be participant
    const { data: participant } = await supabase
      .from("custom_exam_participants")
      .select("*")
      .eq("custom_exam_id", exam.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!participant) return error(res, "আগে join করুন", [], 403);

    // Already has attempt?
    const { data: existingAttempt } = await supabase
      .from("custom_exam_attempts")
      .select("*")
      .eq("custom_exam_id", exam.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingAttempt) {
      if (existingAttempt.status === "submitted") {
        return error(res, "আপনি ইতিমধ্যে পরীক্ষা দিয়েছেন", [], 400);
      }
      // Check deadline expiry
      if (new Date() > new Date(existingAttempt.deadline_at)) {
        await finalizeCustomAttempt(existingAttempt.id);
        return error(res, "সময় শেষ — জমা হয়ে গেছে", [], 400);
      }
      return success(res, existingAttempt, "চলমান attempt");
    }

    // Time mode validation
    const now = new Date();
    let deadline;

    if (exam.time_mode === "start_now") {
      deadline = new Date(now.getTime() + exam.duration * 60 * 1000);
    } else if (exam.time_mode === "scheduled") {
      const startTime = new Date(exam.start_at);
      const endTime = new Date(startTime.getTime() + exam.duration * 60 * 1000);
      if (now < startTime) {
        return error(res, `পরীক্ষা শুরু হবে ${exam.start_at}`, [], 400);
      }
      if (now > endTime) return error(res, "পরীক্ষার সময় শেষ", [], 400);
      deadline = endTime;
    } else if (exam.time_mode === "open_window") {
      const wStart = new Date(exam.window_start_at);
      const wEnd = new Date(exam.window_end_at);
      if (now < wStart) return error(res, "Window এখনো শুরু হয়নি", [], 400);
      if (now > wEnd) return error(res, "Window শেষ", [], 400);
      // Individual deadline
      deadline = new Date(now.getTime() + exam.duration * 60 * 1000);
      // Cap at window end
      if (deadline > wEnd) deadline = wEnd;
    } else if (exam.time_mode === "live") {
      const startTime = new Date(exam.start_at);
      const endTime = new Date(exam.end_at);
      if (now < startTime) return error(res, "লাইভ পরীক্ষা শুরু হয়নি", [], 400);
      if (now > endTime) return error(res, "লাইভ পরীক্ষা শেষ", [], 400);
      // Deadline = end_at (fixed)
      deadline = endTime;
    }

    // Create attempt
    const { data: attempt, error: aErr } = await supabase
      .from("custom_exam_attempts")
      .insert({
        custom_exam_id: exam.id,
        user_id: user.id,
        started_at: now.toISOString(),
        deadline_at: deadline.toISOString(),
        status: "in_progress",
      })
      .select("*")
      .single();

    if (aErr) throw aErr;

    // Update participant status
    await supabase
      .from("custom_exam_participants")
      .update({ status: "started" })
      .eq("id", participant.id);

    return success(res, attempt, "পরীক্ষা শুরু হয়েছে", 201);
  } catch (e) {
    next(e);
  }
}

// ==================== GET CUSTOM ATTEMPT ====================

async function getCustomAttempt(req, res, next) {
  try {
    const { id } = req.params;

    const { data: attempt, error: aErr } = await supabase
      .from("custom_exam_attempts")
      .select("*")
      .eq("id", id)
      .single();

    if (aErr || !attempt) return error(res, "Attempt পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);

    // Check deadline
    if (attempt.status === "in_progress" && new Date() > new Date(attempt.deadline_at)) {
      await finalizeCustomAttempt(attempt.id);
      return error(res, "সময় শেষ — auto submit হয়েছে", [], 400);
    }

    // Get custom exam info
    const { data: exam } = await supabase
      .from("custom_exams")
      .select("id, title, code, duration, question_count, negative_marking, creator_id")
      .eq("id", attempt.custom_exam_id)
      .single();

    // Get questions (WITHOUT correct_answer!)
    const { data: cq } = await supabase
      .from("custom_exam_questions_v2")
      .select("id, question_bank_id, question_snapshot, marks, negative_marks, order_index")
      .eq("custom_exam_id", attempt.custom_exam_id)
      .order("order_index", { ascending: true });

    // Get saved answers
    const { data: answers } = await supabase
      .from("custom_attempt_answers")
      .select("question_id, selected_answer, is_marked")
      .eq("attempt_id", id);

    const answerMap = {};
    (answers || []).forEach((a) => { answerMap[a.question_id] = a; });

    const questions = (cq || []).map((row, idx) => {
      const snap = row.question_snapshot || {};
      const qid = row.question_bank_id || row.id;
      return {
        id: qid,
        number: idx + 1,
        question_text: snap.question_text || "",
        image_url: snap.question_image || null,
        options: snap.options_json || [],
        marks: Number(row.marks || snap.marks || 1),
        negative_marks: Number(row.negative_marks || snap.negative_marks || 0),
        difficulty: snap.difficulty || "medium",
        selected_answer: answerMap[qid]?.selected_answer ?? null,
        is_marked: answerMap[qid]?.is_marked ?? false,
      };
    });

    return success(
      res,
      {
        attempt: { ...attempt, exams: exam },
        questions,
        server_time: new Date().toISOString(),
      },
      "Attempt fetched"
    );
  } catch (e) {
    next(e);
  }
}

// ==================== SAVE ANSWER ====================

async function saveCustomAnswer(req, res, next) {
  try {
    const { id } = req.params;
    const { question_id, selected_answer, is_marked } = req.body;
    if (!question_id) return error(res, "question_id প্রয়োজন", [], 400);

    const { data: attempt } = await supabase
      .from("custom_exam_attempts")
      .select("*")
      .eq("id", id)
      .single();

    if (!attempt) return error(res, "Attempt পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);
    if (attempt.status !== "in_progress") return error(res, "Attempt শেষ", [], 400);

    if (new Date() > new Date(attempt.deadline_at)) {
      await finalizeCustomAttempt(attempt.id);
      return error(res, "সময় শেষ", [], 400);
    }

    const { data, error: dbErr } = await supabase
      .from("custom_attempt_answers")
      .upsert(
        {
          attempt_id: id,
          question_id,
          selected_answer: selected_answer ?? null,
          is_marked: is_marked ?? false,
          answered_at: new Date().toISOString(),
        },
        { onConflict: "attempt_id,question_id" }
      )
      .select("*")
      .single();

    if (dbErr) throw dbErr;
    return success(res, data, "Answer saved");
  } catch (e) {
    next(e);
  }
}

// ==================== MARK FOR REVIEW ====================

async function markCustomForReview(req, res, next) {
  try {
    const { id } = req.params;
    const { question_id, is_marked } = req.body;
    if (!question_id) return error(res, "question_id প্রয়োজন", [], 400);

    const { data: attempt } = await supabase
      .from("custom_exam_attempts")
      .select("*")
      .eq("id", id)
      .single();

    if (!attempt || attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);
    if (attempt.status !== "in_progress") return error(res, "Attempt শেষ", [], 400);

    const { data, error: dbErr } = await supabase
      .from("custom_attempt_answers")
      .upsert(
        { attempt_id: id, question_id, is_marked: !!is_marked },
        { onConflict: "attempt_id,question_id" }
      )
      .select("*")
      .single();

    if (dbErr) throw dbErr;
    return success(res, data, "Marked");
  } catch (e) {
    next(e);
  }
}

// ==================== FINALIZE ATTEMPT ====================

async function finalizeCustomAttempt(attemptId) {
  const { data: attempt } = await supabase
    .from("custom_exam_attempts")
    .select("*")
    .eq("id", attemptId)
    .single();

  if (!attempt || attempt.status !== "in_progress") return;

  // Get questions from v2 snapshot
  const { data: cq } = await supabase
    .from("custom_exam_questions_v2")
    .select("question_bank_id, question_snapshot, marks, negative_marks")
    .eq("custom_exam_id", attempt.custom_exam_id);

  // Get actual correct answers from question_bank (server-side only)
  const qIds = (cq || []).map((r) => r.question_bank_id).filter(Boolean);
  let correctAnswerMap = {};
  if (qIds.length > 0) {
    const { data: bankQs } = await supabase
      .from("question_bank")
      .select("id, correct_answer")
      .in("id", qIds);
    (bankQs || []).forEach((q) => { correctAnswerMap[q.id] = q.correct_answer; });
  }

  const { data: answers } = await supabase
    .from("custom_attempt_answers")
    .select("*")
    .eq("attempt_id", attemptId);

  const answerMap = {};
  (answers || []).forEach((a) => { answerMap[a.question_id] = a; });

  let score = 0, correct = 0, wrong = 0, unanswered = 0;
  const updates = [];

  (cq || []).forEach((row) => {
    const qid = row.question_bank_id;
    const correctAnswer = correctAnswerMap[qid];
    const ans = answerMap[qid];
    const qMarks = Number(row.marks || row.question_snapshot?.marks || 1);
    const qNeg = Number(row.negative_marks || row.question_snapshot?.negative_marks || 0);

    if (!ans || ans.selected_answer === null || ans.selected_answer === undefined) {
      unanswered++;
      updates.push({
        attempt_id: attemptId, question_id: qid,
        selected_answer: null, is_correct: null,
        is_marked: ans?.is_marked ?? false,
      });
    } else if (ans.selected_answer === correctAnswer) {
      correct++;
      score += qMarks;
      updates.push({
        attempt_id: attemptId, question_id: qid,
        selected_answer: ans.selected_answer, is_correct: true,
        is_marked: ans.is_marked ?? false,
      });
    } else {
      wrong++;
      score -= qNeg;
      updates.push({
        attempt_id: attemptId, question_id: qid,
        selected_answer: ans.selected_answer, is_correct: false,
        is_marked: ans.is_marked ?? false,
      });
    }
  });

  if (updates.length) {
    await supabase
      .from("custom_attempt_answers")
      .upsert(updates, { onConflict: "attempt_id,question_id" });
  }

  const now = new Date();
  const timeTaken = Math.max(0, Math.floor((now - new Date(attempt.started_at)) / 1000));

  await supabase
    .from("custom_exam_attempts")
    .update({
      submitted_at: now.toISOString(),
      score: Number(score.toFixed(2)),
      correct_count: correct,
      wrong_count: wrong,
      unanswered_count: unanswered,
      time_taken: timeTaken,
      status: "submitted",
    })
    .eq("id", attemptId);

  // Update participant
  await supabase
    .from("custom_exam_participants")
    .update({ status: "submitted" })
    .eq("custom_exam_id", attempt.custom_exam_id)
    .eq("user_id", attempt.user_id);

  // Check if "after_all_submit" — if all participants submitted, notify
  const { data: exam } = await supabase
    .from("custom_exams")
    .select("result_visibility, title, creator_id")
    .eq("id", attempt.custom_exam_id)
    .single();

  if (exam?.result_visibility === "after_all_submit") {
    const { data: participants } = await supabase
      .from("custom_exam_participants")
      .select("user_id, status")
      .eq("custom_exam_id", attempt.custom_exam_id);

    const allSubmitted = (participants || []).every((p) => p.status === "submitted");

    if (allSubmitted) {
      // Notify all participants
      for (const p of participants) {
        await createNotification(
          p.user_id,
          "সবাই পরীক্ষা শেষ করেছে!",
          `"${exam.title}" এর ফলাফল এখন দেখতে পারবেন`,
          "result"
        );
      }
    }
  }
}

// ==================== SUBMIT ====================

async function submitCustomAttempt(req, res, next) {
  try {
    const { id } = req.params;

    const { data: attempt } = await supabase
      .from("custom_exam_attempts")
      .select("*")
      .eq("id", id)
      .single();

    if (!attempt) return error(res, "Attempt পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id) return error(res, "Unauthorized", [], 403);

    if (attempt.status === "submitted") {
      return success(res, { already_submitted: true, attempt_id: id }, "ইতিমধ্যে জমা হয়েছে");
    }

    await finalizeCustomAttempt(id);

    const { data: updated } = await supabase
      .from("custom_exam_attempts")
      .select("*")
      .eq("id", id)
      .single();

    // Notify creator (optional)
    const { data: exam } = await supabase
      .from("custom_exams")
      .select("creator_id, title")
      .eq("id", attempt.custom_exam_id)
      .single();

    if (exam) {
      try {
        const { data: userData } = await supabase
          .from("users").select("name").eq("id", req.user.id).single();
        await createNotification(
          exam.creator_id,
          "পরীক্ষা জমা হয়েছে",
          `${userData?.name || "কেউ"} "${exam.title}" জমা করেছেন`,
          "system"
        );
      } catch (e) {}
    }

    return success(res, updated, "পরীক্ষা জমা সফল");
  } catch (e) {
    next(e);
  }
}

// ==================== GET RESULT ====================

async function getCustomResult(req, res, next) {
  try {
    const { id } = req.params;

    const { data: attempt } = await supabase
      .from("custom_exam_attempts")
      .select("*, custom_exams(*, creator:users!custom_exams_creator_id_fkey(name))")
      .eq("id", id)
      .single();

    if (!attempt) return error(res, "Result পাওয়া যায়নি", [], 404);
    if (attempt.user_id !== req.user.id && req.user.role === "user") {
      return error(res, "Unauthorized", [], 403);
    }

    if (attempt.status !== "submitted") {
      return error(res, "পরীক্ষা এখনো জমা হয়নি", [], 400);
    }

    const exam = attempt.custom_exams;

    // Result visibility check
    let canSeeResult = false;
    if (exam.result_visibility === "immediate") {
      canSeeResult = true;
    } else if (exam.result_visibility === "after_all_submit") {
      const { data: participants } = await supabase
        .from("custom_exam_participants")
        .select("status")
        .eq("custom_exam_id", exam.id);
      canSeeResult = (participants || []).every((p) => p.status === "submitted");
    } else if (exam.result_visibility === "manual") {
      canSeeResult = !!exam.result_published_at || req.user.id === exam.creator_id || req.user.role !== "user";
    }

    // Questions + answers
    const { data: cq } = await supabase
      .from("custom_exam_questions_v2")
      .select("question_bank_id, question_snapshot, marks, negative_marks, order_index")
      .eq("custom_exam_id", exam.id)
      .order("order_index", { ascending: true });

    // Get correct answers from bank (only if result visible)
    const rQIds = (cq || []).map((r) => r.question_bank_id).filter(Boolean);
    let rCorrectMap = {};
    let rExplanationMap = {};
    if (rQIds.length > 0 && canSeeResult) {
      const { data: bankQs } = await supabase
        .from("question_bank")
        .select("id, correct_answer, explanation")
        .in("id", rQIds);
      (bankQs || []).forEach((q) => {
        rCorrectMap[q.id] = q.correct_answer;
        rExplanationMap[q.id] = q.explanation;
      });
    }

    const { data: answers } = await supabase
      .from("custom_attempt_answers")
      .select("*")
      .eq("attempt_id", id);

    const answerMap = {};
    (answers || []).forEach((a) => { answerMap[a.question_id] = a; });

    const questions = (cq || []).map((row, idx) => {
      const snap = row.question_snapshot || {};
      const qid = row.question_bank_id || row.id;
      const ans = answerMap[qid];
      return {
        number: idx + 1,
        id: qid,
        question_text: snap.question_text || "",
        image_url: snap.question_image || null,
        options: snap.options_json || [],
        marks: Number(row.marks || snap.marks || 1),
        negative_marks: Number(row.negative_marks || snap.negative_marks || 0),
        selected_answer: ans?.selected_answer ?? null,
        is_correct: ans?.is_correct ?? null,
        is_marked: ans?.is_marked ?? false,
        correct_answer: canSeeResult ? rCorrectMap[qid] : null,
        explanation: canSeeResult ? rExplanationMap[qid] : null,
      };
    });

    const percentage =
      exam.question_count > 0 && attempt.score >= 0
        ? Number(((attempt.score / (exam.question_count * 1)) * 100).toFixed(2))
        : 0;

    // Rank among participants
    const { data: allAttempts } = await supabase
      .from("custom_exam_attempts")
      .select("id, score, time_taken")
      .eq("custom_exam_id", exam.id)
      .eq("status", "submitted")
      .order("score", { ascending: false })
      .order("time_taken", { ascending: true });

    const rank = (allAttempts || []).findIndex((a) => a.id === attempt.id) + 1 || null;

    return success(
      res,
      {
        attempt: {
          id: attempt.id,
          score: attempt.score,
          correct_count: attempt.correct_count,
          wrong_count: attempt.wrong_count,
          unanswered_count: attempt.unanswered_count,
          time_taken: attempt.time_taken,
          submitted_at: attempt.submitted_at,
        },
        exam: {
          id: exam.id,
          code: exam.code,
          title: exam.title,
          duration: exam.duration,
          question_count: exam.question_count,
          negative_marking: exam.negative_marking,
          result_visibility: exam.result_visibility,
          result_published_at: exam.result_published_at,
          creator_id: exam.creator_id,
          creator_name: exam.creator?.name,
        },
        percentage,
        rank,
        total_participants: (allAttempts || []).length,
        can_see_result: canSeeResult,
        is_creator: req.user.id === exam.creator_id,
        questions,
      },
      "Result fetched"
    );
  } catch (e) {
    next(e);
  }
}

module.exports = {
  startCustomExam,
  getCustomAttempt,
  saveCustomAnswer,
  markCustomForReview,
  submitCustomAttempt,
  getCustomResult,
  finalizeCustomAttempt,
};
