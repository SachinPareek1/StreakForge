const mongoose = require("mongoose");

const aiChatMessageSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
});

// Compound index for efficient per-user chronological queries
aiChatMessageSchema.index({ userId: 1, createdAt: 1 });

module.exports = mongoose.model("AIChatMessage", aiChatMessageSchema);
