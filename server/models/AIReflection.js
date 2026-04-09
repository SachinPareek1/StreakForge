const mongoose = require("mongoose");

const aiReflectionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  habitId: { type: mongoose.Schema.Types.ObjectId, ref: "Habit", index: true },
  question: { type: String, required: true },
  answer: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("AIReflection", aiReflectionSchema);
