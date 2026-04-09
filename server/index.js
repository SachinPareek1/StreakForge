require("dotenv").config({ override: true });
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
require("./config/passport");

const authRoutes = require("./routes/auth");
const habitsRoutes = require("./routes/habits");
const logsRoutes = require("./routes/logs");
const userRoutes = require("./routes/user");
const aiRoutes = require("./routes/ai");
const adminRoutes = require("./routes/admin");
const sessionRoutes = require("./routes/session");
const socialRoutes = require("./routes/social");
const notificationRoutes = require("./routes/notifications");

// ─── Startup validation ───
const isProd = process.env.NODE_ENV === "production";
const requiredEnvVars = ["MONGODB_URI", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"];
if (isProd) requiredEnvVars.push("JWT_SECRET", "CLIENT_URL", "SERVER_URL");

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ FATAL: Missing required env var: ${envVar}`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB();

// Middleware
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());

// Conditional logging — dev format locally, combined in production, skip health checks
app.use(morgan(isProd ? "combined" : "dev", {
  skip: (req) => req.url === "/api/health",
}));

app.use(express.json({ limit: "100kb" }));

// Global rate limit — 200 requests per 15 minutes per IP
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
}));

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Session
app.use(
  session({
    secret: process.env.SESSION_SECRET || "fallback-secret-change-me",
    resave: false,
    saveUninitialized: false,
    rolling: true,
    proxy: true,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: "sessions",
      ttl: 7 * 24 * 60 * 60,
    }),
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
    },
  })
);

// Passport
app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/habits", habitsRoutes);
app.use("/api/logs", logsRoutes);
app.use("/api/user", userRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/session", sessionRoutes);
app.use("/api/social", socialRoutes);
app.use("/api/notifications", notificationRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);
  res.status(err.status || 500).json({
    message: isProd ? "Something went wrong" : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`🔥 StreakForge API running on http://localhost:${PORT}`);
});
