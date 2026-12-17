const supabase = require("../config/supabase");
const { success, error } = require("../utils/response");
const { broadcastNotification } = require("../utils/notification");

// ==================== NOTIFICATIONS ====================

async function listNotifications(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (dbErr) throw dbErr;
    return success(res, data || [], "Notifications fetched");
  } catch (e) { next(e); }
}

async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", req.user.id);
    return success(res, {}, "Marked read");
  } catch (e) { next(e); }
}

async function markAllRead(req, res, next) {
  try {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", req.user.id)
      .eq("is_read", false);
    return success(res, {}, "All marked read");
  } catch (e) { next(e); }
}

// ==================== NOTICES ====================

async function listNotices(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("notices")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(50);
    if (dbErr) throw dbErr;
    return success(res, data || [], "Notices fetched");
  } catch (e) { next(e); }
}

async function getNotice(req, res, next) {
  try {
    const { id } = req.params;
    const { data, error: dbErr } = await supabase
      .from("notices")
      .select("*")
      .eq("id", id)
      .eq("status", "published")
      .single();
    if (dbErr || !data) return error(res, "Notice পাওয়া যায়নি", [], 404);
    return success(res, data, "Notice fetched");
  } catch (e) { next(e); }
}

async function createNotice(req, res, next) {
  try {
    const { title, content, category = "general", status = "draft", published_at } = req.body;
    if (!title || !content) return error(res, "title ও content প্রয়োজন", [], 400);

    const { data, error: dbErr } = await supabase
      .from("notices")
      .insert({
        title, content, category, status,
        published_at: published_at || (status === "published" ? new Date().toISOString() : null),
        created_by: req.user.id,
      })
      .select("*")
      .single();
    if (dbErr) throw dbErr;

    // If published, broadcast notification to all users
    if (status === "published") {
      await broadcastNotification(
        "নতুন নোটিশ: " + title,
        content.substring(0, 200),
        "system"
      );
    }

    return success(res, data, "Notice তৈরি সফল", 201);
  } catch (e) { next(e); }
}

async function listAdminNotices(req, res, next) {
  try {
    const { data, error: dbErr } = await supabase
      .from("notices")
      .select("*")
      .order("created_at", { ascending: false });
    if (dbErr) throw dbErr;
    return success(res, data || [], "Notices fetched");
  } catch (e) { next(e); }
}

async function updateNotice(req, res, next) {
  try {
    const { id } = req.params;
    const patch = {};
    ["title", "content", "category", "status"].forEach((f) => {
      if (req.body[f] !== undefined) patch[f] = req.body[f];
    });

    // Get current status before update
    const { data: before } = await supabase
      .from("notices").select("status").eq("id", id).single();

    if (patch.status === "published" && !req.body.published_at) {
      patch.published_at = new Date().toISOString();
    }

    const { data, error: dbErr } = await supabase
      .from("notices").update(patch).eq("id", id).select("*").single();
    if (dbErr) throw dbErr;

    // If transitioning to published, broadcast notification
    if (patch.status === "published" && before?.status !== "published") {
      await broadcastNotification(
        "নতুন নোটিশ: " + data.title,
        data.content.substring(0, 200),
        "system"
      );
    }

    return success(res, data, "Notice আপডেট সফল");
  } catch (e) { next(e); }
}

async function deleteNotice(req, res, next) {
  try {
    const { id } = req.params;
    const { error: dbErr } = await supabase.from("notices").delete().eq("id", id);
    if (dbErr) throw dbErr;
    return success(res, {}, "Notice ডিলিট সফল");
  } catch (e) { next(e); }
}

// ==================== LEADERBOARD ====================

async function leaderboard(req, res, next) {
  try {
    const { period = "all", exam_id } = req.query;
    let sinceDate = null;
    if (period === "week") sinceDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    else if (period === "month") sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    let q = supabase
      .from("attempts")
      .select("user_id, score, time_taken, exam_id, submitted_at, users(id, name, avatar)")
      .eq("status", "submitted");
    if (exam_id) q = q.eq("exam_id", exam_id);
    if (sinceDate) q = q.gte("submitted_at", sinceDate);

    const { data, error: dbErr } = await q;
    if (dbErr) throw dbErr;

    const map = {};
    (data || []).forEach((a) => {
      if (!a.users) return;
      if (!map[a.user_id]) map[a.user_id] = {
        user_id: a.user_id, name: a.users.name, avatar: a.users.avatar,
        total_score: 0, exams: 0,
      };
      map[a.user_id].total_score += Number(a.score || 0);
      map[a.user_id].exams += 1;
    });
    const list = Object.values(map)
      .sort((a, b) => b.total_score - a.total_score)
      .map((u, i) => ({ ...u, rank: i + 1, avg_score: Number((u.total_score / u.exams).toFixed(2)) }));

    const myRank = list.find((u) => u.user_id === req.user.id) || null;
    return success(res, { leaderboard: list.slice(0, 100), my_rank: myRank }, "Leaderboard fetched");
  } catch (e) { next(e); }
}

// ==================== FAQ ====================

const FAQS = [
  { id: 1, category: "account", question: "আমি কীভাবে রেজিস্টার করবো?", answer: "রেজিস্টার পেজে গিয়ে নাম, ইমেইল, পাসওয়ার্ড দিয়ে সাইন আপ করুন। ইমেইলে OTP আসবে, সেটা ভেরিফাই করলে অ্যাকাউন্ট সক্রিয় হবে।" },
  { id: 2, category: "account", question: "পাসওয়ার্ড ভুলে গেছি, কী করবো?", answer: "লগইন পেজে 'পাসওয়ার্ড ভুলে গেছেন?' লিংক ক্লিক করুন। ইমেইলে OTP আসবে, সেটা দিয়ে নতুন পাসওয়ার্ড সেট করুন।" },
  { id: 3, category: "exam", question: "পরীক্ষা কতবার দিতে পারবো?", answer: "প্রতিটি পরীক্ষার জন্য admin সর্বোচ্চ কতবার attempt দেওয়া যাবে তা নির্ধারণ করে থাকেন। পরীক্ষার details পেজে দেখতে পাবেন।" },
  { id: 4, category: "exam", question: "পরীক্ষার সময় শেষ হলে কী হবে?", answer: "Timer শেষ হলে আপনার উত্তর অটো সাবমিট হয়ে যাবে এবং result দেখা যাবে।" },
  { id: 5, category: "exam", question: "লাইভ পরীক্ষা কখন হয়?", answer: "Admin নির্দিষ্ট সময়ে লাইভ পরীক্ষা schedule করে। Home page-এ 'লাইভ পরীক্ষা' section-এ দেখতে পাবেন।" },
  { id: 6, category: "result", question: "আমার রেজাল্ট কখন দেখতে পারবো?", answer: "Result policy অনুযায়ী —তাৎক্ষণিক, শেষের পর বা admin publish করলে দেখা যাবে।" },
  { id: 7, category: "result", question: "সঠিক উত্তর ও ব্যাখ্যা দেখছি না কেন?", answer: "কিছু পরীক্ষায় admin ম্যানুয়ালি result publish করেন। publish হলে ব্যাখ্যা দেখা যাবে।" },
  { id: 8, category: "technical", question: "পরীক্ষার সময় Internet disconnect হলে কী হবে?", answer: "আপনার উত্তর local-এ save হবে। Internet ফিরে এলে আবার sync হবে। সময়ের মধ্যে শেষ করলেই হবে।" },
  { id: 9, category: "technical", question: "Mobile-এ সাইট কাজ করছে না কেন?", answer: "Chrome বা Firefox-এর সর্বশেষ version ব্যবহার করুন। Browser cache clear করে আবার try করুন।" },
  { id: 10, category: "technical", question: "পরীক্ষার মাঝে page reload হলে কী হবে?", answer: "চিন্তার কিছু নেই — আপনার attempt সচল থাকবে। একই পরীক্ষায় ফিরে গেলে বাকি সময় সহ আবার শুরু হবে।" },
];

function getFaqs(req, res) {
  const { category } = req.query;
  const list = category ? FAQS.filter((f) => f.category === category) : FAQS;
  return success(res, list, "FAQs fetched");
}

// ==================== SUPPORT ====================

async function createTicket(req, res, next) {
  try {
    return success(res, { message: "Ticket সফলভাবে জমা হয়েছে" }, "Support request received");
  } catch (e) { next(e); }
}

module.exports = {
  listNotifications, markNotificationRead, markAllRead,
  listNotices, getNotice, createNotice, listAdminNotices, updateNotice, deleteNotice,
  leaderboard, getFaqs, createTicket,
};
