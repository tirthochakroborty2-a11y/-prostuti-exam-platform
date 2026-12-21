const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const supabase = require("../config/supabase");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require("../utils/jwt");
const { generateOtp, hashOtp, verifyOtp } = require("../utils/otp");
const { sendOtpEmail } = require("../utils/mailer");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function findUserByEmail(email) {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function createSession(userId, refreshToken, req) {
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await supabase.from("sessions").insert({
    user_id: userId,
    refresh_token_hash: tokenHash,
    device_info: req.headers["user-agent"] || null,
    ip_address: req.ip || null,
    expires_at: expiresAt.toISOString(),
  });
}

async function findSessionByToken(refreshToken) {
  const tokenHash = hashToken(refreshToken);
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("refresh_token_hash", tokenHash)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function revokeSession(sessionId) {
  await supabase
    .from("sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", sessionId);
}

async function revokeAllUserSessions(userId) {
  await supabase
    .from("sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("revoked_at", null);
}

async function createOtp(email, purpose, userId = null) {
  const otp = generateOtp();
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await supabase
    .from("otps")
    .delete()
    .eq("email", email)
    .eq("purpose", purpose)
    .is("used_at", null);

  const { error } = await supabase.from("otps").insert({
    user_id: userId,
    email,
    otp_hash: otpHash,
    purpose,
    expires_at: expiresAt.toISOString(),
  });
  if (error) throw error;

  await sendOtpEmail(email, otp, purpose);
  return true;
}

async function verifyOtpRecord(email, otp, purpose) {
  const { data, error } = await supabase
    .from("otps")
    .select("*")
    .eq("email", email)
    .eq("purpose", purpose)
    .is("used_at", null)
    .gte("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return { valid: false, reason: "OTP পাওয়া যায়নি বা মেয়াদ শেষ" };
  if (data.attempts >= 3)
    return { valid: false, reason: "অনেক বেশি ভুল চেষ্টা — নতুন OTP নিন" };

  const matches = verifyOtp(otp, data.otp_hash);
  if (!matches) {
    await supabase
      .from("otps")
      .update({ attempts: data.attempts + 1 })
      .eq("id", data.id);
    return { valid: false, reason: "OTP সঠিক নয়" };
  }

  await supabase
    .from("otps")
    .update({ used_at: new Date().toISOString() })
    .eq("id", data.id);

  return { valid: true, otpRecord: data };
}

async function registerUser({ name, email, password }, req) {
  const existing = await findUserByEmail(email);
  if (existing && existing.is_verified) {
    const err = new Error("এই ইমেইল দিয়ে অ্যাকাউন্ট আছে");
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (existing && !existing.is_verified) {
    await supabase
      .from("users")
      .update({ name, password_hash: passwordHash })
      .eq("id", existing.id);
    await createOtp(email, "verify", existing.id);
    return { message: "OTP পুনরায় পাঠানো হয়েছে" };
  }

  const { data, error } = await supabase
    .from("users")
    .insert({
      name,
      email,
      password_hash: passwordHash,
      role: "user",
      is_verified: false,
      status: "active",
    })
    .select("id, name, email")
    .single();

  if (error) throw error;
  await createOtp(email, "verify", data.id);
  return { message: "OTP পাঠানো হয়েছে" };
}

async function loginUser({ email, password }, req) {
  const user = await findUserByEmail(email);
  if (!user) {
    const err = new Error("ইমেইল বা পাসওয়ার্ড ভুল");
    err.status = 401;
    throw err;
  }
  if (user.status === "blocked") {
    const err = new Error("আপনার অ্যাকাউন্ট ব্লক করা হয়েছে");
    err.status = 403;
    throw err;
  }
  if (!user.is_verified) {
    const err = new Error("ইমেইল ভেরিফাই করুন — OTP পাঠানো হয়েছে");
    err.status = 403;
    err.needsVerification = true;
    throw err;
  }
  if (!user.password_hash) {
    const err = new Error("এই অ্যাকাউন্টে পাসওয়ার্ড সেট নেই");
    err.status = 401;
    throw err;
  }
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    const err = new Error("ইমেইল বা পাসওয়ার্ড ভুল");
    err.status = 401;
    throw err;
  }

  const access_token = signAccessToken(user.id, user.role);
  const refresh_token = signRefreshToken(user.id);
  await createSession(user.id, refresh_token, req);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      is_verified: user.is_verified,
      avatar: user.avatar,
    },
    access_token,
    refresh_token,
  };
}

async function forgotPassword({ email }) {
  const user = await findUserByEmail(email);
  
  if (!user) {
    const err = new Error("এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট নেই। আগে রেজিস্ট্রেশন করুন।");
    err.status = 404;
    throw err;
  }
  
  if (!user.is_verified) {
    // Unverified — send verification OTP instead
    await createOtp(email, "verify", user.id);
    return {
      message: "আপনার ইমেইল এখনো verify হয়নি। নতুন OTP পাঠানো হয়েছে।",
      needs_verification: true,
    };
  }
  
  await createOtp(email, "reset", user.id);
  return {
    message: "OTP পাঠানো হয়েছে",
  };
}

async function verifyOtpAndIssue({ email, otp, purpose }, req) {
  const result = await verifyOtpRecord(email, otp, purpose);
  if (!result.valid) {
    const err = new Error(result.reason);
    err.status = 400;
    throw err;
  }

  if (purpose === "verify") {
    // Verify user
    await supabase
      .from("users")
      .update({ is_verified: true })
      .eq("email", email);

    // Auto-login: fetch user, generate tokens
    const user = await findUserByEmail(email);
    if (!user) {
      const err = new Error("User পাওয়া যায়নি");
      err.status = 404;
      throw err;
    }

    const access_token = signAccessToken(user.id, user.role);
    const refresh_token = signRefreshToken(user.id);
    await createSession(user.id, refresh_token, req);

    return {
      verified: true,
      auto_login: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        is_verified: true,
        avatar: user.avatar,
      },
      access_token,
      refresh_token,
    };
  }

  // purpose === reset
  const resetToken = signAccessToken(
    result.otpRecord.user_id || email,
    "reset"
  );
  return { reset_token: resetToken };
}

async function resetPassword({ reset_token, password }) {
  let payload;
  try {
    const { verifyAccessToken } = require("../utils/jwt");
    payload = verifyAccessToken(reset_token);
  } catch (e) {
    const err = new Error("Reset token মেয়াদোত্তীর্ণ বা ভুল");
    err.status = 400;
    throw err;
  }
  if (payload.role !== "reset") {
    const err = new Error("Invalid reset token");
    err.status = 400;
    throw err;
  }
  const userId = payload.sub;
  const passwordHash = await bcrypt.hash(password, 10);
  await supabase
    .from("users")
    .update({ password_hash: passwordHash })
    .eq("id", userId);
  await revokeAllUserSessions(userId);
  return { message: "পাসওয়ার্ড পরিবর্তন সফল" };
}

async function refreshSession({ refresh_token }, req) {
  let payload;
  try {
    payload = verifyRefreshToken(refresh_token);
  } catch (e) {
    const err = new Error("Refresh token invalid");
    err.status = 401;
    throw err;
  }
  const session = await findSessionByToken(refresh_token);
  if (!session) {
    const err = new Error("Session মেয়াদোত্তীর্ণ");
    err.status = 401;
    throw err;
  }
  const { data: user } = await supabase
    .from("users")
    .select("id, role, status")
    .eq("id", payload.sub)
    .single();
  if (!user || user.status === "blocked") {
    const err = new Error("User নেই বা ব্লকড");
    err.status = 401;
    throw err;
  }
  await revokeSession(session.id);
  const access_token = signAccessToken(user.id, user.role);
  const new_refresh = signRefreshToken(user.id);
  await createSession(user.id, new_refresh, req);
  return { access_token, refresh_token: new_refresh };
}

async function logout({ refresh_token }) {
  if (refresh_token) {
    const session = await findSessionByToken(refresh_token);
    if (session) await revokeSession(session.id);
  }
  return { message: "লগআউট সফল" };
}


const { OAuth2Client } = require("google-auth-library");
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function googleAuth({ id_token }, req) {
  if (!id_token) {
    const err = new Error("id_token প্রয়োজন");
    err.status = 400;
    throw err;
  }
  
  const ticket = await googleClient.verifyIdToken({
    idToken: id_token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  const { email, name, picture, email_verified } = payload;
  
  if (!email_verified) {
    const err = new Error("Google email verify হয়নি");
    err.status = 400;
    throw err;
  }
  
  let user = await findUserByEmail(email.toLowerCase());
  
  if (!user) {
    // Create new user
    const { data: newUser, error: insertErr } = await supabase
      .from("users")
      .insert({
        name: name || email.split("@")[0],
        email: email.toLowerCase(),
        google_id: payload.sub,
        avatar: picture || null,
        role: "user",
        is_verified: true,
        status: "active",
      })
      .select("*")
      .single();
    
    if (insertErr) throw insertErr;
    user = newUser;
  } else {
    // Update google_id + avatar if missing
    if (!user.google_id || !user.avatar) {
      await supabase
        .from("users")
        .update({ google_id: payload.sub, avatar: user.avatar || picture })
        .eq("id", user.id);
    }
    if (!user.is_verified) {
      await supabase
        .from("users")
        .update({ is_verified: true })
        .eq("id", user.id);
    }
  }
  
  if (user.status === "blocked") {
    const err = new Error("আপনার অ্যাকাউন্ট ব্লক করা হয়েছে");
    err.status = 403;
    throw err;
  }
  
  const access_token = signAccessToken(user.id, user.role);
  const refresh_token = signRefreshToken(user.id);
  await createSession(user.id, refresh_token, req);
  
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      is_verified: true,
      avatar: user.avatar,
    },
    access_token,
    refresh_token,
    is_new_user: !user,
  };
}

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  verifyOtpAndIssue,
  resetPassword,
  refreshSession,
  logout,
  googleAuth,
};
