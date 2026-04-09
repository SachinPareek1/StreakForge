# StreakForge Backend

Express + MongoDB backend for the StreakForge gamified habit platform.

## Quick Start

```bash
cd server
cp .env.example .env
# Fill in your .env values (see below)
npm install
npm run dev
```

## Environment Variables

| Variable | Description | Where to get it |
|----------|-------------|-----------------|
| `MONGODB_URI` | MongoDB connection string | [MongoDB Atlas](https://cloud.mongodb.com) or local `mongodb://localhost:27017/streakforge` |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | Same as above |
| `SESSION_SECRET` | Random string for session encryption | Generate with `openssl rand -base64 32` |
| `OPENROUTER_API_KEY` | API key for AI Coach | [OpenRouter](https://openrouter.ai/keys) |
| `CLIENT_URL` | Frontend URL for CORS | Default: `http://localhost:5173` |
| `PORT` | Server port | Default: `3001` |

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create a new project or select existing
3. Enable "Google+ API" or "Google People API"
4. Create OAuth 2.0 credentials (Web application)
5. Add authorized redirect URI: `http://localhost:3001/api/auth/google/callback`
6. Copy Client ID and Client Secret to `.env`

## API Endpoints

### Auth
- `GET /api/auth/google` — Start Google OAuth flow
- `GET /api/auth/session` — Get current session
- `POST /api/auth/signout` — Sign out

### Habits
- `GET /api/habits` — List user's habits
- `POST /api/habits` — Create habit `{ title, description, targetMinutes }`
- `DELETE /api/habits/:id` — Delete habit

### Logs
- `GET /api/logs/today` — Get today's logs
- `POST /api/logs` — Complete habit `{ habitId, minutesCompleted }`

### User
- `GET /api/user/profile` — Get profile
- `GET /api/user/leaderboard` — Top 50 users
- `GET /api/user/analytics` — Weekly analytics

### AI Coach
- `POST /api/ai/coach` — Chat `{ message }` (rate limited: 20/min)

### Admin (ADMIN role only)
- `GET /api/admin/users` — All users
- `PATCH /api/admin/users/:userId/xp` — Adjust XP `{ xp }`
- `GET /api/admin/analytics` — System stats

## Architecture

```
server/
├── config/
│   ├── db.js          # MongoDB connection
│   └── passport.js    # Google OAuth strategy
├── middleware/
│   └── auth.js        # requireAuth, requireAdmin
├── models/
│   ├── User.js
│   ├── Habit.js
│   ├── HabitLog.js
│   └── AIReflection.js
├── routes/
│   ├── auth.js
│   ├── habits.js
│   ├── logs.js
│   ├── user.js
│   ├── ai.js
│   └── admin.js
├── utils/
│   └── xp.js          # XP & level calculation
├── index.js           # Entry point
├── .env.example
└── package.json
```
