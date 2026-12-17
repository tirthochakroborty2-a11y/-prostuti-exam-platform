const supabase = require("../config/supabase");
const { emitToUser, emitToAll } = require("../config/socket");

async function createNotification(userId, title, message, type = "system") {
  try {
    const { data, error } = await supabase
      .from("notifications")
      .insert({ user_id: userId, title, message, type })
      .select("*")
      .single();
    if (error) throw error;

    // Real-time emit
    emitToUser(userId, "notification:new", data);

    return data;
  } catch (e) {
    console.error("Notification create error:", e.message);
    return null;
  }
}

async function broadcastNotification(title, message, type = "system") {
  try {
    // Get all active users
    const { data: users } = await supabase
      .from("users")
      .select("id")
      .eq("status", "active");

    if (!users || !users.length) return;

    const inserts = users.map((u) => ({
      user_id: u.id,
      title,
      message,
      type,
    }));

    const { data, error } = await supabase
      .from("notifications")
      .insert(inserts)
      .select("*");
    if (error) throw error;

    // Emit to all connected
    emitToAll("notification:broadcast", { title, message, type, created_at: new Date().toISOString() });

    return data;
  } catch (e) {
    console.error("Broadcast error:", e.message);
    return null;
  }
}

module.exports = { createNotification, broadcastNotification };
