const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { checkAchievements, getAllAchievements } = require("../utils/achievements");
const Partnership = require("../models/Partnership");
const User = require("../models/User");
const HabitLog = require("../models/HabitLog");
const { isValidObjectId } = require("../utils/validate");

// ─── ACHIEVEMENTS ───

// Get all achievements (locked + unlocked)
router.get("/achievements", requireAuth, async (req, res, next) => {
  try {
    const achievements = await getAllAchievements(req.user._id);
    res.json(achievements);
  } catch (err) {
    next(err);
  }
});

// Check and award new achievements (called after key actions)
router.post("/achievements/check", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const newlyUnlocked = await checkAchievements(user);
    res.json({ newlyUnlocked });
  } catch (err) {
    next(err);
  }
});

// ─── PARTNERSHIPS (Accountability Partners) ───

// Search for potential partners by name (max 10 results)
router.get("/partners/search", requireAuth, async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== "string" || q.trim().length < 2) {
      return res.json([]);
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      name: { $regex: q.trim(), $options: "i" },
    })
      .select("name avatar level -_id")
      .limit(10);

    // Add email-based ID for partnership (not exposing _id)
    const results = await Promise.all(users.map(async (u) => {
      const fullUser = await User.findOne({ name: u.name, level: u.level }).select("_id");
      return {
        userId: fullUser._id,
        name: u.name,
        avatar: u.avatar,
        level: u.level,
      };
    }));

    res.json(results);
  } catch (err) {
    next(err);
  }
});

// Send a partnership request
router.post("/partners/request", requireAuth, async (req, res, next) => {
  try {
    const { recipientId } = req.body;

    if (!recipientId || !isValidObjectId(recipientId)) {
      return res.status(400).json({ message: "Valid user ID required" });
    }
    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({ message: "Cannot partner with yourself" });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) return res.status(404).json({ message: "User not found" });

    // Check for existing partnership (in either direction)
    const existing = await Partnership.findOne({
      $or: [
        { requester: req.user._id, recipient: recipientId },
        { requester: recipientId, recipient: req.user._id },
      ],
    });

    if (existing) {
      if (existing.status === "accepted") {
        return res.status(409).json({ message: "Already partners" });
      }
      if (existing.status === "pending") {
        return res.status(409).json({ message: "Request already pending" });
      }
    }

    const partnership = await Partnership.create({
      requester: req.user._id,
      recipient: recipientId,
    });

    res.status(201).json({ message: "Partnership request sent", id: partnership._id });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Request already exists" });
    }
    next(err);
  }
});

// Get pending partnership requests (received)
router.get("/partners/pending", requireAuth, async (req, res, next) => {
  try {
    const requests = await Partnership.find({
      recipient: req.user._id,
      status: "pending",
    }).populate("requester", "name avatar level");

    res.json(requests.map((r) => ({
      id: r._id,
      from: {
        name: r.requester.name,
        avatar: r.requester.avatar,
        level: r.requester.level,
      },
      sentAt: r.createdAt,
    })));
  } catch (err) {
    next(err);
  }
});

// Accept or decline a partnership request
router.patch("/partners/:id", requireAuth, async (req, res, next) => {
  try {
    const { action } = req.body; // "accept" or "decline"

    if (!["accept", "decline"].includes(action)) {
      return res.status(400).json({ message: "Action must be 'accept' or 'decline'" });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid ID format" });
    }

    const partnership = await Partnership.findOne({
      _id: req.params.id,
      recipient: req.user._id,
      status: "pending",
    });

    if (!partnership) return res.status(404).json({ message: "Request not found" });

    partnership.status = action === "accept" ? "accepted" : "declined";
    if (action === "accept") partnership.acceptedAt = new Date();
    await partnership.save();

    res.json({ message: `Partnership ${action}ed` });
  } catch (err) {
    next(err);
  }
});

// Get active partners with their today's status
router.get("/partners", requireAuth, async (req, res, next) => {
  try {
    const partnerships = await Partnership.find({
      $or: [
        { requester: req.user._id, status: "accepted" },
        { recipient: req.user._id, status: "accepted" },
      ],
    })
      .populate("requester", "name avatar level currentStreak")
      .populate("recipient", "name avatar level currentStreak");

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const partners = await Promise.all(
      partnerships.map(async (p) => {
        const partner =
          p.requester._id.toString() === req.user._id.toString()
            ? p.recipient
            : p.requester;

        const todayLogs = await HabitLog.countDocuments({
          userId: partner._id,
          completedAt: { $gte: startOfDay },
        });

        return {
          partnershipId: p._id,
          name: partner.name,
          avatar: partner.avatar,
          level: partner.level,
          currentStreak: partner.currentStreak,
          completedToday: todayLogs,
          since: p.acceptedAt,
        };
      })
    );

    res.json(partners);
  } catch (err) {
    next(err);
  }
});

// Remove a partner
router.delete("/partners/:id", requireAuth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid ID format" });
    }

    const result = await Partnership.findOneAndDelete({
      _id: req.params.id,
      $or: [
        { requester: req.user._id },
        { recipient: req.user._id },
      ],
    });

    if (!result) return res.status(404).json({ message: "Partnership not found" });
    res.json({ message: "Partnership removed" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
