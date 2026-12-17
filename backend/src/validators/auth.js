const Joi = require("joi");

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string()
    .min(8)
    .max(100)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .required()
    .messages({
      "string.pattern.base":
        "পাসওয়ার্ডে ছোট-বড় হাতের অক্ষর ও একটি সংখ্যা থাকতে হবে",
    }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
});

const forgotSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
});

const verifyOtpSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  otp: Joi.string().length(6).pattern(/^\d+$/).required(),
  purpose: Joi.string().valid("verify", "reset").default("verify"),
});

const resetPasswordSchema = Joi.object({
  reset_token: Joi.string().required(),
  password: Joi.string()
    .min(8)
    .max(100)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .required()
    .messages({
      "string.pattern.base":
        "পাসওয়ার্ডে ছোট-বড় হাতের অক্ষর ও একটি সংখ্যা থাকতে হবে",
    }),
});

const refreshSchema = Joi.object({
  refresh_token: Joi.string().required(),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotSchema,
  verifyOtpSchema,
  resetPasswordSchema,
  refreshSchema,
};
