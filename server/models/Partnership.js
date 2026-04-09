const mongoose = require("mongoose");

const partnershipSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["pending", "accepted", "declined"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
  acceptedAt: { type: Date, default: null },
});

// Prevent duplicate partnership requests
partnershipSchema.index({ requester: 1, recipient: 1 }, { unique: true });
// Fast lookup for a user's partnerships
partnershipSchema.index({ recipient: 1, status: 1 });

module.exports = mongoose.model("Partnership", partnershipSchema);
