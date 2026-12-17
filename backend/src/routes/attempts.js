const express = require("express");
const ctrl = require("../controllers/dynamicExamController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

router.get("/:id", authRequired, ctrl.getAttempt);
router.put("/:id/answer", authRequired, ctrl.saveAnswer);
router.put("/:id/mark", authRequired, ctrl.markForReview);
router.post("/:id/submit", authRequired, ctrl.submitAttempt);
router.get("/:id/result", authRequired, ctrl.getResult);

module.exports = router;
