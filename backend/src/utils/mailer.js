const { Resend } = require("resend");

let resend = null;

function getResend() {
  if (!resend) {
    if (!process.env.RESEND_API_KEY) {
      console.warn("⚠️ RESEND_API_KEY missing in .env");
      return null;
    }
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

async function sendOtpEmail(to, otp, purpose = "verify") {
  const subject =
    purpose === "reset"
      ? "পাসওয়ার্ড রিসেট কোড — Prostuti"
      : "ইমেইল ভেরিফিকেশন কোড — Prostuti";

  const introText =
    purpose === "reset"
      ? "আপনার পাসওয়ার্ড রিসেট করার জন্য নিচের কোডটি ব্যবহার করুন।"
      : "আপনার ইমেইল ভেরিফাই করার জন্য নিচের কোডটি ব্যবহার করুন।";

  const text = `Prostuti
${introText}

আপনার কোড: ${otp}

কোডটি ৫ মিনিট পর্যন্ত বৈধ।
কারো সাথে শেয়ার করবেন না।

---
এই ইমেইলটি স্বয়ংক্রিয়ভাবে পাঠানো হয়েছে।`;

  const html = `
  <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border-radius: 16px; background: #F5F7FF;">
    <div style="text-align: center; margin-bottom: 16px;">
      <div style="display: inline-block; background: #4F46E5; color: white; padding: 12px 18px; border-radius: 14px; font-weight: bold; font-size: 22px;">P</div>
    </div>
    <h2 style="color: #172033; text-align: center; margin: 0 0 8px;">Prostuti</h2>
    <p style="color: #64748B; text-align: center; font-size: 14px; margin: 0 0 20px;">${introText}</p>
    <div style="background: #FFFFFF; padding: 24px; border-radius: 16px; text-align: center;">
      <div style="font-size: 36px; font-weight: bold; color: #4F46E5; letter-spacing: 10px;">${otp}</div>
    </div>
    <p style="color: #64748B; font-size: 12px; text-align: center; margin-top: 20px;">
      কোডটি ৫ মিনিট পর্যন্ত বৈধ। কারো সাথে শেয়ার করবেন না।
    </p>
  </div>
  `;

  try {
    if (!process.env.RESEND_API_KEY) {
      console.log(`⚠️ Resend not configured. OTP for ${to}: ${otp}`);
      return { skipped: true };
    }

    const resendClient = getResend();
    if (!resendClient) {
      console.log(`⚠️ Resend client missing. OTP for ${to}: ${otp}`);
      return { skipped: true };
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
    const fromName = process.env.RESEND_FROM_NAME || "Prostuti";

    const result = await resendClient.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject,
      text,
      html,
    });

    if (result.error) {
      console.error("Resend error:", result.error);
      console.log(`⚠️ OTP for ${to}: ${otp}`);
      return { error: result.error.message };
    }

    console.log(`✅ Email sent via Resend to ${to} (ID: ${result.data?.id})`);
    return { sent: true, id: result.data?.id };
  } catch (err) {
    console.error("Email send error:", err.message);
    console.log(`⚠️ OTP for ${to}: ${otp}`);
    return { error: err.message };
  }
}

module.exports = { sendOtpEmail };
