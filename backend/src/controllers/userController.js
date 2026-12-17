const bcrypt = require("bcryptjs");
const Joi = require("joi");
const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const {
  updateProfileSchema,
  changePasswordSchema,
} = require("../validators/user");

function validate(schema, body) {
  const { value, error: err } = schema.validate(body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (err) {
    const errors = err.details.map((d) => ({
      field: d.path.join("."),
      message: d.message,
    }));
    const e = new Error("Validation failed");
    e.status = 400;
    e.errors = errors;
    throw e;
  }
  return value;
}

async function getProfile(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("users")
      .select(
        "id, name, email, role, is_verified, avatar, phone, institution, class, two_factor_enabled, status, created_at"
      )
      .eq("id", req.user.id)
      .single();
    if (dbErr) return error(res, "Profile পাওয়া যায়নি", [], 404);
    return success(res, data, "Profile fetched");
  } catch (e) {
    next(e);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = validate(updateProfileSchema, req.body);
    const { data: updated, error: dbErr } = await supabase
      .from("users")
      .update(data)
      .eq("id", req.user.id)
      .select(
        "id, name, email, role, is_verified, avatar, phone, institution, class"
      )
      .single();
    if (dbErr) return error(res, "Update ব্যর্থ", [], 400);
    return success(res, updated, "Profile আপডেট সফল");
  } catch (e) {
    next(e);
  }
}

async function changePassword(req, res, next) {
  try {
    const data = validate(changePasswordSchema, req.body);
    const { data: user, error: dbErr } = await supabase
      .from("users")
      .select("password_hash")
      .eq("id", req.user.id)
      .single();
    if (dbErr || !user?.password_hash)
      return error(res, "User পাওয়া যায়নি", [], 404);

    const match = await bcrypt.compare(data.current_password, user.password_hash);
    if (!match) return error(res, "বর্তমান পাসওয়ার্ড ভুল", [], 400);

    const newHash = await bcrypt.hash(data.new_password, 10);
    await supabase
      .from("users")
      .update({ password_hash: newHash })
      .eq("id", req.user.id);

    // Revoke all other sessions
    await supabase
      .from("sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", req.user.id)
      .is("revoked_at", null);

    return success(res, {}, "পাসওয়ার্ড পরিবর্তন সফল — আবার লগইন করুন");
  } catch (e) {
    next(e);
  }
}

async function getStatistics(req, res, next) {
  try {
    const { data: attempts, error: dbErr } = await supabase
      .from("attempts")
      .select("score, correct_count, wrong_count, status")
      .eq("user_id", req.user.id)
      .eq("status", "submitted");

    if (dbErr) throw dbErr;

    const total = attempts.length;
    const totalScore = attempts.reduce((s, a) => s + Number(a.score || 0), 0);
    const totalCorrect = attempts.reduce((s, a) => s + (a.correct_count || 0), 0);
    const totalWrong = attempts.reduce((s, a) => s + (a.wrong_count || 0), 0);
    const avg = total > 0 ? totalScore / total : 0;

    return success(
      res,
      {
        total_exams: total,
        average_score: Number(avg.toFixed(2)),
        total_correct: totalCorrect,
        total_wrong: totalWrong,
      },
      "Statistics fetched"
    );
  } catch (e) {
    next(e);
  }
}

async function getAttempts(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("attempts")
      .select(
        `id, score, correct_count, wrong_count, unanswered_count, time_taken, status, submitted_at, created_at,
         exams ( id, title, category, subject )`
      )
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (dbErr) throw dbErr;
    return success(res, data || [], "Attempts fetched");
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getStatistics,
  getAttempts,
};
