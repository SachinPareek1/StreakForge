const router = require("express").Router();
const AIChatMessage = require("../models/AIChatMessage");
const Habit = require("../models/Habit");
const HabitLog = require("../models/HabitLog");
const { requireAuth } = require("../middleware/auth");
const rateLimit = require("express-rate-limit");
const { sanitizeForPrompt } = require("../utils/validate");
const { GoogleGenAI } = require("@google/genai");

// Rate limit AI endpoint: 20 requests per minute per user
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: { message: "Too many requests. Please wait a moment." },
});

// ─── Constants ───
const MAX_HISTORY_MESSAGES = 15;
const MAX_CONTEXT_CHARS = 10000;
const MAX_DISPLAY_MESSAGES = 50;

// ─── Gemini client (primary) ───
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-flash-latest"];

// ─── OpenRouter fallback models ───
const OPENROUTER_MODELS = [
  "google/gemma-4-31b-it:free",
  "stepfun/step-3.5-flash:free",
  "nvidia/nemotron-3-super:free",
  "meta-llama/llama-3.3-70b-instruct:free",
];

// Helper: run a promise with a timeout
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), ms)),
  ]);
}


// ─── POST /coach — Send a message to the AI Coach ───
router.post("/coach", requireAuth, aiLimiter, async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || message.trim().length === 0 || message.length > 2000) {
      return res.status(400).json({ message: "Message required (max 2000 chars)" });
    }

    const sanitizedMessage = sanitizeForPrompt(message, 2000);
    const userId = req.user._id;

    // 1. Save user message to DB
    await AIChatMessage.create({
      userId,
      role: "user",
      content: sanitizedMessage,
    });

    // 2. Fetch last N messages from DB (sliding window)
    const recentMessages = await AIChatMessage.find({ userId })
      .sort({ createdAt: -1 })
      .limit(MAX_HISTORY_MESSAGES)
      .lean();

    recentMessages.reverse();

    // 3. Apply character limit
    let totalChars = 0;
    const windowedMessages = [];
    for (let i = recentMessages.length - 1; i >= 0; i--) {
      const msgChars = recentMessages[i].content.length;
      if (totalChars + msgChars > MAX_CONTEXT_CHARS) break;
      totalChars += msgChars;
      windowedMessages.unshift(recentMessages[i]);
    }

    // 4. Build live user performance summary
    let userSummary = "";
    try {
      const habits = await Habit.find({ userId });
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const todayLogs = await HabitLog.find({
        userId,
        completedAt: { $gte: startOfDay },
      });

      userSummary = `\n\nUser Summary:
- Name: ${req.user.name}
- Level: ${req.user.level}
- Total XP: ${req.user.totalXP}
- Current Streak: ${req.user.currentStreak} days
- Longest Streak: ${req.user.longestStreak} days
- Habits: ${habits.map((h) => `"${h.title}" (${h.targetMinutes}min)`).join(", ") || "None yet"}
- Completed today: ${todayLogs.length}/${habits.length} habits`;
    } catch (e) {
      // Proceed without summary
    }

    // 5. System prompt
    const systemPrompt = `You are StreakForge AI Coach — a disciplined, motivational performance coach for a gamified habit-tracking app.
You help users reflect on their habits, stay consistent, and improve their streaks.

Rules:
- Use the user's data to personalize your responses. Reference their habits, streaks, and progress.
- Ask reflective questions based on what they've done or haven't done today.
- Never decide or mention XP values. XP is calculated by the system only.
- Focus on reflection questions, motivation, accountability, and practical tips.
- Keep responses concise (under 200 words).
- Be professional yet encouraging. Minimal emoji usage.
- If the user asks about XP or levels, remind them it's automatic based on their activity.
- If user has a streak going, celebrate it. If streak is 0, encourage starting fresh.
- Suggest specific actions based on their habit list.${userSummary}`;

    // 6. Build conversation for APIs
    // For Gemini: embed system prompt into contents for reliable instruction following
    const geminiContents = [
      { role: "user", parts: [{ text: `[SYSTEM INSTRUCTIONS — follow these strictly]\n${systemPrompt}\n\n[END SYSTEM INSTRUCTIONS]\n\nAcknowledge and follow the above instructions for our conversation.` }] },
      { role: "model", parts: [{ text: "Understood. I'm your StreakForge AI Coach. I'll follow these instructions strictly. How can I help you with your habits today?" }] },
      ...windowedMessages.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })),
    ];

    const openRouterMessages = [
      { role: "system", content: systemPrompt },
      ...windowedMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
    ];

    // ─── Try Gemini first ───
    let reply = null;

    for (const gemModel of GEMINI_MODELS) {
      if (reply) break;
      try {
        console.log(`Coach: trying Gemini ${gemModel}...`);
        const response = await withTimeout(
          ai.models.generateContent({
            model: gemModel,
            contents: geminiContents,
            config: {
              maxOutputTokens: 800,
              temperature: 0.7,
            },
          }),
          20000 // 20 second timeout per model
        );

        const text = response.text || "";
        // Quality check: reject truncated single-line responses
        if (text.length > 50) {
          reply = text;
          console.log(`✓ Coach OK via Gemini ${gemModel} (${text.length} chars)`);
        } else {
          console.warn(`Coach Gemini ${gemModel}: response too short (${text.length} chars), trying next...`);
        }
      } catch (err) {
        console.error(`Coach Gemini ${gemModel} error:`, err.message?.substring(0, 200));
      }
    }

    // ─── Fallback to OpenRouter if Gemini failed ───
    if (!reply && process.env.OPENROUTER_API_KEY) {
      for (const model of OPENROUTER_MODELS) {
        if (reply) break;

        try {
          console.log(`Coach: fallback to OpenRouter ${model}...`);
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 30_000);

          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
              "HTTP-Referer": process.env.CLIENT_URL || "http://localhost:5173",
              "X-Title": "StreakForge",
            },
            body: JSON.stringify({
              model,
              messages: openRouterMessages,
              max_tokens: 500,
              temperature: 0.7,
            }),
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            console.error(`Coach ${model} error: HTTP ${response.status}`);
            continue;
          }

          const data = await response.json();
          const content = data.choices?.[0]?.message?.content || "";

          if (content.length > 0) {
            reply = content;
            console.log(`✓ Coach OK via OpenRouter ${model}`);
          }
        } catch (err) {
          console.error(`Coach ${model} error:`, err.message);
        }
      }
    }

    if (!reply) {
      return res.status(429).json({ message: "AI service temporarily unavailable. Please try again in a moment." });
    }

    // 7. Save AI response to DB
    await AIChatMessage.create({
      userId,
      role: "assistant",
      content: reply,
    });

    res.json({ reply });
  } catch (err) {
    console.error("Coach error:", err.message);
    next(err);
  }
});

// ─── GET /history — Fetch recent chat history ───
router.get("/history", requireAuth, async (req, res, next) => {
  try {
    const messages = await AIChatMessage.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(MAX_DISPLAY_MESSAGES)
      .lean();

    messages.reverse();

    res.json(
      messages.map((m) => ({
        id: m._id.toString(),
        role: m.role,
        content: m.content,
        timestamp: m.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /history — Clear all chat history for user ───
router.delete("/history", requireAuth, async (req, res, next) => {
  try {
    await AIChatMessage.deleteMany({ userId: req.user._id });
    res.json({ message: "Chat history cleared" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
