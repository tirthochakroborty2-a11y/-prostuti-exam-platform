const express = require("express");
const ctrl = require("../controllers/customExamController");
const takeCtrl = require("../controllers/customExamTakeController");
const lbCtrl = require("../controllers/customExamLeaderboardController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

// Create
router.post("/", authRequired, ctrl.createCustomExam);
router.post("/from-question-bank", authRequired, ctrl.createCustomExamFromBank);

// List my exams
router.get("/mine", authRequired, lbCtrl.listMyCustomExams);
router.get("/joined", authRequired, lbCtrl.listJoinedCustomExams);

// Get by code
router.get("/code/:code", authRequired, ctrl.getCustomExamByCode);

// Join by code
router.post("/code/:code/join", authRequired, ctrl.joinCustomExam);

// Start exam
router.post("/code/:code/start", authRequired, takeCtrl.startCustomExam);

// Participants
router.get("/code/:code/participants", authRequired, lbCtrl.getParticipants);

// Leaderboard
router.get("/code/:code/leaderboard", authRequired, lbCtrl.getCustomLeaderboard);

// Publish result (creator only)
router.post("/code/:code/publish", authRequired, lbCtrl.publishCustomResult);

// Attempt operations
router.get("/attempts/:id", authRequired, takeCtrl.getCustomAttempt);
router.put("/attempts/:id/answer", authRequired, takeCtrl.saveCustomAnswer);
router.put("/attempts/:id/mark", authRequired, takeCtrl.markCustomForReview);
router.post("/attempts/:id/submit", authRequired, takeCtrl.submitCustomAttempt);
router.get("/attempts/:id/result", authRequired, takeCtrl.getCustomResult);

module.exports = router;
