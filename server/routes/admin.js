const router = require("express").Router();
const User = require("../models/User");
const HabitLog = require("../models/HabitLog");
const Habit = require("../models/Habit");
const { requireAdmin } = require("../middleware/auth");
const { calculateLevel } = require("../utils/xp");

// Get all users
router.get("/users", requireAdmin, async (req, res, next) => {
  try {
    const users = await User.find()
      .select("-__v")
      .sort({ totalXP: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// Adjust user XP
router.patch("/users/:userId/xp", requireAdmin, async (req, res, next) => {
  try {
    const { xp } = req.body;

    if (typeof xp !== "number" || xp < -10000 || xp > 10000) {
      return res.status(400).json({ message: "XP adjustment must be -10000 to 10000" });
    }

    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.totalXP = Math.max(0, user.totalXP + xp);
    user.level = calculateLevel(user.totalXP);
    await user.save();

    res.json(user);
  } catch (err) {
    next(err);
  }
});

// Reset user streak
router.post("/users/:userId/reset-streak", requireAdmin, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.currentStreak = 0;
    await user.save();

    res.json(user);
  } catch (err) {
    next(err);
  }
});

// Toggle user role (admin <-> user)
router.patch("/users/:userId/role", requireAdmin, async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["ADMIN", "USER"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'ADMIN' or 'USER'" });
    }

    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.role = role;
    await user.save();

    res.json(user);
  } catch (err) {
    next(err);
  }
});

// Admin analytics
router.get("/analytics", requireAdmin, async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const xpAgg = await User.aggregate([
      { $group: { _id: null, totalXP: { $sum: "$totalXP" }, avgStreak: { $avg: "$currentStreak" } } },
    ]);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const activeToday = await HabitLog.distinct("userId", {
      completedAt: { $gte: startOfDay },
    });

    // Daily active users for last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailyActive = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const dayUsers = await HabitLog.distinct("userId", {
        completedAt: { $gte: dayStart, $lt: dayEnd },
      });
      dailyActive.push({
        date: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
        users: dayUsers.length,
      });
    }

    res.json({
      totalUsers,
      totalXP: xpAgg[0]?.totalXP || 0,
      activeToday: activeToday.length,
      avgStreak: Math.round(xpAgg[0]?.avgStreak || 0),
      dailyActive,
    });
  } catch (err) {
    next(err);
  }
});

// Recent activity feed (last 20 logs across all users)
router.get("/recent-activity", requireAdmin, async (req, res, next) => {
  try {
    const logs = await HabitLog.find()
      .sort({ completedAt: -1 })
      .limit(20)
      .lean();

    // Get user info and habit titles
    const userIds = [...new Set(logs.map((l) => l.userId.toString()))];
    const habitIds = [...new Set(logs.map((l) => l.habitId.toString()))];

    const users = await User.find({ _id: { $in: userIds } }).select("name avatar").lean();
    const habits = await Habit.find({ _id: { $in: habitIds } }).select("title").lean();

    const userMap = {};
    for (const u of users) userMap[u._id.toString()] = u;
    const habitMap = {};
    for (const h of habits) habitMap[h._id.toString()] = h;

    const activity = logs.map((l) => ({
      _id: l._id,
      userName: userMap[l.userId.toString()]?.name || "Unknown",
      userAvatar: userMap[l.userId.toString()]?.avatar || null,
      habitTitle: habitMap[l.habitId.toString()]?.title || "Unknown",
      xpEarned: l.xpEarned,
      minutesCompleted: l.minutesCompleted,
      completedAt: l.completedAt,
    }));

    res.json(activity);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
