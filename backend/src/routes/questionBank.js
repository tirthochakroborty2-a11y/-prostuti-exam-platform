const express = require("express");
const ctrl = require("../controllers/questionBankController");
const { authRequired, adminRequired } = require("../middleware/auth");

const router = express.Router();

// Admin routes
router.use(authRequired, adminRequired);
router.post("/", ctrl.createQuestionBank);
router.get("/", ctrl.listQuestionBank);
router.get("/stats", ctrl.questionBankStats);
router.put("/:id", ctrl.updateQuestionBank);
router.delete("/:id", ctrl.deleteQuestionBank);
router.post("/:id/approve", ctrl.approveQuestionBank);

module.exports = router;
