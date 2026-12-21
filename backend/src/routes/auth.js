const express = require("express");
const ctrl = require("../controllers/authController");
const { authLimiter, otpLimiter } = require("../middleware/rateLimit");

const router = express.Router();

router.post("/register", authLimiter, ctrl.register);
router.post("/login", authLimiter, ctrl.login);
router.post("/forgot-password", otpLimiter, ctrl.forgotPassword);
router.post("/verify-otp", otpLimiter, ctrl.verifyOtp);
router.post("/reset-password", authLimiter, ctrl.resetPassword);
router.post("/refresh-token", ctrl.refresh);
router.post("/logout", ctrl.logout);
router.post("/google-auth", ctrl.googleAuth);

module.exports = router;
