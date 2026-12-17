const crypto = require("crypto");

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function hashOtp(otp) {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

function verifyOtp(otp, hash) {
  return hashOtp(otp) === hash;
}

module.exports = { generateOtp, hashOtp, verifyOtp };
