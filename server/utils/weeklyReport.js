/**
 * Weekly Email Report Generator
 * 
 * To enable email reports, install nodemailer:
 *   cd server && npm install nodemailer
 * 
 * And set these env vars:
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587
 *   SMTP_USER=your-email@gmail.com
 *   SMTP_PASS=your-app-password
 *   EMAIL_FROM=StreakForge <noreply@streakforge.app>
 */

const User = require("../models/User");
const HabitLog = require("../models/HabitLog");
const Habit = require("../models/Habit");

/**
 * Generate weekly summary data for a user.
 */
async function generateWeeklySummary(userId) {
  const user = await User.findById(userId);
  if (!user) return null;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  // This week's stats
  const thisWeekLogs = await HabitLog.find({
    userId,
    completedAt: { $gte: sevenDaysAgo },
  });

  // Last week's stats (for comparison)
  const lastWeekLogs = await HabitLog.find({
    userId,
    completedAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo },
  });

  const habits = await Habit.find({ userId });

  const thisWeekXP = thisWeekLogs.reduce((s, l) => s + l.xpEarned, 0);
  const lastWeekXP = lastWeekLogs.reduce((s, l) => s + l.xpEarned, 0);
  const thisWeekMinutes = thisWeekLogs.reduce((s, l) => s + l.minutesCompleted, 0);
  const lastWeekMinutes = lastWeekLogs.reduce((s, l) => s + l.minutesCompleted, 0);

  // Days active this week
  const activeDays = new Set(thisWeekLogs.map((l) =>
    l.completedAt.toISOString().slice(0, 10)
  )).size;

  return {
    user: {
      name: user.name,
      email: user.email,
      level: user.level,
      totalXP: user.totalXP,
      currentStreak: user.currentStreak,
    },
    thisWeek: {
      xp: thisWeekXP,
      minutes: thisWeekMinutes,
      completions: thisWeekLogs.length,
      activeDays,
    },
    lastWeek: {
      xp: lastWeekXP,
      minutes: lastWeekMinutes,
      completions: lastWeekLogs.length,
    },
    comparison: {
      xpChange: lastWeekXP > 0 ? Math.round(((thisWeekXP - lastWeekXP) / lastWeekXP) * 100) : 100,
      minutesChange: lastWeekMinutes > 0 ? Math.round(((thisWeekMinutes - lastWeekMinutes) / lastWeekMinutes) * 100) : 100,
    },
    totalHabits: habits.length,
  };
}

/**
 * Generate HTML email content for weekly report.
 */
function generateEmailHTML(summary) {
  const { user, thisWeek, comparison } = summary;
  const xpTrend = comparison.xpChange >= 0 ? "📈" : "📉";
  const minutesTrend = comparison.minutesChange >= 0 ? "📈" : "📉";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>StreakForge Weekly Report</title>
</head>
<body style="margin:0;padding:0;background:#0a0f1e;font-family:'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
    <!-- Header -->
    <div style="text-align:center;padding:30px;background:linear-gradient(135deg,#13eccf20,#3b82f620);border-radius:16px;margin-bottom:24px;">
      <h1 style="color:#13eccf;font-size:28px;margin:0;">⚡ StreakForge</h1>
      <p style="color:#708090;font-size:14px;margin:8px 0 0;">Weekly Progress Report</p>
    </div>

    <!-- Greeting -->
    <div style="padding:20px;background:#0e1529;border-radius:12px;margin-bottom:16px;">
      <h2 style="color:#fff;font-size:20px;margin:0 0 8px;">Hey ${user.name} 👋</h2>
      <p style="color:#708090;font-size:14px;margin:0;">
        Here's how your week went. Level ${user.level} • ${user.currentStreak}-day streak 🔥
      </p>
    </div>

    <!-- Stats Grid -->
    <div style="display:flex;gap:12px;margin-bottom:16px;">
      <div style="flex:1;padding:20px;background:#0e1529;border-radius:12px;text-align:center;">
        <div style="color:#13eccf;font-size:28px;font-weight:bold;">${thisWeek.xp}</div>
        <div style="color:#708090;font-size:12px;">XP Earned ${xpTrend} ${comparison.xpChange > 0 ? "+" : ""}${comparison.xpChange}%</div>
      </div>
      <div style="flex:1;padding:20px;background:#0e1529;border-radius:12px;text-align:center;">
        <div style="color:#3b82f6;font-size:28px;font-weight:bold;">${thisWeek.minutes}m</div>
        <div style="color:#708090;font-size:12px;">Focus Time ${minutesTrend} ${comparison.minutesChange > 0 ? "+" : ""}${comparison.minutesChange}%</div>
      </div>
    </div>

    <div style="display:flex;gap:12px;margin-bottom:24px;">
      <div style="flex:1;padding:20px;background:#0e1529;border-radius:12px;text-align:center;">
        <div style="color:#f59e0b;font-size:28px;font-weight:bold;">${thisWeek.completions}</div>
        <div style="color:#708090;font-size:12px;">Habits Completed</div>
      </div>
      <div style="flex:1;padding:20px;background:#0e1529;border-radius:12px;text-align:center;">
        <div style="color:#10b981;font-size:28px;font-weight:bold;">${thisWeek.activeDays}/7</div>
        <div style="color:#708090;font-size:12px;">Days Active</div>
      </div>
    </div>

    <!-- CTA -->
    <div style="text-align:center;padding:24px;">
      <a href="${process.env.CLIENT_URL || "https://streak-forge.vercel.app"}" 
         style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#13eccf,#3b82f6);color:#0a0f1e;font-weight:bold;text-decoration:none;border-radius:12px;font-size:16px;">
        Continue Your Streak →
      </a>
    </div>

    <!-- Footer -->
    <div style="text-align:center;padding:16px;color:#708090;font-size:12px;">
      <p>StreakForge — Build habits that stick</p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Send weekly reports to all users.
 * Call this from a cron job (e.g., every Sunday at 9 AM).
 *
 * Usage (add to index.js if you want to enable):
 *   const cron = require("node-cron");
 *   const { sendWeeklyReports } = require("./utils/weeklyReport");
 *   cron.schedule("0 9 * * 0", () => sendWeeklyReports());
 */
async function sendWeeklyReports() {
  try {
    const nodemailer = require("nodemailer");

    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
      console.log("Weekly reports: SMTP not configured, skipping.");
      return;
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const users = await User.find().select("_id email name");

    for (const user of users) {
      try {
        const summary = await generateWeeklySummary(user._id);
        if (!summary || summary.thisWeek.completions === 0) continue; // Skip inactive users

        const html = generateEmailHTML(summary);
        await transporter.sendMail({
          from: process.env.EMAIL_FROM || "StreakForge <noreply@streakforge.app>",
          to: user.email,
          subject: `⚡ Your Weekly StreakForge Report — ${summary.thisWeek.xp} XP earned!`,
          html,
        });
      } catch (err) {
        console.error(`Failed to send weekly report to ${user.email}:`, err.message);
      }
    }

    console.log("Weekly reports sent successfully.");
  } catch (err) {
    console.error("Weekly report batch error:", err.message);
  }
}

module.exports = { generateWeeklySummary, generateEmailHTML, sendWeeklyReports };
