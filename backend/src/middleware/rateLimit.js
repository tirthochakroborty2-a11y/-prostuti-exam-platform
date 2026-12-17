const rateLimit = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: "অনেক বেশি চেষ্টা — ১৫ মিনিট পর আবার চেষ্টা করুন।",
    errors: [],
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: "অনেক বেশি OTP চেষ্টা — কিছুক্ষণ পর আবার চেষ্টা করুন।",
    errors: [],
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter, otpLimiter };
