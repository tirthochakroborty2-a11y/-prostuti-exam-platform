const { verifyAccessToken } = require("../utils/jwt");
const { error } = require("../utils/response");
const supabase = require("../config/supabase");

async function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return error(res, "Authentication required", [], 401);

    const payload = verifyAccessToken(token);
    const { data: user, error: dbErr } = await supabase
      .from("users")
      .select("id, name, email, role, status, is_verified")
      .eq("id", payload.sub)
      .single();

    if (dbErr || !user) return error(res, "User not found", [], 401);
    if (user.status === "blocked") return error(res, "Account blocked", [], 403);

    req.user = user;
    next();
  } catch (err) {
    return error(res, "Invalid or expired token", [], 401);
  }
}

function adminRequired(req, res, next) {
  if (!req.user) return error(res, "Authentication required", [], 401);
  if (req.user.role !== "admin" && req.user.role !== "super_admin") {
    return error(res, "Admin access required", [], 403);
  }
  next();
}

module.exports = { authRequired, adminRequired };
