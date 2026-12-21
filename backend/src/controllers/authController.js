const Joi = require("joi");
const { success, error } = require("../utils/response");
const service = require("../services/authService");
const {
  registerSchema,
  loginSchema,
  forgotSchema,
  verifyOtpSchema,
  resetPasswordSchema,
  refreshSchema,
} = require("../validators/auth");

function validate(schema, body) {
  const { value, error: err } = schema.validate(body, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (err) {
    const errors = err.details.map((d) => ({
      field: d.path.join("."),
      message: d.message,
    }));
    const e = new Error("Validation failed");
    e.status = 400;
    e.errors = errors;
    throw e;
  }
  return value;
}

async function register(req, res, next) {
  try {
    const data = validate(registerSchema, req.body);
    const result = await service.registerUser(data, req);
    return success(res, result, result.message, 201);
  } catch (e) { next(e); }
}

async function login(req, res, next) {
  try {
    const data = validate(loginSchema, req.body);
    const result = await service.loginUser(data, req);
    return success(res, result, "লগইন সফল");
  } catch (e) { next(e); }
}

async function forgotPassword(req, res, next) {
  try {
    const data = validate(forgotSchema, req.body);
    const result = await service.forgotPassword(data);
    return success(res, result, result.message);
  } catch (e) { next(e); }
}

async function verifyOtp(req, res, next) {
  try {
    const data = validate(verifyOtpSchema, req.body);
    const result = await service.verifyOtpAndIssue(data, req);
    return success(res, result, "OTP যাচাই সফল");
  } catch (e) { next(e); }
}

async function resetPassword(req, res, next) {
  try {
    const data = validate(resetPasswordSchema, req.body);
    const result = await service.resetPassword(data);
    return success(res, result, result.message);
  } catch (e) { next(e); }
}

async function refresh(req, res, next) {
  try {
    const data = validate(refreshSchema, req.body);
    const result = await service.refreshSession(data, req);
    return success(res, result, "Token refresh সফল");
  } catch (e) { next(e); }
}

async function logout(req, res, next) {
  try {
    const result = await service.logout(req.body || {});
    return success(res, result, result.message);
  } catch (e) { next(e); }
}


async function googleAuth(req, res, next) {
  try {
    const result = await service.googleAuth(req.body, req);
    return success(res, result, "Google লগইন সফল");
  } catch (e) { next(e); }
}

module.exports = {
  register, login, forgotPassword, verifyOtp,
  resetPassword, refresh, logout,
  googleAuth,
};
