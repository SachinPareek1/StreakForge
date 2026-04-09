const Achievement = require("../models/Achievement");
const HabitLog = require("../models/HabitLog");
const HabitSession = require("../models/HabitSession");
const { calculateLevel } = require("./xp");

/**
 * All achievement definitions.
 * Each has a `key`, display info, and a `check` function that returns true if earned.
 */
const ACHIEVEMENTS = [
  // ─── Streak Achievements ───
  {
    key: "streak_3",
    title: "Getting Started",
    description: "Maintain a 3-day streak",
    icon: "🔥",
    xpReward: 25,
    check: (ctx) => ctx.user.currentStreak >= 3,
  },
  {
    key: "streak_7",
    title: "Week Warrior",
    description: "Maintain a 7-day streak",
    icon: "⚡",
    xpReward: 50,
    check: (ctx) => ctx.user.currentStreak >= 7,
  },
  {
    key: "streak_14",
    title: "Fortnight Focus",
    description: "Maintain a 14-day streak",
    icon: "💪",
    xpReward: 100,
    check: (ctx) => ctx.user.currentStreak >= 14,
  },
  {
    key: "streak_30",
    title: "Monthly Master",
    description: "Maintain a 30-day streak",
    icon: "🏆",
    xpReward: 200,
    check: (ctx) => ctx.user.currentStreak >= 30,
  },
  {
    key: "streak_100",
    title: "Century Legend",
    description: "Maintain a 100-day streak",
    icon: "👑",
    xpReward: 500,
    check: (ctx) => ctx.user.currentStreak >= 100,
  },

  // ─── XP Achievements ───
  {
    key: "xp_100",
    title: "First Steps",
    description: "Earn 100 total XP",
    icon: "⭐",
    xpReward: 10,
    check: (ctx) => ctx.user.totalXP >= 100,
  },
  {
    key: "xp_500",
    title: "Rising Star",
    description: "Earn 500 total XP",
    icon: "🌟",
    xpReward: 30,
    check: (ctx) => ctx.user.totalXP >= 500,
  },
  {
    key: "xp_1000",
    title: "XP Millionaire",
    description: "Earn 1,000 total XP",
    icon: "💎",
    xpReward: 50,
    check: (ctx) => ctx.user.totalXP >= 1000,
  },
  {
    key: "xp_5000",
    title: "Grand Master",
    description: "Earn 5,000 total XP",
    icon: "🎯",
    xpReward: 100,
    check: (ctx) => ctx.user.totalXP >= 5000,
  },

  // ─── Level Achievements ───
  {
    key: "level_5",
    title: "Level 5",
    description: "Reach level 5",
    icon: "📈",
    xpReward: 25,
    check: (ctx) => ctx.user.level >= 5,
  },
  {
    key: "level_10",
    title: "Double Digits",
    description: "Reach level 10",
    icon: "🚀",
    xpReward: 50,
    check: (ctx) => ctx.user.level >= 10,
  },

  // ─── Session Achievements ───
  {
    key: "first_session",
    title: "First Focus",
    description: "Complete your first focus session",
    icon: "🎬",
    xpReward: 10,
    check: async (ctx) => {
      const count = await HabitSession.countDocuments({ userId: ctx.user._id, endedAt: { $ne: null } });
      return count >= 1;
    },
  },
  {
    key: "sessions_10",
    title: "Focused Ten",
    description: "Complete 10 focus sessions",
    icon: "🔟",
    xpReward: 30,
    check: async (ctx) => {
      const count = await HabitSession.countDocuments({ userId: ctx.user._id, endedAt: { $ne: null } });
      return count >= 10;
    },
  },
  {
    key: "sessions_50",
    title: "Half Century",
    description: "Complete 50 focus sessions",
    icon: "🏅",
    xpReward: 75,
    check: async (ctx) => {
      const count = await HabitSession.countDocuments({ userId: ctx.user._id, endedAt: { $ne: null } });
      return count >= 50;
    },
  },

  // ─── Quiz Achievements ───
  {
    key: "quiz_ace",
    title: "Quiz Ace",
    description: "Score 100% on a quiz",
    icon: "🧠",
    xpReward: 30,
    check: async (ctx) => {
      const session = await HabitSession.findOne({
        userId: ctx.user._id,
        quizAttempted: true,
        $expr: { $eq: ["$quizScore", "$quizTotal"] },
        quizTotal: { $gt: 0 },
      });
      return !!session;
    },
  },

  // ─── Time-based Achievements ───
  {
    key: "night_owl",
    title: "Night Owl",
    description: "Complete a session after 10 PM",
    icon: "🦉",
    xpReward: 15,
    check: async (ctx) => {
      const session = await HabitSession.findOne({
        userId: ctx.user._id,
        endedAt: { $ne: null },
      }).sort({ endedAt: -1 });
      if (!session) return false;
      return new Date(session.endedAt).getHours() >= 22;
    },
  },
  {
    key: "early_bird",
    title: "Early Bird",
    description: "Complete a session before 7 AM",
    icon: "🐦",
    xpReward: 15,
    check: async (ctx) => {
      const session = await HabitSession.findOne({
        userId: ctx.user._id,
        endedAt: { $ne: null },
      }).sort({ endedAt: -1 });
      if (!session) return false;
      return new Date(session.endedAt).getHours() < 7;
    },
  },

  // ─── Habit Count Achievements ───
  {
    key: "habits_5",
    title: "Multi-Tasker",
    description: "Create 5 habits",
    icon: "📋",
    xpReward: 20,
    check: async (ctx) => {
      const Habit = require("../models/Habit");
      const count = await Habit.countDocuments({ userId: ctx.user._id });
      return count >= 5;
    },
  },
];

/**
 * Check all achievements for a user and award any newly unlocked ones.
 * Returns an array of newly unlocked achievements.
 */
async function checkAchievements(user) {
  const existing = await Achievement.find({ userId: user._id }).select("key").lean();
  const existingKeys = new Set(existing.map((a) => a.key));

  const newlyUnlocked = [];
  const ctx = { user };

  for (const ach of ACHIEVEMENTS) {
    if (existingKeys.has(ach.key)) continue; // Already has this achievement

    try {
      const earned = await ach.check(ctx);
      if (earned) {
        await Achievement.create({
          userId: user._id,
          key: ach.key,
          title: ach.title,
          description: ach.description,
          icon: ach.icon,
          xpReward: ach.xpReward,
        });

        // Award XP for the achievement
        if (ach.xpReward > 0) {
          user.totalXP += ach.xpReward;
          user.level = calculateLevel(user.totalXP);
        }

        newlyUnlocked.push({
          key: ach.key,
          title: ach.title,
          description: ach.description,
          icon: ach.icon,
          xpReward: ach.xpReward,
        });
      }
    } catch (err) {
      // Skip failed checks silently
    }
  }

  if (newlyUnlocked.length > 0) {
    await user.save();
  }

  return newlyUnlocked;
}

/**
 * Get all achievements for a user (both unlocked and locked).
 */
async function getAllAchievements(userId) {
  const unlocked = await Achievement.find({ userId }).lean();
  const unlockedKeys = new Set(unlocked.map((a) => a.key));

  return ACHIEVEMENTS.map((ach) => ({
    key: ach.key,
    title: ach.title,
    description: ach.description,
    icon: ach.icon,
    xpReward: ach.xpReward,
    unlocked: unlockedKeys.has(ach.key),
    unlockedAt: unlocked.find((u) => u.key === ach.key)?.unlockedAt || null,
  }));
}

module.exports = { checkAchievements, getAllAchievements, ACHIEVEMENTS };
