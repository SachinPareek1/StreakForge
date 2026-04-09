const HabitLog = require("../models/HabitLog");

/**
 * Validate and fix the user's streak based on their last activity.
 * If the user's most recent log was before yesterday, reset streak to 0.
 */
async function validateStreak(user) {
  if (!user || user.currentStreak === 0) return false;

  const lastLog = await HabitLog.findOne({ userId: user._id })
    .sort({ completedAt: -1 })
    .lean();

  if (!lastLog) {
    user.currentStreak = 0;
    await user.save();
    return true;
  }

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);

  const lastLogDate = new Date(lastLog.completedAt);

  if (lastLogDate >= yesterdayStart) {
    return false; // Streak is valid
  }

  // Streak is broken
  user.currentStreak = 0;
  await user.save();
  return true;
}

/**
 * Update streak for a user after logging a habit.
 * Should be called AFTER creating the HabitLog entry.
 * Returns the updated streak values.
 */
async function updateStreak(user) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const yesterday = new Date(todayStart);
  yesterday.setDate(yesterday.getDate() - 1);

  // Check if user already had a log today before this one
  const todayLogCount = await HabitLog.countDocuments({
    userId: user._id,
    completedAt: { $gte: todayStart },
  });

  if (todayLogCount <= 1) {
    // First log today — check if streak continues from yesterday
    const yesterdayLog = await HabitLog.findOne({
      userId: user._id,
      completedAt: { $gte: yesterday, $lt: todayStart },
    });

    if (yesterdayLog) {
      user.currentStreak += 1;
    } else {
      user.currentStreak = 1;
    }

    if (user.currentStreak > user.longestStreak) {
      user.longestStreak = user.currentStreak;
    }
  }

  return {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
  };
}

module.exports = { validateStreak, updateStreak };
