const { OAuth2Client } = require("google-auth-library");
const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const { signAccessToken, signRefreshToken } = require("../utils/jwt");
const crypto = require("crypto");

function getGoogleAuthUrl(req, res, next) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      return error(
        res,
        "Google OAuth configuration missing — GOOGLE_CLIENT_ID + GOOGLE_REDIRECT_URI .env-এ যোগ করুন",
        [],
        500
      );
    }

    const state = crypto.randomBytes(16).toString("hex");

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "select_account",
      state,
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

    return success(res, { auth_url: authUrl, state }, "Google auth URL generated");
  } catch (e) {
    next(e);
  }
}

async function googleCallback(req, res, next) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";

  try {
    const { code, error: oauthError } = req.query;

    if (oauthError) {
      return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(oauthError)}`);
    }

    if (!code) {
      return res.redirect(`${frontendUrl}/login?error=no_code`);
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    // Exchange code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      console.error("Token exchange failed:", errText);
      return res.redirect(`${frontendUrl}/login?error=token_exchange_failed`);
    }

    const tokens = await tokenResponse.json();
    const { id_token } = tokens;

    // Verify ID token
    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken: id_token,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    const { email, name, picture, sub: google_id, email_verified } = payload;

    if (!email_verified) {
      return res.redirect(`${frontendUrl}/login?error=email_not_verified`);
    }

    // Find or create user
    let { data: user } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle();

    let is_new_user = false;

    if (!user) {
      const { data: newUser, error: insertErr } = await supabase
        .from("users")
        .insert({
          name: name || email.split("@")[0],
          email: email.toLowerCase(),
          google_id,
          avatar: picture || null,
          role: "user",
          is_verified: true,
          status: "active",
        })
        .select("*")
        .single();

      if (insertErr) {
        console.error("User create error:", insertErr);
        return res.redirect(`${frontendUrl}/login?error=user_create_failed`);
      }
      user = newUser;
      is_new_user = true;
    } else {
      const updateData = {};
      if (!user.google_id) updateData.google_id = google_id;
      if (!user.avatar && picture) updateData.avatar = picture;
      if (!user.is_verified) updateData.is_verified = true;

      if (Object.keys(updateData).length > 0) {
        await supabase.from("users").update(updateData).eq("id", user.id);
        user = { ...user, ...updateData };
      }
    }

    if (user.status === "blocked") {
      return res.redirect(`${frontendUrl}/login?error=account_blocked`);
    }

    // Generate JWT tokens
    const access_token = signAccessToken(user.id, user.role);
    const refresh_token = signRefreshToken(user.id);

    // Create session
    const tokenHash = crypto.createHash("sha256").update(refresh_token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await supabase.from("sessions").insert({
      user_id: user.id,
      refresh_token_hash: tokenHash,
      device_info: req.headers["user-agent"] || "Google OAuth",
      ip_address: req.ip || null,
      expires_at: expiresAt.toISOString(),
    });

    // Redirect to frontend callback with tokens
    const params = new URLSearchParams({
      access_token,
      refresh_token,
      is_new_user: is_new_user ? "true" : "false",
      user: JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        is_verified: true,
      }),
    });

    return res.redirect(`${frontendUrl}/auth/callback?${params.toString()}`);
  } catch (e) {
    console.error("Google callback error:", e);
    return res.redirect(`${frontendUrl}/login?error=callback_failed`);
  }
}

module.exports = { getGoogleAuthUrl, googleCallback };
