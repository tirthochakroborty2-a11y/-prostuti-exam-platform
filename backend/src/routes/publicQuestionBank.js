const express = require("express");
const ctrl = require("../controllers/questionBankController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();
router.use(authRequired);

// Public question bank (users can browse, no correct answer)
router.get("/", ctrl.listPublicQuestionBank);

module.exports = router;
