const express = require("express");
const ctrl = require("../controllers/questionBankController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired);

// Import questions from public QB to custom exam (snapshot)
router.post("/custom-exams/:id/import-questions", ctrl.importQuestionsToCustomExam);
router.get("/custom-exams/:id/questions", ctrl.listCustomExamQuestions);
router.delete("/custom-exams/:id/questions/:questionId", ctrl.removeCustomExamQuestion);

module.exports = router;
