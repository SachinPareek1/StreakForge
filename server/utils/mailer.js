const nodemailer = require("nodemailer");
const dns = require("dns");
const { promisify } = require("util");

const resolve4 = promisify(dns.resolve4);

/**
 * Create a transporter by first resolving smtp.gmail.com to a raw IPv4 address.
 * This completely bypasses IPv6 — Nodemailer gets a numeric IP, no DNS involved.
 */
let _cachedTransporter = null;
let _cachedAt = 0;

async function getTransporter() {
  // Cache transporter for 5 minutes
  if (_cachedTransporter && Date.now() - _cachedAt < 5 * 60 * 1000) {
    return _cachedTransporter;
  }

  let host = "smtp.gmail.com";
  try {
    const ipv4Addresses = await resolve4("smtp.gmail.com");
    if (ipv4Addresses && ipv4Addresses.length > 0) {
      host = ipv4Addresses[0]; // Use raw IPv4 like "142.250.4.108"
      console.log(`[Mailer] Resolved smtp.gmail.com -> ${host} (IPv4)`);
    }
  } catch (e) {
    console.warn("[Mailer] IPv4 DNS resolve failed, falling back to hostname:", e.message);
  }

  _cachedTransporter = nodemailer.createTransport({
    host,
    port: 465,
    secure: true,
    tls: {
      servername: "smtp.gmail.com", // Required: TLS cert validates against this, not the raw IP
      rejectUnauthorized: true,
    },
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD ? process.env.EMAIL_APP_PASSWORD.replace(/\s+/g, '') : '',
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 15000,
  });

  _cachedAt = Date.now();
  return _cachedTransporter;
}

/**
 * Send a 6-digit OTP verification email with modern branding.
 */
async function sendVerificationOTP(email, name, otp) {
  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#0a0f1e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a0f1e;padding:40px 16px;">
<tr><td align="center">
<table width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#111827;border-radius:16px;border:1px solid rgba(45,212,191,0.12);overflow:hidden;">

<!-- Top accent bar -->
<tr><td style="height:3px;background:linear-gradient(90deg,#2dd4bf,#059669,#2dd4bf);"></td></tr>

<!-- Logo + Brand -->
<tr><td align="center" style="padding:32px 32px 16px;">
<table cellspacing="0" cellpadding="0"><tr>
<td style="width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#2dd4bf,#059669);text-align:center;vertical-align:middle;font-size:22px;">⚡</td>
<td style="padding-left:12px;font-size:20px;font-weight:800;letter-spacing:-0.5px;">
<span style="color:#2dd4bf;">Streak</span><span style="color:#ffffff;">Forge</span>
</td>
</tr></table>
</td></tr>

<!-- Heading -->
<tr><td style="padding:8px 32px 4px;text-align:center;">
<p style="margin:0;font-size:18px;font-weight:700;color:#ffffff;">Verify Your Email</p>
</td></tr>

<!-- Greeting -->
<tr><td style="padding:8px 32px 20px;text-align:center;">
<p style="margin:0;font-size:14px;color:#94a3b8;line-height:20px;">
Hey <span style="color:#ffffff;font-weight:600;">${name}</span>, use the code below to verify your account.
</p>
</td></tr>

<!-- OTP Code -->
<tr><td align="center" style="padding:0 32px 24px;">
<table cellspacing="0" cellpadding="0" style="background-color:#1e293b;border-radius:12px;border:1px solid rgba(45,212,191,0.15);">
<tr><td style="padding:16px 40px;">
<p style="margin:0;font-size:36px;font-weight:800;letter-spacing:10px;color:#2dd4bf;font-family:monospace;text-align:center;">${otp}</p>
</td></tr>
</table>
</td></tr>

<!-- Timer note -->
<tr><td style="padding:0 32px 24px;text-align:center;">
<p style="margin:0;font-size:11px;color:#64748b;line-height:16px;">
This code expires in <span style="color:#f59e0b;font-weight:600;">10 minutes</span>. Do not share it with anyone.
</p>
</td></tr>

<!-- Divider -->
<tr><td style="padding:0 32px;">
<table width="100%" cellspacing="0" cellpadding="0"><tr><td style="height:1px;background-color:rgba(255,255,255,0.06);"></td></tr></table>
</td></tr>

<!-- Features row -->
<tr><td style="padding:20px 32px;">
<table width="100%" cellspacing="0" cellpadding="0"><tr>
<td width="33%" align="center" style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px;">🔥 Streaks</td>
<td width="33%" align="center" style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px;">🤖 AI Coach</td>
<td width="33%" align="center" style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px;">🏆 XP System</td>
</tr></table>
</td></tr>

<!-- Footer -->
<tr><td style="padding:16px 32px 24px;text-align:center;">
<p style="margin:0;font-size:10px;color:#475569;line-height:14px;">
If you didn't request this code, ignore this email.<br>
&copy; ${year} StreakForge &middot; Forge your habits. Level up your life.
</p>
</td></tr>

<!-- Bottom accent -->
<tr><td style="height:3px;background:linear-gradient(90deg,#6366f1,#8b5cf6,#6366f1);"></td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  const t = await getTransporter();
  await t.sendMail({
    from: `"StreakForge" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${otp} — Your StreakForge verification code`,
    html,
  });
}

/**
 * Send OTP for password change verification.
 */
async function sendPasswordOTP(email, name, otp) {
  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#0a0f1e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a0f1e;padding:40px 16px;">
<tr><td align="center">
<table width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#111827;border-radius:16px;border:1px solid rgba(45,212,191,0.12);overflow:hidden;">

<tr><td style="height:3px;background:linear-gradient(90deg,#2dd4bf,#059669,#2dd4bf);"></td></tr>

<tr><td align="center" style="padding:32px 32px 16px;">
<table cellspacing="0" cellpadding="0"><tr>
<td style="width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#2dd4bf,#059669);text-align:center;vertical-align:middle;font-size:22px;">⚡</td>
<td style="padding-left:12px;font-size:20px;font-weight:800;letter-spacing:-0.5px;">
<span style="color:#2dd4bf;">Streak</span><span style="color:#ffffff;">Forge</span>
</td>
</tr></table>
</td></tr>

<tr><td style="padding:8px 32px 4px;text-align:center;">
<p style="margin:0;font-size:18px;font-weight:700;color:#ffffff;">Password Change Request</p>
</td></tr>

<tr><td style="padding:8px 32px 20px;text-align:center;">
<p style="margin:0;font-size:14px;color:#94a3b8;line-height:20px;">
Hey <span style="color:#ffffff;font-weight:600;">${name}</span>, use this code to verify your password change.
</p>
</td></tr>

<tr><td align="center" style="padding:0 32px 24px;">
<table cellspacing="0" cellpadding="0" style="background-color:#1e293b;border-radius:12px;border:1px solid rgba(45,212,191,0.15);">
<tr><td style="padding:16px 40px;">
<p style="margin:0;font-size:36px;font-weight:800;letter-spacing:10px;color:#2dd4bf;font-family:monospace;text-align:center;">${otp}</p>
</td></tr>
</table>
</td></tr>

<tr><td style="padding:0 32px 24px;text-align:center;">
<p style="margin:0;font-size:11px;color:#64748b;line-height:16px;">
This code expires in <span style="color:#f59e0b;font-weight:600;">10 minutes</span>. Do not share it with anyone.
</p>
</td></tr>

<tr><td style="padding:16px 32px 24px;text-align:center;">
<p style="margin:0;font-size:10px;color:#475569;line-height:14px;">
If you didn't request this, ignore this email.<br>
&copy; ${year} StreakForge
</p>
</td></tr>

<tr><td style="height:3px;background:linear-gradient(90deg,#6366f1,#8b5cf6,#6366f1);"></td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  const t = await getTransporter();
  await t.sendMail({
    from: `"StreakForge" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${otp} — StreakForge password verification`,
    html,
  });
}

module.exports = { sendVerificationOTP, sendPasswordOTP };
