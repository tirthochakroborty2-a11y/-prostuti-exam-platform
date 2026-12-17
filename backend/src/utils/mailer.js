const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendOtpEmail(to, otp, purpose = "verify") {
  const subject =
    purpose === "reset"
      ? "পাসওয়ার্ড রিসেট OTP — Prostuti"
      : "ইমেইল ভেরিফাই OTP — Prostuti";

  const intro =
    purpose === "reset"
      ? "আপনার পাসওয়ার্ড রিসেট করার জন্য নিচের OTP কোডটি ব্যবহার করুন।"
      : "আপনার ইমেইল ভেরিফাই করার জন্য নিচের OTP কোডটি ব্যবহার করুন।";

  const html = `
  <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border-radius: 16px; background: #F5F7FF;">
    <div style="text-align: center; margin-bottom: 16px;">
      <div style="display: inline-block; background: #4F46E5; color: white; padding: 12px 18px; border-radius: 14px; font-weight: bold; font-size: 22px;">E</div>
    </div>
    <h2 style="color: #172033; text-align: center; margin: 0 0 8px;">Prostuti</h2>
    <p style="color: #64748B; text-align: center; font-size: 14px; margin: 0 0 20px;">${intro}</p>
    <div style="background: #FFFFFF; padding: 24px; border-radius: 16px; text-align: center;">
      <div style="font-size: 36px; font-weight: bold; color: #4F46E5; letter-spacing: 10px;">${otp}</div>
    </div>
    <p style="color: #64748B; font-size: 12px; text-align: center; margin-top: 20px;">
      OTP ৫ মিনিট পর্যন্ত বৈধ। কারো সাথে শেয়ার করবেন না।
    </p>
  </div>
  `;

  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log(`⚠️ SMTP not configured. OTP for ${to}: ${otp}`);
      return { skipped: true };
    }
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error("Email send error:", err.message);
    console.log(`⚠️ OTP for ${to}: ${otp}`);
    return { error: err.message };
  }
}

module.exports = { sendOtpEmail };
