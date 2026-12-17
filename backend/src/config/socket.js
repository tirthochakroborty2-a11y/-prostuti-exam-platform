let io = null;

function initSocket(server) {
  const { Server } = require("socket.io");
  const { verifyAccessToken } = require("../utils/jwt");
  const supabase = require("./supabase");

  io = new Server(server, {
    cors: {
      origin: [process.env.FRONTEND_URL || "http://localhost:3000"],
      credentials: true,
    },
    path: "/socket.io",
  });

  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("No token"));
      const payload = verifyAccessToken(token);

      const { data: user } = await supabase
        .from("users")
        .select("id, name, email, role")
        .eq("id", payload.sub)
        .single();
      if (!user) return next(new Error("User not found"));

      socket.userId = user.id;
      socket.userRole = user.role;
      next();
    } catch (e) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`🔌 User connected: ${socket.userId} (${socket.userRole})`);

    // Personal room
    socket.join(`user:${socket.userId}`);

    // Admin room
    if (socket.userRole === "admin" || socket.userRole === "super_admin") {
      socket.join("admins");
    }

    socket.on("disconnect", () => {
      console.log(`❌ User disconnected: ${socket.userId}`);
    });
  });

  return io;
}

function getIO() {
  return io;
}

function emitToUser(userId, event, data) {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
}

function emitToAll(event, data) {
  if (!io) return;
  io.emit(event, data);
}

function emitToAdmins(event, data) {
  if (!io) return;
  io.to("admins").emit(event, data);
}

module.exports = { initSocket, getIO, emitToUser, emitToAll, emitToAdmins };
