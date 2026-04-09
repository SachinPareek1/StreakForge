<div align="center">

# ⚡ StreakForge

### Forge Your Habits. Level Up Your Life.

A gamified habit-tracking platform with AI coaching, XP progression, focus timers, and social accountability — built to make self-improvement addictive.

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-forgestreak.vercel.app-00C896?style=for-the-badge)](https://forgestreak.vercel.app)
[![Tech Stack](https://img.shields.io/badge/Stack-React_+_Node.js_+_MongoDB-61DAFB?style=for-the-badge)]()
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)]()

---

<img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" alt="React" />
<img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
<img src="https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white" alt="Node.js" />
<img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
<img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind" />
<img src="https://img.shields.io/badge/Framer_Motion-11-FF0050?logo=framer&logoColor=white" alt="Framer Motion" />
<img src="https://img.shields.io/badge/Google_Gemini-AI-4285F4?logo=google&logoColor=white" alt="Gemini AI" />
<img src="https://img.shields.io/badge/Resend-Email-000000?logo=maildotru&logoColor=white" alt="Resend" />

</div>

---

## 🎯 What is StreakForge?

StreakForge transforms habit building into a **game**. Every session you complete earns XP, levels you up, and extends your streak. An AI coach keeps you accountable, quizzes test your knowledge, and a global leaderboard fuels healthy competition.

> _"The best way to build habits is to make them rewarding."_

---

## ✨ Features

### 🔥 Core Habit Engine
- **Smart Habit Tracking** — Create habits with custom daily targets (minutes-based)
- **Focus Timer** — Built-in Pomodoro-style timer with background tab persistence
- **Streak System** — Automatic streak tracking with freeze protection
- **Daily Logging** — Visual completion tracking with calendar heatmaps

### 🎮 Gamification Loop
- **XP & Leveling** — Earn XP for every completed session, quiz, and milestone
- **Achievement System** — 20+ achievements with animated unlock popups and sound effects
- **Global Leaderboard** — Compete with other users on XP, streaks, and levels
- **Progress Analytics** — Beautiful charts showing weekly/monthly trends

### 🤖 AI Performance Coach
- **Personalized Coaching** — Gemini-powered AI that knows your habits, streaks, and progress
- **Reflection Questions** — Context-aware prompts to deepen self-awareness
- **Conversation History** — Persistent chat with sliding-window memory
- **Multi-Model Fallback** — Gemini 2.5 Flash → Gemini Flash → OpenRouter free models

### 📝 Knowledge Quizzes
- **AI-Generated Quizzes** — Adaptive questions based on your habit topics
- **Timed Challenges** — Race against the clock with audio cues
- **XP Rewards** — Earn bonus XP for perfect scores

### 👥 Social Features
- **Accountability Partners** — Partner up with friends for mutual motivation
- **Activity Feed** — See your partner's progress in real-time
- **Email Notifications** — Weekly progress reports and streak reminders

### 🔐 Security & Auth
- **Google OAuth** — One-click sign-in with Google
- **Email + OTP** — Secure 6-digit verification via Resend
- **JWT Authentication** — Stateless auth with silent token refresh
- **Rate Limiting** — Protection against brute-force attacks
- **Helmet.js** — Security headers for production

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│              Frontend (Vercel)               │
│   React 18 + TypeScript + Tailwind CSS      │
│   Framer Motion + shadcn/ui components      │
└──────────────────┬──────────────────────────┘
                   │ HTTPS (JWT Bearer)
┌──────────────────▼──────────────────────────┐
│              Backend (Render)                │
│   Express.js + Passport.js + Mongoose       │
│   Gemini AI + OpenRouter + Resend Email     │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│           MongoDB Atlas (Cloud)             │
│   Users, Habits, Logs, Sessions, Chat       │
└─────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account
- Google Cloud OAuth credentials
- Gemini API key ([Get one free](https://aistudio.google.com/apikey))
- Resend API key ([Sign up free](https://resend.com))

### 1. Clone & Install

```bash
git clone https://github.com/SachinPareek1/StreakForge.git
cd StreakForge

# Frontend dependencies
npm install

# Backend dependencies
cd server && npm install
```

### 2. Configure Environment

```bash
# Copy the example and fill in your values
cp server/.env.example server/.env
```

<details>
<summary><strong>📋 Required Environment Variables</strong></summary>

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `SESSION_SECRET` | Random string for express-session |
| `JWT_SECRET` | Random string for JWT signing |
| `GEMINI_API_KEY` | Google Gemini API key |
| `RESEND_API_KEY` | Resend email API key |
| `CLIENT_URL` | Frontend URL (e.g., `http://localhost:5173`) |
| `SERVER_URL` | Backend URL (e.g., `http://localhost:3000`) |
| `ADMIN_EMAIL` | Email that gets admin role on first login |

</details>

### 3. Run Locally

```bash
# Terminal 1: Start backend
cd server && npm run dev

# Terminal 2: Start frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — you're live! 🎉

---

## 🌐 Deployment

| Service | Platform | URL |
|---------|----------|-----|
| Frontend | **Vercel** | [forgestreak.vercel.app](https://forgestreak.vercel.app) |
| Backend | **Render** | Web Service (Node.js) |
| Database | **MongoDB Atlas** | M0 Free Cluster |
| Email | **Resend** | HTTP API via verified domain |
| Domain | **forgestreak.tech** | Custom domain |

### Vercel (Frontend)
```
Framework: Vite
Build Command: npm run build
Output Directory: dist
Environment Variable: VITE_API_URL=https://your-render-url.onrender.com/api
```

### Render (Backend)
```
Root Directory: server
Build Command: npm install
Start Command: node index.js
Environment: Add all variables from .env.example
```

---

## 📁 Project Structure

```
streakforge/
├── src/                    # Frontend (React + TypeScript)
│   ├── components/         # Reusable UI components
│   │   ├── AchievementPopup.tsx   # Animated achievement notifications
│   │   ├── HabitTimer.tsx         # Focus timer with background persistence
│   │   ├── QuizModal.tsx          # AI-generated quiz interface
│   │   ├── XPComponents.tsx       # XP bar, level badge, streak counter
│   │   └── ui/                    # shadcn/ui component library
│   ├── pages/              # Route pages
│   │   ├── DashboardPage.tsx      # Main habit dashboard
│   │   ├── CoachPage.tsx          # AI chat interface
│   │   ├── AnalyticsPage.tsx      # Charts & statistics
│   │   ├── LeaderboardPage.tsx    # Global rankings
│   │   └── ProfilePage.tsx        # User settings & security
│   ├── context/            # React context (Auth, Theme)
│   └── api/                # API client with interceptors
│
├── server/                 # Backend (Express.js)
│   ├── routes/             # API endpoints
│   │   ├── auth.js         # OAuth + email/OTP authentication
│   │   ├── habits.js       # CRUD for habits
│   │   ├── session.js      # Timer sessions + quiz + achievements
│   │   ├── ai.js           # Gemini AI coach with multi-model fallback
│   │   ├── social.js       # Partnerships & accountability
│   │   └── user.js         # Profile, password, settings
│   ├── models/             # Mongoose schemas
│   ├── utils/              # Helpers (XP calc, streaks, mailer, achievements)
│   └── middleware/          # JWT auth, rate limiting
│
├── public/                 # Static assets (logo, sounds)
└── vercel.json             # SPA routing for Vercel
```

---

## 🛡️ Security

- **Authentication**: JWT + Google OAuth 2.0 with secure httpOnly cookies
- **Email Verification**: 6-digit OTP with 10-minute expiry via Resend
- **Rate Limiting**: 200 req/15min global, 10 req/15min for auth endpoints
- **Input Validation**: Zod schemas (frontend) + server-side sanitization
- **Security Headers**: Helmet.js with CSP, XSS protection, HSTS
- **Password Hashing**: bcrypt with 12 salt rounds
- **CORS**: Strict origin whitelist for production

---

## 🧠 AI Model Fallback Chain

StreakForge ensures the AI Coach is **always available** with a 6-model deep fallback:

```
Gemini 2.5 Flash (Primary)
    ↓ (if 503/overloaded)
Gemini Flash Latest (Secondary)
    ↓ (if unavailable)
OpenRouter: Gemma 4 31B (Free)
    ↓ (if rate limited)
OpenRouter: StepFun 3.5 Flash (Free)
    ↓ (if unavailable)
OpenRouter: NVIDIA Nemotron (Free)
    ↓ (if unavailable)
OpenRouter: Llama 3.3 70B (Free)
```

Each model has a **20-second timeout** and a **50-character minimum quality check** to reject truncated responses.

---

## 🎨 Design Philosophy

StreakForge follows a **"Nocturnal Athlete"** design language:

- **Dark-first UI** with deep navy (`#0a0f1e`) backgrounds
- **Teal accent** (`#2dd4bf`) for primary actions and progress
- **Gold accent** (`#d4a843`) for XP and achievements
- **Glassmorphism** cards with subtle borders and backdrop blur
- **Spring-based animations** via Framer Motion for premium feel
- **Editorial typography** with clean hierarchy and generous spacing

---

## 📊 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **UI Library** | shadcn/ui, Radix UI primitives |
| **Animations** | Framer Motion (spring physics) |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas + Mongoose ODM |
| **Auth** | Passport.js (Google OAuth), JWT, bcrypt |
| **AI** | Google Gemini API, OpenRouter (fallback) |
| **Email** | Resend (HTTP API) |
| **Hosting** | Vercel (frontend), Render (backend) |

---

## 👨‍💻 Author

**Sachin Pareek**
- GitHub: [@SachinPareek1](https://github.com/SachinPareek1)

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

<div align="center">

**⚡ Built with discipline. Powered by streaks. ⚡**

[Live Demo](https://forgestreak.vercel.app) · [Report Bug](https://github.com/SachinPareek1/StreakForge/issues) · [Request Feature](https://github.com/SachinPareek1/StreakForge/issues)

</div>
