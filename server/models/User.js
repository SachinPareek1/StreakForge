const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    avatar: { type: String, default: "" },
    role: { type: String, enum: ["ADMIN", "USER"], default: "USER" },
    totalXP: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    emailNotifications: { type: Boolean, default: false },

    // Auth fields
    googleId: { type: String, default: null },
    passwordHash: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String, default: null },
    verificationExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

// Recalculate level from XP
userSchema.methods.recalcLevel = function () {
  // Level formula: level = floor(sqrt(totalXP / 100)) + 1
  this.level = Math.floor(Math.sqrt(this.totalXP / 100)) + 1;
};

module.exports = mongoose.model("User", userSchema);
