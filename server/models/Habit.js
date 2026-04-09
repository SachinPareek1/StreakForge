const mongoose = require("mongoose");

const habitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    targetMinutes: { type: Number, required: true, min: 1, max: 480 },
    scheduledTime: { type: String, default: "", trim: true, match: /^(\d{2}:\d{2})?$/ },
    category: {
      type: String,
      default: "General",
      trim: true,
      maxlength: 50,
      enum: ["General", "Health", "Study", "Work", "Creative", "Fitness", "Mindfulness", "Social", "Productivity", "Finance", "Learning", "Other"],
    },
    icon: { type: String, default: "", trim: true, maxlength: 50 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Habit", habitSchema);
