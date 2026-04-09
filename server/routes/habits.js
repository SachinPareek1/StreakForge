const router = require("express").Router();
const Habit = require("../models/Habit");
const { requireAuth } = require("../middleware/auth");
const { validateParamId } = require("../utils/validate");

const MAX_HABITS_PER_USER = 20;

// List user's habits
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const habits = await Habit.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(habits);
  } catch (err) {
    next(err);
  }
});

// Create a habit
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const { title, description, targetMinutes, scheduledTime, category, icon } = req.body;

    if (!title || typeof title !== "string" || title.trim().length === 0 || title.length > 100) {
      return res.status(400).json({ message: "Title is required (max 100 chars)" });
    }
    if (description && (typeof description !== "string" || description.length > 500)) {
      return res.status(400).json({ message: "Description too long (max 500 chars)" });
    }
    if (!targetMinutes || typeof targetMinutes !== "number" || targetMinutes < 1 || targetMinutes > 480) {
      return res.status(400).json({ message: "Target minutes must be 1-480" });
    }
    if (scheduledTime && !/^\d{2}:\d{2}$/.test(scheduledTime)) {
      return res.status(400).json({ message: "Scheduled time must be HH:mm format" });
    }
    if (category && (typeof category !== "string" || category.length > 50)) {
      return res.status(400).json({ message: "Category too long (max 50 chars)" });
    }
    if (icon && (typeof icon !== "string" || icon.length > 50)) {
      return res.status(400).json({ message: "Icon too long (max 50 chars)" });
    }

    // Enforce habit limit
    const habitCount = await Habit.countDocuments({ userId: req.user._id });
    if (habitCount >= MAX_HABITS_PER_USER) {
      return res.status(400).json({ message: `Maximum ${MAX_HABITS_PER_USER} habits allowed` });
    }

    const habit = await Habit.create({
      userId: req.user._id,
      title: title.trim(),
      description: (description || "").trim(),
      targetMinutes,
      scheduledTime: (scheduledTime || "").trim(),
      category: (category || "").trim(),
      icon: (icon || "").trim(),
    });

    res.status(201).json(habit);
  } catch (err) {
    next(err);
  }
});

// Update a habit
router.patch("/:id", requireAuth, validateParamId, async (req, res, next) => {
  try {
    const { title, description, targetMinutes, scheduledTime, category, icon } = req.body;
    const updates = {};

    if (title !== undefined) {
      if (typeof title !== "string" || title.trim().length === 0 || title.length > 100) {
        return res.status(400).json({ message: "Title is required (max 100 chars)" });
      }
      updates.title = title.trim();
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.length > 500) {
        return res.status(400).json({ message: "Description too long (max 500 chars)" });
      }
      updates.description = description.trim();
    }
    if (targetMinutes !== undefined) {
      if (typeof targetMinutes !== "number" || targetMinutes < 1 || targetMinutes > 480) {
        return res.status(400).json({ message: "Target minutes must be 1-480" });
      }
      updates.targetMinutes = targetMinutes;
    }
    if (scheduledTime !== undefined) {
      if (scheduledTime && !/^\d{2}:\d{2}$/.test(scheduledTime)) {
        return res.status(400).json({ message: "Scheduled time must be HH:mm format" });
      }
      updates.scheduledTime = (scheduledTime || "").trim();
    }
    if (category !== undefined) {
      if (typeof category !== "string" || category.length > 50) {
        return res.status(400).json({ message: "Category too long (max 50 chars)" });
      }
      updates.category = category.trim();
    }
    if (icon !== undefined) {
      if (typeof icon !== "string" || icon.length > 50) {
        return res.status(400).json({ message: "Icon too long (max 50 chars)" });
      }
      updates.icon = icon.trim();
    }

    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true }
    );
    if (!habit) return res.status(404).json({ message: "Habit not found" });
    res.json(habit);
  } catch (err) {
    next(err);
  }
});

// Delete a habit
router.delete("/:id", requireAuth, validateParamId, async (req, res, next) => {
  try {
    const habit = await Habit.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!habit) return res.status(404).json({ message: "Habit not found" });
    res.json({ message: "Deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
