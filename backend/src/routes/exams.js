const express = require("express");
const ctrl = require("../controllers/dynamicExamController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

router.get("/", authRequired, ctrl.listPublicExams);
router.get("/:id", authRequired, ctrl.getPublicExam);
router.post("/:id/start", authRequired, ctrl.startExam);

module.exports = router;
