const router = require("express").Router();
const HabitLog = require("../models/HabitLog");
const Habit = require("../models/Habit");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const { calculateXP, calculateLevel } = require("../utils/xp");
const { validateStreak, updateStreak } = require("../utils/streak");
const { isValidObjectId } = require("../utils/validate");
const { checkAchievements } = require("../utils/achievements");

// Get today's logs
router.get("/today", requireAuth, async (req, res, next) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedAt: { $gte: startOfDay },
    }).sort({ completedAt: -1 });

    res.json(logs);
  } catch (err) {
    next(err);
  }
});

// Complete a habit (log it)
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const { habitId, minutesCompleted } = req.body;

    if (!habitId || !isValidObjectId(habitId)) {
      return res.status(400).json({ message: "Valid Habit ID required" });
    }
    if (!minutesCompleted || typeof minutesCompleted !== "number" || minutesCompleted < 1 || minutesCompleted > 1440) {
      return res.status(400).json({ message: "Minutes must be 1-1440" });
    }

    // Verify habit belongs to user
    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) return res.status(404).json({ message: "Habit not found" });

    // Check if already logged today for this habit
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const existing = await HabitLog.findOne({
      userId: req.user._id,
      habitId,
      completedAt: { $gte: startOfDay },
    });
    if (existing) {
      return res.status(409).json({ message: "Already completed today" });
    }

    // Validate streak first (resets if user missed days)
    const user = await User.findById(req.user._id);
    await validateStreak(user);

    // Calculate XP server-side
    const xpEarned = calculateXP(minutesCompleted, user.currentStreak);

    // Create log
    const log = await HabitLog.create({
      userId: req.user._id,
      habitId,
      minutesCompleted,
      xpEarned,
    });

    // Update streak using shared utility
    await updateStreak(user);

    // Update user XP
    user.totalXP += xpEarned;
    user.level = calculateLevel(user.totalXP);
    await user.save();

    // Check for new achievements
    const newAchievements = await checkAchievements(user);

    res.status(201).json({ ...log.toObject(), newAchievements });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
