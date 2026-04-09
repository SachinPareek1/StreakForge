const mongoose = require("mongoose");

const achievementSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  key: { type: String, required: true, maxlength: 50 }, // e.g. "streak_7"
  title: { type: String, required: true, maxlength: 100 },
  description: { type: String, default: "", maxlength: 300 },
  icon: { type: String, default: "🏆", maxlength: 10 },
  xpReward: { type: Number, default: 0 },
  unlockedAt: { type: Date, default: Date.now },
});

// Prevent duplicate achievements per user
achievementSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("Achievement", achievementSchema);
