const express = require("express");
const ctrl = require("../controllers/userController");
const { authRequired } = require("../middleware/auth");

const router = express.Router();

router.get("/profile", authRequired, ctrl.getProfile);
router.put("/profile", authRequired, ctrl.updateProfile);
router.put("/change-password", authRequired, ctrl.changePassword);
router.get("/statistics", authRequired, ctrl.getStatistics);
router.get("/attempts", authRequired, ctrl.getAttempts);

module.exports = router;
