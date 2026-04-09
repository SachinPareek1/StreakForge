const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");

// ─── Startup validation ───
const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET;
if (!JWT_SECRET && process.env.NODE_ENV === "production") {
  console.error("❌ FATAL: JWT_SECRET or SESSION_SECRET must be set in production!");
  process.exit(1);
}
// Fallback only for local dev — never used in production
const EFFECTIVE_SECRET = JWT_SECRET || "dev-only-secret-not-for-production";

// ─── In-memory auth code store (short-lived, auto-expires) ───
const authCodes = new Map(); // code → { userId, expiresAt }

// Clean up expired codes every 60 seconds
setInterval(() => {
  const now = Date.now();
  for (const [code, data] of authCodes) {
    if (now > data.expiresAt) authCodes.delete(code);
  }
}, 60_000);

/**
 * Create a one-time authorization code for a user.
 * Valid for 60 seconds. Used to exchange for a JWT after OAuth.
 */
function createAuthCode(userId) {
  const code = crypto.randomBytes(32).toString("hex");
  authCodes.set(code, {
    userId: userId.toString(),
    expiresAt: Date.now() + 60_000, // 60 seconds
  });
  return code;
}

/**
 * Exchange a one-time code for a JWT token.
 * Returns null if code is invalid or expired.
 */
function exchangeAuthCode(code) {
  const data = authCodes.get(code);
  if (!data) return null;

  // One-time use — delete immediately
  authCodes.delete(code);

  // Check expiry
  if (Date.now() > data.expiresAt) return null;

  return generateToken(data.userId);
}

/**
 * Generate a JWT for a user.
 */
function generateToken(userId) {
  return jwt.sign({ userId: userId.toString() }, EFFECTIVE_SECRET, { expiresIn: "7d" });
}

/**
 * Verify a JWT and return the payload (or null).
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, EFFECTIVE_SECRET);
  } catch {
    return null;
  }
}

/**
 * Require authenticated user.
 * Supports BOTH:
 *   1. Passport session cookies (legacy)
 *   2. JWT Bearer token in Authorization header (preferred)
 */
async function requireAuth(req, res, next) {
  // Try 1: Passport session (cookie-based)
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  // Try 2: JWT Bearer token
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    if (payload) {
      const user = await User.findById(payload.userId);
      if (user) {
        req.user = user;
        return next();
      }
    }
  }

  return res.status(401).json({ message: "Authentication required" });
}

/**
 * Require ADMIN role.
 * Supports both session cookies and JWT.
 */
async function requireAdmin(req, res, next) {
  // Try session
  if (req.isAuthenticated && req.isAuthenticated()) {
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin access required" });
    }
    return next();
  }

  // Try JWT
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    if (payload) {
      const user = await User.findById(payload.userId);
      if (user) {
        req.user = user;
        if (user.role !== "ADMIN") {
          return res.status(403).json({ message: "Admin access required" });
        }
        return next();
      }
    }
  }

  return res.status(401).json({ message: "Authentication required" });
}

module.exports = {
  requireAuth,
  requireAdmin,
  generateToken,
  verifyToken,
  createAuthCode,
  exchangeAuthCode,
  EFFECTIVE_SECRET,
};
