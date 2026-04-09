const router = require("express").Router();
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const HabitLog = require("../models/HabitLog");
const { requireAuth } = require("../middleware/auth");
const { validateStreak } = require("../utils/streak");

// Get profile
router.get("/profile", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("-__v -passwordHash -verificationToken -verificationExpires");
    await validateStreak(user);
    const userObj = user.toObject();
    // Add hasPassword flag without exposing the hash
    const fullUser = await User.findById(req.user._id).select("passwordHash");
    userObj.hasPassword = !!fullUser?.passwordHash;
    res.json(userObj);
  } catch (err) {
    next(err);
  }
});

// Leaderboard (top 50 users by XP) — no _id exposed
router.get("/leaderboard", requireAuth, async (req, res, next) => {
  try {
    const users = await User.find()
      .select("name avatar totalXP level currentStreak -_id")
      .sort({ totalXP: -1 })
      .limit(50);

    const leaderboard = users.map((u, i) => ({
      rank: i + 1,
      name: u.name,
      avatar: u.avatar,
      totalXP: u.totalXP,
      level: u.level,
      currentStreak: u.currentStreak,
      isYou: u.name === req.user.name && u.totalXP === req.user.totalXP,
    }));

    res.json(leaderboard);
  } catch (err) {
    next(err);
  }
});

// Analytics for current user
router.get("/analytics", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user._id;
    const Habit = require("../models/Habit");
    const HabitSession = require("../models/HabitSession");

    // Validate streak so it resets if user missed days
    const freshUser = await User.findById(userId);
    await validateStreak(freshUser);

    // ---- Last 7 days for weekly chart ----
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentLogs = await HabitLog.find({
      userId,
      completedAt: { $gte: sevenDaysAgo },
    }).sort({ completedAt: 1 });

    const dailyMap = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      dailyMap[key] = { date: key, xp: 0, minutes: 0, completions: 0 };
    }
    for (const log of recentLogs) {
      const key = log.completedAt.toISOString().slice(0, 10);
      if (dailyMap[key]) {
        dailyMap[key].xp += log.xpEarned;
        dailyMap[key].minutes += log.minutesCompleted;
        dailyMap[key].completions += 1;
      }
    }
    const weeklyData = Object.values(dailyMap);
    const weeklyXP = weeklyData.reduce((sum, d) => sum + d.xp, 0);
    const totalMinutes = weeklyData.reduce((sum, d) => sum + d.minutes, 0);

    // ---- Heatmap: last 35 days of completions ----
    const thirtyFiveDaysAgo = new Date();
    thirtyFiveDaysAgo.setDate(thirtyFiveDaysAgo.getDate() - 35);
    thirtyFiveDaysAgo.setHours(0, 0, 0, 0);

    const heatmapLogs = await HabitLog.find({
      userId,
      completedAt: { $gte: thirtyFiveDaysAgo },
    });

    const heatmap = [];
    for (let i = 34; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLogs = heatmapLogs.filter(
        (l) => l.completedAt.toISOString().slice(0, 10) === key
      );
      heatmap.push({
        date: key,
        count: dayLogs.length,
        xp: dayLogs.reduce((s, l) => s + l.xpEarned, 0),
      });
    }

    // ---- XP trend: last 30 days cumulative ----
    const xpTrend = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLogs = heatmapLogs.filter(
        (l) => l.completedAt.toISOString().slice(0, 10) === key
      );
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      xpTrend.push({
        date: label,
        xp: dayLogs.reduce((s, l) => s + l.xpEarned, 0),
      });
    }

    // ---- Total completions (all time) ----
    const totalCompletions = await HabitLog.countDocuments({ userId });

    // ---- Average minutes per session ----
    const allLogs = await HabitLog.find({ userId }).select("minutesCompleted");
    const avgMinutes =
      allLogs.length > 0
        ? allLogs.reduce((s, l) => s + l.minutesCompleted, 0) / allLogs.length
        : 0;

    // ---- Yesterday's completion rate ----
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const yesterdayLogs = await HabitLog.countDocuments({
      userId,
      completedAt: { $gte: yesterday, $lt: todayStart },
    });
    const totalHabits = await Habit.countDocuments({ userId });
    const completionRate =
      totalHabits > 0 ? Math.round((yesterdayLogs / totalHabits) * 100) : 0;

    // ---- Recent sessions (last 10 with habit names) ----
    const sessions = await HabitSession.find({ userId, endedAt: { $ne: null } })
      .sort({ endedAt: -1 })
      .limit(10)
      .lean();

    const habits = await Habit.find({ userId }).select("title").lean();
    const habitMap = {};
    for (const h of habits) {
      habitMap[h._id.toString()] = h.title;
    }

    const recentSessions = sessions.map((s) => ({
      date: new Date(s.endedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      habit: habitMap[s.habitId.toString()] || "Unknown",
      duration: `${s.minutesFocused}m`,
      xp: s.baseXP + (s.bonusXP || 0),
      quizScore:
        s.quizAttempted && s.quizTotal > 0
          ? Math.round((s.quizScore / s.quizTotal) * 100)
          : null,
    }));

    res.json({
      weeklyData,
      weeklyXP,
      totalMinutes,
      currentStreak: freshUser.currentStreak,
      longestStreak: freshUser.longestStreak,
      heatmap,
      xpTrend,
      totalCompletions,
      avgMinutes: Math.round(avgMinutes),
      completionRate,
      recentSessions,
    });
  } catch (err) {
    next(err);
  }
});

// Toggle email notifications
router.patch("/email-notifications", requireAuth, async (req, res, next) => {
  try {
    const { enabled } = req.body;
    if (typeof enabled !== "boolean") {
      return res.status(400).json({ message: "enabled must be a boolean" });
    }

    const user = await User.findById(req.user._id);
    user.emailNotifications = enabled;
    await user.save();

    // Send confirmation email if enabling
    if (enabled) {
      try {
        const nodemailer = require("nodemailer");
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_APP_PASSWORD,
          },
        });

        await transporter.sendMail({
          from: `"StreakForge" <${process.env.EMAIL_USER}>`,
          to: user.email,
          subject: "✅ Email Notifications Enabled — StreakForge",
          html: `
            <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:30px;background:#0a0f1e;color:white;border-radius:16px;">
              <h2 style="color:#13eccf;">⚡ StreakForge</h2>
              <p>Hey ${user.name},</p>
              <p>Email notifications are now <strong style="color:#13eccf;">enabled</strong> for your account.</p>
              <p>You'll receive:</p>
              <ul style="color:#94a3b8;">
                <li>Weekly progress reports</li>
                <li>Streak reminders when you're about to lose your streak</li>
                <li>Achievement unlock notifications</li>
              </ul>
              <p style="color:#708090;font-size:12px;margin-top:24px;">
                You can disable this anytime from your profile settings.
              </p>
            </div>
          `,
        });
      } catch (emailErr) {
        // Don't fail the toggle if email send fails
        console.error("Confirmation email failed:", emailErr.message);
      }
    }

    res.json({ emailNotifications: user.emailNotifications });
  } catch (err) {
    next(err);
  }
});

// Set or update password
router.post("/set-password", requireAuth, async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.passwordHash = await bcrypt.hash(password, 12);
    user.isVerified = true; // If setting password from profile, they're already logged in
    await user.save();

    res.json({ message: "Password updated successfully", hasPassword: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
