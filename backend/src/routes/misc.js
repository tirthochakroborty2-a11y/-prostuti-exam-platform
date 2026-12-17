const express = require("express");
const ctrl = require("../controllers/miscController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

// Notifications
router.get("/notifications", authRequired, ctrl.listNotifications);
router.put("/notifications/:id/read", authRequired, ctrl.markNotificationRead);
router.put("/notifications/read-all", authRequired, ctrl.markAllRead);

// Notices
router.get("/notices", authRequired, ctrl.listNotices);
router.get("/notices/:id", authRequired, ctrl.getNotice);

// Leaderboard
router.get("/leaderboard", authRequired, ctrl.leaderboard);

// FAQ
router.get("/faq", ctrl.getFaqs);

// Support
router.post("/support", authRequired, ctrl.createTicket);

module.exports = router;
