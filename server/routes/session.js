const router = require("express").Router();
const HabitSession = require("../models/HabitSession");
const HabitLog = require("../models/HabitLog");
const Habit = require("../models/Habit");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const { calculateSessionXP, calculateBonusXP, calculateLevel } = require("../utils/xp");
const { validateStreak, updateStreak } = require("../utils/streak");
const { isValidObjectId, sanitizeForPrompt } = require("../utils/validate");
const { checkAchievements } = require("../utils/achievements");
const rateLimit = require("express-rate-limit");

// Rate limit quiz generation: 5 per minute per user
const quizLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    keyGenerator: (req) => req.user?._id?.toString() || req.ip,
    message: { message: "Too many quiz requests. Please wait a moment." },
});

// ─── Local fallback quiz generator (used when AI fails) ───
function generateFallbackQuiz(goal, difficulty) {
    const topic = goal.length > 60 ? goal.substring(0, 60) : goal;

    // Template-based questions that reference the user's actual goal
    const questionSets = [
        {
            question: `What is the main focus of the goal: "${topic}"?`,
            options: [
                "Completing the task with full dedication",
                "Avoiding the task entirely",
                "Delegating without understanding",
                "Rushing through without quality"
            ],
            correctIndex: 0
        },
        {
            question: `Which approach best supports achieving: "${topic}"?`,
            options: [
                "Multitasking on multiple unrelated things",
                "Breaking it into smaller, focused steps",
                "Waiting for motivation to strike",
                "Skipping the planning phase"
            ],
            correctIndex: 1
        },
        {
            question: "What is the most effective way to retain what you've learned during a focus session?",
            options: [
                "Never review the material again",
                "Cram everything at the last minute",
                "Review and practice regularly after the session",
                "Only read without taking notes"
            ],
            correctIndex: 2
        },
        {
            question: "Why is setting a clear goal before a focus session important?",
            options: [
                "It wastes valuable time",
                "It makes the session feel longer",
                "It has no real benefit",
                "It provides direction and measurable progress"
            ],
            correctIndex: 3
        },
        {
            question: "What role does consistency play in habit building?",
            options: [
                "It builds neural pathways that make the habit automatic",
                "It has no impact on long-term success",
                "Only intensity matters, not consistency",
                "Consistency is only important for physical habits"
            ],
            correctIndex: 0
        },
        {
            question: `How can you measure progress on: "${topic}"?`,
            options: [
                "Avoid tracking to reduce stress",
                "Only measure at the very end",
                "Set milestones and review them regularly",
                "Compare yourself to others only"
            ],
            correctIndex: 2
        }
    ];

    // Shuffle and pick 4 questions
    const shuffled = questionSets.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 4);

    return { questions: selected };
}


// ─── POST /start — Begin a focus session ───
router.post("/start", requireAuth, async (req, res, next) => {
    try {
        const { habitId, declaredGoal } = req.body;

        if (!habitId || !isValidObjectId(habitId)) {
            return res.status(400).json({ message: "Valid Habit ID required" });
        }
        if (!declaredGoal || typeof declaredGoal !== "string" || declaredGoal.trim().length === 0 || declaredGoal.length > 500) {
            return res.status(400).json({ message: "Declared goal required (max 500 chars)" });
        }

        // Verify habit belongs to user
        const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
        if (!habit) return res.status(404).json({ message: "Habit not found" });

        // Prevent duplicate active sessions for same habit today
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const existingSession = await HabitSession.findOne({
            userId: req.user._id,
            habitId,
            createdAt: { $gte: startOfDay },
        });
        if (existingSession) {
            return res.status(409).json({ message: "Session already exists for this habit today" });
        }

        const session = await HabitSession.create({
            userId: req.user._id,
            habitId,
            declaredGoal: declaredGoal.trim(),
            startedAt: new Date(),
        });

        res.status(201).json({
            sessionId: session._id,
            habitId: session.habitId,
            declaredGoal: session.declaredGoal,
            startedAt: session.startedAt,
        });
    } catch (err) {
        next(err);
    }
});

// ─── POST /stop — End a focus session ───
router.post("/stop", requireAuth, async (req, res, next) => {
    try {
        const { sessionId } = req.body;

        if (!sessionId || !isValidObjectId(sessionId)) {
            return res.status(400).json({ message: "Valid Session ID required" });
        }

        const session = await HabitSession.findOne({
            _id: sessionId,
            userId: req.user._id,
        });
        if (!session) return res.status(404).json({ message: "Session not found" });
        if (session.endedAt) return res.status(409).json({ message: "Session already stopped" });

        // Require minimum 30 seconds of focus before stopping
        const endedAt = new Date();
        const diffMs = endedAt - session.startedAt;
        if (diffMs < 30000) {
            return res.status(400).json({ message: "Focus for at least 30 seconds before stopping." });
        }
        const minutesFocused = Math.min(Math.floor(diffMs / 60000), 480);

        // Validate streak and calculate XP
        const user = await User.findById(req.user._id);
        await validateStreak(user);
        const baseXP = calculateSessionXP(minutesFocused, user.currentStreak);

        // Update session
        session.endedAt = endedAt;
        session.minutesFocused = minutesFocused;
        session.baseXP = baseXP;
        await session.save();

        // Create HabitLog for backward compatibility with analytics/streaks
        const existingLog = await HabitLog.findOne({
            userId: req.user._id,
            habitId: session.habitId,
            completedAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        });

        if (!existingLog) {
            await HabitLog.create({
                userId: req.user._id,
                habitId: session.habitId,
                minutesCompleted: minutesFocused,
                xpEarned: baseXP,
            });

            // Update streak using shared utility
            await updateStreak(user);
        }

        // Update user XP
        user.totalXP += baseXP;
        user.level = calculateLevel(user.totalXP);
        await user.save();

        // Check achievements after session completion
        const newAchievements = await checkAchievements(user);

        res.json({
            sessionId: session._id,
            minutesFocused,
            baseXP,
            totalXP: user.totalXP,
            level: user.level,
            currentStreak: user.currentStreak,
            newlyUnlocked: newAchievements,
        });
    } catch (err) {
        next(err);
    }
});

// ─── POST /quiz/generate — AI-generated MCQs from session goal ───
router.post("/quiz/generate", requireAuth, quizLimiter, async (req, res, next) => {
    try {
        const { sessionId } = req.body;

        if (!sessionId || typeof sessionId !== "string") {
            return res.status(400).json({ message: "Session ID required" });
        }

        const session = await HabitSession.findOne({
            _id: sessionId,
            userId: req.user._id,
        });
        if (!session) return res.status(404).json({ message: "Session not found" });
        if (!session.endedAt) return res.status(400).json({ message: "Complete the session first" });
        if (session.quizAttempted) return res.status(409).json({ message: "Quiz already attempted for this session" });
        if (session.quizQuestions.length > 0) {
            // Quiz already generated but not submitted — return existing questions without answers
            return res.json({
                questions: session.quizQuestions.map((q) => ({
                    question: q.question,
                    options: q.options,
                })),
            });
        }

        // Determine difficulty from user level
        const user = await User.findById(req.user._id);
        let difficulty = "easy";
        if (user.level >= 8) difficulty = "hard";
        else if (user.level >= 4) difficulty = "medium";

        // System prompt (REQUIRED - model returns empty without it, same as coach pattern)
        const systemPrompt = `You are StreakForge Quiz Generator — you create multiple-choice quiz questions to help users test their knowledge after a focus session. You always respond with valid JSON containing quiz questions. You are helpful and educational.`;

        // User message asking for quiz
        const userMessage = `I just finished a ${session.minutesFocused}-minute focus session on: "${sanitizeForPrompt(session.declaredGoal)}"

Please create exactly 4 multiple-choice quiz questions to test my understanding. Difficulty: ${difficulty}.

Respond with a JSON object in this format:
{"questions":[{"question":"Your question?","options":["Option A","Option B","Option C","Option D"],"correctIndex":0}]}

Each question must have exactly 4 options. correctIndex is 0-based (0=first, 3=last). Make questions specific to "${session.declaredGoal}".`;

        // Helper to extract JSON from AI responses
        const extractJSON = (raw) => {
            if (!raw || raw.trim().length === 0) return null;

            // Try 1: Direct parse
            try { return JSON.parse(raw.trim()); } catch (_) { }

            // Try 2: Strip markdown code blocks
            const stripped = raw.replace(/```(?:json)?\s*/gi, "").replace(/```\s*/g, "").trim();
            try { return JSON.parse(stripped); } catch (_) { }

            // Try 3: Find JSON object with regex
            const jsonMatch = raw.match(/\{[\s\S]*"questions"\s*:\s*\[[\s\S]*\]\s*\}/);
            if (jsonMatch) {
                try { return JSON.parse(jsonMatch[0]); } catch (_) { }
            }

            // Try 4: Find any JSON array and wrap it
            const arrayMatch = raw.match(/\[[\s\S]*\{[\s\S]*"question"[\s\S]*\}[\s\S]*\]/);
            if (arrayMatch) {
                try { return { questions: JSON.parse(arrayMatch[0]) }; } catch (_) { }
            }

            return null;
        };

        // ─── Try Gemini first (multiple models) ───
        const { GoogleGenAI } = require("@google/genai");
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-flash-latest"];

        let parsed = null;
        let lastError = "";

        for (const gemModel of GEMINI_MODELS) {
            if (parsed) break;
            try {
                console.log(`Quiz: calling Gemini ${gemModel}...`);
                const response = await ai.models.generateContent({
                    model: gemModel,
                    systemInstruction: systemPrompt,
                    contents: userMessage,
                    config: {
                        maxOutputTokens: 1500,
                        temperature: 0.7,
                    },
                });

                const rawContent = response.text || "";

                if (rawContent.length === 0) {
                    lastError = `Gemini ${gemModel}: Empty response`;
                    console.error(lastError);
                } else {
                    console.log(`Quiz Gemini ${gemModel} content:`, rawContent.substring(0, 600));
                    parsed = extractJSON(rawContent);
                    if (parsed && parsed.questions && parsed.questions.length > 0) {
                        console.log(`✓ Quiz OK via Gemini ${gemModel} (${parsed.questions.length} questions)`);
                    } else {
                        parsed = null;
                        lastError = `Gemini ${gemModel}: Could not parse JSON`;
                        console.error(lastError, "| Raw:", rawContent.substring(0, 200));
                    }
                }
            } catch (err) {
                lastError = `Gemini ${gemModel}: ${err.message}`;
                console.error(lastError);
            }
        }

        // ─── Fallback to OpenRouter if Gemini failed ───
        if (!parsed && process.env.OPENROUTER_API_KEY) {
            const OR_MODELS = ["google/gemma-4-31b-it:free", "stepfun/step-3.5-flash:free"];
            for (const model of OR_MODELS) {
                if (parsed) break;
                try {
                    console.log(`Quiz: fallback to OpenRouter ${model}...`);
                    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                            "HTTP-Referer": process.env.CLIENT_URL || "http://localhost:5173",
                            "X-Title": "StreakForge",
                        },
                        body: JSON.stringify({
                            model,
                            messages: [
                                { role: "system", content: systemPrompt },
                                { role: "user", content: userMessage },
                            ],
                            max_tokens: 1500,
                            temperature: 0.7,
                        }),
                    });
                    if (!response.ok) { console.error(`Quiz ${model}: HTTP ${response.status}`); continue; }
                    const data = await response.json();
                    const rawContent = data.choices?.[0]?.message?.content || "";
                    if (rawContent.length > 0) {
                        parsed = extractJSON(rawContent);
                        if (parsed && parsed.questions && parsed.questions.length > 0) {
                            console.log(`✓ Quiz OK via OpenRouter ${model}`);
                        } else { parsed = null; }
                    }
                } catch (err) { console.error(`Quiz ${model}:`, err.message); }
            }
        }

        // ── FALLBACK: Generate quiz locally if AI failed ──
        if (!parsed || !parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
            console.log("AI quiz failed, using local fallback. Last error:", lastError);
            parsed = generateFallbackQuiz(session.declaredGoal, difficulty);
        }

        // Validate structure
        if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
            return res.status(502).json({ message: "AI returned empty quiz. Please try again." });
        }

        const validQuestions = parsed.questions
            .filter(
                (q) =>
                    q.question &&
                    Array.isArray(q.options) &&
                    q.options.length === 4 &&
                    typeof q.correctIndex === "number" &&
                    q.correctIndex >= 0 &&
                    q.correctIndex <= 3
            )
            .slice(0, 5); // Cap at 5 questions

        if (validQuestions.length === 0) {
            return res.status(502).json({ message: "AI returned malformed questions. Please try again." });
        }

        // Store questions with answers for verification
        session.quizQuestions = validQuestions;
        await session.save();

        // Return questions WITHOUT correctIndex
        res.json({
            questions: validQuestions.map((q) => ({
                question: q.question,
                options: q.options,
            })),
        });
    } catch (err) {
        next(err);
    }
});

// ─── POST /quiz/submit — Evaluate quiz answers ───
router.post("/quiz/submit", requireAuth, async (req, res, next) => {
    try {
        const { sessionId, answers } = req.body;

        if (!sessionId || typeof sessionId !== "string") {
            return res.status(400).json({ message: "Session ID required" });
        }
        if (!Array.isArray(answers)) {
            return res.status(400).json({ message: "Answers array required" });
        }

        const session = await HabitSession.findOne({
            _id: sessionId,
            userId: req.user._id,
        });
        if (!session) return res.status(404).json({ message: "Session not found" });
        if (session.quizAttempted) return res.status(409).json({ message: "Quiz already submitted" });
        if (!session.quizQuestions || session.quizQuestions.length === 0) {
            return res.status(400).json({ message: "No quiz generated for this session" });
        }

        // Evaluate answers
        const total = session.quizQuestions.length;
        let score = 0;
        const correctAnswers = [];

        for (let i = 0; i < total; i++) {
            const correctIdx = session.quizQuestions[i].correctIndex;
            correctAnswers.push(correctIdx);
            if (i < answers.length && answers[i] === correctIdx) {
                score++;
            }
        }

        // Calculate bonus XP deterministically
        const bonusXP = calculateBonusXP(score, total);

        // Update session
        session.quizAttempted = true;
        session.quizScore = score;
        session.quizTotal = total;
        session.bonusXP = bonusXP;
        await session.save();

        // Award bonus XP to user
        const user = await User.findById(req.user._id);
        if (bonusXP > 0) {
            user.totalXP += bonusXP;
            user.level = calculateLevel(user.totalXP);
            await user.save();
        }

        // Check achievements after quiz (quiz_ace, xp milestones, etc.)
        const newAchievements = await checkAchievements(user);

        res.json({
            score,
            total,
            bonusXP,
            correctAnswers,
            newlyUnlocked: newAchievements,
        });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
