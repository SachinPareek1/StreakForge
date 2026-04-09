const mongoose = require("mongoose");

const habitSessionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    habitId: { type: mongoose.Schema.Types.ObjectId, ref: "Habit", required: true },
    declaredGoal: { type: String, required: true, maxlength: 500 },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    minutesFocused: { type: Number, default: 0 },
    baseXP: { type: Number, default: 0 },
    quizAttempted: { type: Boolean, default: false },
    quizScore: { type: Number, default: 0 },
    quizTotal: { type: Number, default: 0 },
    bonusXP: { type: Number, default: 0 },
    quizQuestions: { type: Array, default: [] }, // Stored for server-side answer verification
    createdAt: { type: Date, default: Date.now },
});

habitSessionSchema.index({ userId: 1, habitId: 1, createdAt: -1 });

module.exports = mongoose.model("HabitSession", habitSessionSchema);
