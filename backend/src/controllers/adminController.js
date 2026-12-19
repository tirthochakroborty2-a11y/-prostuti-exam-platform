const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");

async function dashboard(req, res, next) {
  try {
    const [usersRes, examsRes, attemptsRes] = await Promise.all([
      supabase.from("users").select("id, status, created_at", { count: "exact" }),
      supabase.from("exams").select("id, status", { count: "exact" }),
      supabase
        .from("attempts")
        .select("id, status, score", { count: "exact" })
        .eq("status", "submitted"),
    ]);

    const users = usersRes.data || [];
    const exams = examsRes.data || [];
    const attempts = attemptsRes.data || [];

    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const newThisWeek = users.filter((u) => u.created_at >= weekAgo).length;
    const activeUsers = users.filter((u) => u.status === "active").length;
    const blockedUsers = users.filter((u) => u.status === "blocked").length;
    const unverifiedUsers = users.filter((u) => !u.is_verified).length;
    const verifiedUsers = users.filter((u) => u.is_verified).length;
    const publishedExams = exams.filter((e) => e.status === "published").length;
    const draftExams = exams.filter((e) => e.status === "draft").length;
    const avgScore =
      attempts.length > 0
        ? attempts.reduce((s, a) => s + Number(a.score || 0), 0) / attempts.length
        : 0;

    return success(
      res,
      {
        total_users: users.length,
        active_users: activeUsers,
        blocked_users: blockedUsers,
        unverified_users: unverifiedUsers,
        verified_users: verifiedUsers,
        new_users_this_week: newThisWeek,
        total_exams: exams.length,
        published_exams: publishedExams,
        draft_exams: draftExams,
        total_submissions: attempts.length,
        average_score: Number(avgScore.toFixed(2)),
      },
      "Dashboard stats"
    );
  } catch (e) {
    next(e);
  }
}

async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const search = (req.query.search || "").trim();
    const status = req.query.status;
    const offset = (page - 1) * limit;

    let query = supabase
      .from("users")
      .select("id, name, email, role, is_verified, status, created_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    }
    if (status && ["active", "blocked"].includes(status)) {
      query = query.eq("status", status);
    }

    const { data, error: dbErr, count } = await query;
    if (dbErr) throw dbErr;

    return success(
      res,
      {
        users: data || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      },
      "Users fetched"
    );
  } catch (e) {
    next(e);
  }
}

async function blockUser(req, res, next) {
  try {
    const { id } = req.params;
    if (id === req.user.id)
      return error(res, "নিজেকে ব্লক করা যাবে না", [], 400);

    const { data: target } = await supabase
      .from("users")
      .select("role")
      .eq("id", id)
      .single();
    if (!target) return error(res, "User পাওয়া যায়নি", [], 404);
    if (target.role === "super_admin")
      return error(res, "Super Admin কে ব্লক করা যাবে না", [], 403);

    await supabase.from("users").update({ status: "blocked" }).eq("id", id);
    await supabase
      .from("sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", id)
      .is("revoked_at", null);

    return success(res, {}, "User ব্লক করা হয়েছে");
  } catch (e) {
    next(e);
  }
}

async function unblockUser(req, res, next) {
  try {
    const { id } = req.params;
    const { data: target } = await supabase
      .from("users")
      .select("id")
      .eq("id", id)
      .single();
    if (!target) return error(res, "User পাওয়া যায়নি", [], 404);

    await supabase.from("users").update({ status: "active" }).eq("id", id);
    return success(res, {}, "User আনব্লক করা হয়েছে");
  } catch (e) {
    next(e);
  }
}

async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    if (id === req.user.id)
      return error(res, "নিজেকে ডিলিট করা যাবে না", [], 400);

    const { data: target } = await supabase
      .from("users")
      .select("role")
      .eq("id", id)
      .single();
    if (!target) return error(res, "User পাওয়া যায়নি", [], 404);
    if (target.role === "super_admin")
      return error(res, "Super Admin কে ডিলিট করা যাবে না", [], 403);

    await supabase.from("users").delete().eq("id", id);
    return success(res, {}, "User ডিলিট করা হয়েছে");
  } catch (e) {
    next(e);
  }
}

module.exports = {
  dashboard,
  listUsers,
  blockUser,
  unblockUser,
  deleteUser,
};
