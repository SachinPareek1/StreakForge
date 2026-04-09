const router = require("express").Router();
const passport = require("passport");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const { validateStreak } = require("../utils/streak");
const { sendVerificationOTP } = require("../utils/mailer");
const {
  createAuthCode,
  exchangeAuthCode,
  generateToken,
  verifyToken,
  requireAuth,
} = require("../middleware/auth");
const User = require("../models/User");

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

/** Generate a 6-digit numeric OTP */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Auth-specific rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please wait and try again." },
});

// ─── Google OAuth ───
router.get(
  "/google",
  authLimiter,
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/google/callback",
  authLimiter,
  passport.authenticate("google", {
    failureRedirect: CLIENT_URL + "?auth=error",
  }),
  (req, res) => {
    const code = createAuthCode(req.user._id);
    res.redirect(CLIENT_URL + "/dashboard?code=" + code);
  }
);

// ─── Email/Password Registration (sends OTP) ───
router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      if (existing.passwordHash && existing.isVerified) {
        return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
      }
      // Update existing unverified or Google-only user
      const hash = await bcrypt.hash(password, 12);
      const otp = generateOTP();
      existing.passwordHash = hash;
      existing.verificationToken = otp;
      existing.verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min
      existing.isVerified = false;
      if (!existing.name || existing.name === email) existing.name = name.trim();
      await existing.save();

      try { await sendVerificationOTP(existing.email, existing.name, otp); } catch (e) {
        console.error("Email send error:", e.message);
      }

      return res.json({ message: "Verification code sent to your email!", requiresVerification: true });
    }

    // New user
    const hash = await bcrypt.hash(password, 12);
    const otp = generateOTP();

    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: hash,
      isVerified: false,
      verificationToken: otp,
      verificationExpires: new Date(Date.now() + 10 * 60 * 1000),
    });
    await user.save();

    try { await sendVerificationOTP(user.email, user.name, otp); } catch (e) {
      console.error("Email send error:", e.message);
    }

    res.json({ message: "Verification code sent! Check your email.", requiresVerification: true });
  } catch (err) {
    next(err);
  }
});

// ─── Verify OTP ───
router.post("/verify-otp", authLimiter, async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      verificationToken: otp.toString().trim(),
      verificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired verification code" });
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationExpires = null;
    await user.save();

    // Auto-login after verification
    const token = generateToken(user._id);
    res.json({ message: "Email verified successfully!", token, user });
  } catch (err) {
    next(err);
  }
});

// ─── Email/Password Login ───
router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: "Please verify your email first. Check your inbox." });
    }

    try { await validateStreak(user); } catch {}

    const token = generateToken(user._id);
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

// ─── Resend OTP ───
router.post("/resend-verification", authLimiter, async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || user.isVerified) {
      return res.json({ message: "Verification code sent if the email exists." });
    }

    const otp = generateOTP();
    user.verificationToken = otp;
    user.verificationExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    try { await sendVerificationOTP(user.email, user.name, otp); } catch (e) {
      console.error("Resend OTP error:", e.message);
    }

    res.json({ message: "Verification code sent if the email exists." });
  } catch (err) {
    next(err);
  }
});

// ─── Send password change OTP (for profile) ───
router.post("/send-password-otp", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const otp = generateOTP();
    user.verificationToken = otp;
    user.verificationExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const { sendPasswordOTP } = require("../utils/mailer");
    try { await sendPasswordOTP(user.email, user.name, otp); } catch (e) {
      console.error("Password OTP error:", e.message);
      return res.status(500).json({ message: "Failed to send verification email" });
    }

    res.json({ message: "Verification code sent to your email" });
  } catch (err) {
    next(err);
  }
});

// ─── Exchange auth code for JWT token ───
router.post("/exchange", async (req, res) => {
  const { code } = req.body;
  if (!code || typeof code !== "string" || code.length > 128) {
    return res.status(400).json({ message: "Invalid auth code" });
  }
  const token = exchangeAuthCode(code);
  if (!token) {
    return res.status(401).json({ message: "Invalid or expired auth code" });
  }
  res.json({ token });
});

// ─── Get current session ───
router.get("/session", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const payload = verifyToken(token);
      if (payload) {
        const user = await User.findById(payload.userId);
        if (user) {
          try { await validateStreak(user); } catch {}
          return res.json({ user });
        }
      }
    }
    if (req.isAuthenticated && req.isAuthenticated()) {
      try { await validateStreak(req.user); } catch {}
      return res.json({ user: req.user });
    }
    return res.json({ user: null });
  } catch (err) {
    return res.json({ user: null });
  }
});

// Verify token endpoint
router.get("/verify", requireAuth, (req, res) => {
  res.json({ valid: true, userId: req.user._id });
});

// Sign out
router.post("/signout", (req, res) => {
  if (req.session) {
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.json({ message: "Signed out" });
    });
  } else {
    res.json({ message: "Signed out" });
  }
});

module.exports = router;
