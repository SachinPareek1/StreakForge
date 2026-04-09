const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const PushSubscription = require("../models/PushSubscription");

// Save a push subscription
router.post("/subscribe", requireAuth, async (req, res, next) => {
  try {
    const { subscription } = req.body;

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({ message: "Valid push subscription required" });
    }

    // Upsert — update if endpoint exists, create if not
    await PushSubscription.findOneAndUpdate(
      { userId: req.user._id, endpoint: subscription.endpoint },
      {
        userId: req.user._id,
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
      },
      { upsert: true, new: true }
    );

    res.json({ message: "Push subscription saved" });
  } catch (err) {
    if (err.code === 11000) {
      return res.json({ message: "Already subscribed" });
    }
    next(err);
  }
});

// Remove a push subscription
router.post("/unsubscribe", requireAuth, async (req, res, next) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({ message: "Endpoint required" });
    }

    await PushSubscription.findOneAndDelete({
      userId: req.user._id,
      endpoint,
    });

    res.json({ message: "Unsubscribed from push notifications" });
  } catch (err) {
    next(err);
  }
});

// Get notification preferences status
router.get("/status", requireAuth, async (req, res, next) => {
  try {
    const count = await PushSubscription.countDocuments({ userId: req.user._id });
    res.json({ subscribed: count > 0 });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
