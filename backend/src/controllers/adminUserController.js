const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

async function getUserDetail(req, res, next) {
  try {
    const { id } = req.params;

    const { data: user, error: uErr } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .single();
    if (uErr || !user) return error(res, "User পাওয়া যায়নি", [], 404);
    delete user.password_hash;

    // Stats
    const { data: attempts, error: aErr } = await supabase
      .from("attempts")
      .select("id, exam_id, attempt_number, score, correct_count, wrong_count, unanswered_count, time_taken, status, submitted_at, started_at, is_result_published, exams(id, title, duration, total_questions, total_marks, content_category, class_id, subject_id, exam_type)")
      .eq("user_id", id)
      .order("created_at", { ascending: false });
    if (aErr) throw aErr;

    const submitted = (attempts || []).filter((a) => a.status === "submitted");
    const totalScore = submitted.reduce((s, a) => s + Number(a.score || 0), 0);
    const totalCorrect = submitted.reduce((s, a) => s + (a.correct_count || 0), 0);
    const totalWrong = submitted.reduce((s, a) => s + (a.wrong_count || 0), 0);
    const totalTime = submitted.reduce((s, a) => s + (a.time_taken || 0), 0);
    const avgScore = submitted.length > 0 ? totalScore / submitted.length : 0;
    const totalPossible = submitted.reduce(
      (s, a) => s + Number(a.exams?.total_marks || 0),
      0
    );
    const accuracy = totalCorrect + totalWrong > 0
      ? Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100)
      : 0;

    // Rank (global)
    const { data: allSubs } = await supabase
      .from("attempts")
      .select("user_id, score")
      .eq("status", "submitted");
    const userScores = {};
    (allSubs || []).forEach((a) => {
      userScores[a.user_id] = (userScores[a.user_id] || 0) + Number(a.score || 0);
    });
    const sorted = Object.entries(userScores).sort((a, b) => b[1] - a[1]);
    const rank = sorted.findIndex(([uid]) => uid === id) + 1 || null;

    // Recent notifications count
    const { count: notifCount } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", id)
      .eq("is_read", false);

    return success(
      res,
      {
        user,
        stats: {
          total_attempts: (attempts || []).length,
          submitted_attempts: submitted.length,
          in_progress: (attempts || []).filter((a) => a.status === "in_progress").length,
          total_score: Number(totalScore.toFixed(2)),
          average_score: Number(avgScore.toFixed(2)),
          total_correct: totalCorrect,
          total_wrong: totalWrong,
          total_time_seconds: totalTime,
          accuracy,
          global_rank: rank,
          unread_notifications: notifCount || 0,
        },
        attempts: attempts || [],
      },
      "User detail fetched"
    );
  } catch (e) { next(e); }
}

async function listUsersWithStats(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const search = (req.query.search || "").trim();
    const status = req.query.status;
    const offset = (page - 1) * limit;

    let q = supabase
      .from("users")
      .select("id, name, email, role, is_verified, status, created_at, avatar", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) q = q.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    if (status && ["active", "blocked"].includes(status)) q = q.eq("status", status);

    const { data: users, error: uErr, count } = await q;
    if (uErr) throw uErr;

    // Get attempt count for each user
    const userIds = (users || []).map((u) => u.id);
    let attemptStats = {};
    if (userIds.length > 0) {
      const { data: attempts } = await supabase
        .from("attempts")
        .select("user_id, score, status")
        .in("user_id", userIds)
        .eq("status", "submitted");
      (attempts || []).forEach((a) => {
        if (!attemptStats[a.user_id]) attemptStats[a.user_id] = { count: 0, total_score: 0 };
        attemptStats[a.user_id].count += 1;
        attemptStats[a.user_id].total_score += Number(a.score || 0);
      });
    }

    const enriched = (users || []).map((u) => ({
      ...u,
      exam_count: attemptStats[u.id]?.count || 0,
      total_score: attemptStats[u.id]?.total_score || 0,
    }));

    return success(
      res,
      {
        users: enriched,
        pagination: {
          page, limit, total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      },
      "Users fetched"
    );
  } catch (e) { next(e); }
}

module.exports = { getUserDetail, listUsersWithStats };
