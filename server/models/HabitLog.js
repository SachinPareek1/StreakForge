const mongoose = require("mongoose");

const habitLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  habitId: { type: mongoose.Schema.Types.ObjectId, ref: "Habit", required: true, index: true },
  minutesCompleted: { type: Number, required: true, min: 1, max: 1440 },
  xpEarned: { type: Number, required: true, default: 0 },
  completedAt: { type: Date, default: Date.now },
});

// Compound index for daily lookups
habitLogSchema.index({ userId: 1, completedAt: -1 });

module.exports = mongoose.model("HabitLog", habitLogSchema);
