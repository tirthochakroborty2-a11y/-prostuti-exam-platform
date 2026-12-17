const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const { createNotification } = require("../utils/notification");
const { emitToAll } = require("../config/socket");

// ==================== GET CUSTOM EXAM LEADERBOARD ====================

async function getCustomLeaderboard(req, res, next) {
  try {
    const { code } = req.params;

    const { data: exam, error: exErr } = await supabase
      .from("custom_exams")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (exErr || !exam) return error(res, "Exam পাওয়া যায়নি", [], 404);

    // Result visibility check
    let canSeeDetails = false;
    if (exam.result_visibility === "immediate") {
      canSeeDetails = true;
    } else if (exam.result_visibility === "after_all_submit") {
      const { data: participants } = await supabase
        .from("custom_exam_participants")
        .select("status")
        .eq("custom_exam_id", exam.id);
      canSeeDetails = (participants || []).every((p) => p.status === "submitted");
    } else if (exam.result_visibility === "manual") {
      canSeeDetails = !!exam.result_published_at || req.user.id === exam.creator_id;
    }

    // Get all participants
    const { data: participants, error: pErr } = await supabase
      .from("custom_exam_participants")
      .select(`
        id, user_id, status, joined_at,
        users:users!custom_exam_participants_user_id_fkey(id, name, avatar)
      `)
      .eq("custom_exam_id", exam.id);

    if (pErr) throw pErr;

    // Get attempts
    const { data: attempts, error: aErr } = await supabase
      .from("custom_exam_attempts")
      .select("id, user_id, score, correct_count, wrong_count, unanswered_count, time_taken, status, submitted_at")
      .eq("custom_exam_id", exam.id);

    if (aErr) throw aErr;

    const attemptMap = {};
    (attempts || []).forEach((a) => { attemptMap[a.user_id] = a; });

    const leaderboard = (participants || []).map((p) => {
      const a = attemptMap[p.user_id];
      return {
        user_id: p.user_id,
        name: p.users?.name || "Unknown",
        avatar: p.users?.avatar || null,
        joined_at: p.joined_at,
        status: a?.status === "submitted" ? "submitted" : a?.status === "in_progress" ? "in_progress" : "joined",
        score: a?.score ?? null,
        correct_count: a?.correct_count ?? null,
        wrong_count: a?.wrong_count ?? null,
        unanswered_count: a?.unanswered_count ?? null,
        time_taken: a?.time_taken ?? null,
        submitted_at: a?.submitted_at ?? null,
        attempt_id: a?.id ?? null,
      };
    });

    // Sort: submitted first (by score desc, then time asc), then in_progress, then joined
    leaderboard.sort((a, b) => {
      if (a.status === "submitted" && b.status !== "submitted") return -1;
      if (a.status !== "submitted" && b.status === "submitted") return 1;
      if (a.status === "submitted" && b.status === "submitted") {
        if (b.score !== a.score) return (b.score || 0) - (a.score || 0);
        return (a.time_taken || 99999) - (b.time_taken || 99999);
      }
      return new Date(a.joined_at) - new Date(b.joined_at);
    });

    // Assign ranks (only to submitted users)
    let rank = 0;
    leaderboard.forEach((u) => {
      if (u.status === "submitted") {
        rank++;
        u.rank = rank;
      } else {
        u.rank = null;
      }
    });

    // Find user's own position
    const myPosition = leaderboard.find((u) => u.user_id === req.user.id) || null;

    // Hide scores if not allowed to see
    const output = leaderboard.map((u) => ({
      ...u,
      score: canSeeDetails ? u.score : null,
      correct_count: canSeeDetails ? u.correct_count : null,
      wrong_count: canSeeDetails ? u.wrong_count : null,
      unanswered_count: canSeeDetails ? u.unanswered_count : null,
      time_taken: canSeeDetails ? u.time_taken : null,
    }));

    return success(
      res,
      {
        exam: {
          id: exam.id,
          code: exam.code,
          title: exam.title,
          creator_id: exam.creator_id,
          result_visibility: exam.result_visibility,
          result_published_at: exam.result_published_at,
          question_count: exam.question_count,
          duration: exam.duration,
          time_mode: exam.time_mode,
          status: exam.status,
        },
        can_see_details: canSeeDetails,
        is_creator: req.user.id === exam.creator_id,
        is_published: !!exam.result_published_at,
        total_participants: leaderboard.length,
        submitted_count: leaderboard.filter((u) => u.status === "submitted").length,
        leaderboard: output,
        my_position: myPosition ? {
          ...myPosition,
          score: canSeeDetails ? myPosition.score : null,
        } : null,
      },
      "Leaderboard fetched"
    );
  } catch (e) {
    next(e);
  }
}

// ==================== PUBLISH CUSTOM EXAM RESULT ====================

async function publishCustomResult(req, res, next) {
  try {
    const { code } = req.params;

    const { data: exam, error: exErr } = await supabase
      .from("custom_exams")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (exErr || !exam) return error(res, "Exam পাওয়া যায়নি", [], 404);

    // Only creator can publish
    if (exam.creator_id !== req.user.id) {
      return error(res, "শুধু creator result publish করতে পারবেন", [], 403);
    }

    if (exam.result_visibility !== "manual") {
      return error(res, "এই exam-এ manual publish লাগবে না", [], 400);
    }

    const now = new Date().toISOString();

    const { error: uErr } = await supabase
      .from("custom_exams")
      .update({ result_published_at: now })
      .eq("id", exam.id);

    if (uErr) throw uErr;

    // Notify all participants
    const { data: participants } = await supabase
      .from("custom_exam_participants")
      .select("user_id")
      .eq("custom_exam_id", exam.id);

    for (const p of participants || []) {
      try {
        await createNotification(
          p.user_id,
          "ফলাফল প্রকাশিত হয়েছে!",
          `"${exam.title}" এর ফলাফল এখন দেখতে পারবেন`,
          "result"
        );
      } catch (e) {}
    }

    // Real-time emit
    emitToAll("custom_exam:result_published", {
      code: exam.code,
      title: exam.title,
      published_at: now,
    });

    return success(res, { published_at: now }, "ফলাফল প্রকাশ সফল");
  } catch (e) {
    next(e);
  }
}

// ==================== GET PARTICIPANT LIST (LIVE) ====================

async function getParticipants(req, res, next) {
  try {
    const { code } = req.params;

    const { data: exam } = await supabase
      .from("custom_exams")
      .select("id, creator_id, title, status")
      .eq("code", code.toUpperCase())
      .maybeSingle();

    if (!exam) return error(res, "Exam পাওয়া যায়নি", [], 404);

    const { data: participants, error: pErr } = await supabase
      .from("custom_exam_participants")
      .select(`
        id, user_id, status, joined_at,
        users:users!custom_exam_participants_user_id_fkey(id, name, avatar)
      `)
      .eq("custom_exam_id", exam.id)
      .order("joined_at", { ascending: true });

    if (pErr) throw pErr;

    const list = (participants || []).map((p) => ({
      user_id: p.user_id,
      name: p.users?.name || "Unknown",
      avatar: p.users?.avatar || null,
      status: p.status,
      joined_at: p.joined_at,
      is_creator: p.user_id === exam.creator_id,
    }));

    return success(
      res,
      {
        exam: { id: exam.id, title: exam.title, status: exam.status },
        participants: list,
        total: list.length,
      },
      "Participants fetched"
    );
  } catch (e) {
    next(e);
  }
}

// ==================== LIST MY CUSTOM EXAMS ====================

async function listMyCustomExams(req, res, next) {
  try {
    const { data: exams, error: dbErr } = await supabase
      .from("custom_exams")
      .select("*")
      .eq("creator_id", req.user.id)
      .order("created_at", { ascending: false });

    if (dbErr) throw dbErr;

    if (!exams || exams.length === 0) {
      return success(res, [], "No custom exams yet");
    }

    const examIds = exams.map((e) => e.id);

    // Get participants count
    const { data: participants } = await supabase
      .from("custom_exam_participants")
      .select("custom_exam_id, user_id, status")
      .in("custom_exam_id", examIds);

    // Get attempts (for scores)
    const { data: attempts } = await supabase
      .from("custom_exam_attempts")
      .select("custom_exam_id, user_id, score, time_taken, status, submitted_at")
      .in("custom_exam_id", examIds)
      .eq("status", "submitted")
      .order("score", { ascending: false })
      .order("time_taken", { ascending: true });

    // Get user names for winners
    const userIds = [...new Set((attempts || []).map((a) => a.user_id))];
    let userMap = {};
    if (userIds.length > 0) {
      const { data: users } = await supabase
        .from("users")
        .select("id, name, avatar")
        .in("id", userIds);
      (users || []).forEach((u) => { userMap[u.id] = u; });
    }

    // Build enriched exams
    const enriched = exams.map((exam) => {
      const examParticipants = (participants || []).filter(
        (p) => p.custom_exam_id === exam.id
      );
      const examAttempts = (attempts || []).filter(
        (a) => a.custom_exam_id === exam.id
      );
      const submittedCount = examAttempts.length;
      const totalParticipants = examParticipants.length;

      // Winner (top score)
      let winner = null;
      if (examAttempts.length > 0) {
        const topAttempt = examAttempts[0];
        const winnerUser = userMap[topAttempt.user_id];
        winner = {
          user_id: topAttempt.user_id,
          name: winnerUser?.name || "Unknown",
          avatar: winnerUser?.avatar || null,
          score: topAttempt.score,
          time_taken: topAttempt.time_taken,
        };
      }

      // Top 3
      const top3 = examAttempts.slice(0, 3).map((a, idx) => ({
        rank: idx + 1,
        user_id: a.user_id,
        name: userMap[a.user_id]?.name || "Unknown",
        avatar: userMap[a.user_id]?.avatar || null,
        score: a.score,
        time_taken: a.time_taken,
      }));

      // Average score
      const avgScore = submittedCount > 0
        ? Number((examAttempts.reduce((s, a) => s + Number(a.score || 0), 0) / submittedCount).toFixed(2))
        : 0;

      // Is result visible?
      const isResultVisible = exam.result_visibility === "immediate" ||
        (exam.result_visibility === "after_all_submit" && submittedCount === totalParticipants && totalParticipants > 0) ||
        (exam.result_visibility === "manual" && !!exam.result_published_at);

      return {
        ...exam,
        participant_count: totalParticipants,
        submitted_count: submittedCount,
        winner,
        top3,
        avg_score: avgScore,
        is_result_visible: isResultVisible,
      };
    });

    return success(res, enriched, "My custom exams fetched");
  } catch (e) {
    next(e);
  }
}

async function listJoinedCustomExams(req, res, next) {
  try {
    const { data: participants, error: dbErr } = await supabase
      .from("custom_exam_participants")
      .select(`
        joined_at, status,
        custom_exams(*)
      `)
      .eq("user_id", req.user.id)
      .order("joined_at", { ascending: false });

    if (dbErr) throw dbErr;

    if (!participants || participants.length === 0) {
      return success(res, [], "No joined exams");
    }

    const examIds = participants
      .filter((p) => p.custom_exams)
      .map((p) => p.custom_exams.id);

    // Get attempts for these exams by this user
    let attemptMap = {};
    if (examIds.length > 0) {
      const { data: attempts } = await supabase
        .from("custom_exam_attempts")
        .select("id, custom_exam_id, score, status, submitted_at")
        .eq("user_id", req.user.id)
        .in("custom_exam_id", examIds);
      (attempts || []).forEach((a) => { attemptMap[a.custom_exam_id] = a; });
    }

    const exams = participants
      .filter((p) => p.custom_exams)
      .map((p) => {
        const exam = p.custom_exams;
        const attempt = attemptMap[exam.id];
        return {
          ...exam,
          my_join_status: p.status,
          joined_at: p.joined_at,
          my_attempt_id: attempt?.id || null,
          my_score: attempt?.score ?? null,
          my_attempt_status: attempt?.status || null,
          is_creator: exam.creator_id === req.user.id,
        };
      });

    return success(res, exams, "Joined custom exams fetched");
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getCustomLeaderboard,
  publishCustomResult,
  getParticipants,
  listMyCustomExams,
  listJoinedCustomExams,
};
