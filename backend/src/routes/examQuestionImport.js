const express = require("express");
const ctrl = require("../controllers/examQuestionImportController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired, adminRequired);

router.post("/exams/:id/import-questions", ctrl.importQuestionsToExam);
router.get("/exams/:id/questions", ctrl.listExamQuestions);
router.delete("/exams/:id/questions/:questionId", ctrl.removeExamQuestion);

module.exports = router;
