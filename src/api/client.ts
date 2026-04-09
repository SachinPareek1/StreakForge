import { z } from "zod";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// --- Input Validation Schemas ---
const CreateHabitSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500),
  targetMinutes: z.number().int().min(1).max(480),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  category: z.string().trim().max(50).optional(),
});

const CompleteLogSchema = z.object({
  habitId: z.string().trim().min(1).max(100),
  minutesCompleted: z.number().int().min(1).max(1440),
});

const ChatMessageSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

const AdjustXPSchema = z.object({
  userId: z.string().trim().min(1).max(100),
  xp: z.number().int().min(-10000).max(10000),
});

// --- User-friendly error mapping ---
const getUserFriendlyError = (status: number): string => {
  const errorMap: Record<number, string> = {
    400: "Invalid request. Please check your input.",
    401: "Please sign in to continue.",
    403: "You don't have permission for this action.",
    404: "The requested resource was not found.",
    409: "Already completed today.",
    429: "Too many requests. Please try again later.",
  };
  return errorMap[status] || "Something went wrong. Please try again later.";
};

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  // Include JWT from localStorage if available
  const token = localStorage.getItem("streakforge_token");
  const authHeaders: Record<string, string> = {};
  if (token) {
    authHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
      ...options?.headers,
    },
    credentials: "include",
  });

  if (!res.ok) {
    // Try to get the actual error message from the server response
    let serverMessage = "";
    try {
      const errorBody = await res.json();
      serverMessage = errorBody?.message || "";
    } catch {
      // Response wasn't JSON, use generic message
    }
    throw new Error(serverMessage || getUserFriendlyError(res.status));
  }

  return res.json();
}

// Auth
export const authAPI = {
  getSession: () => request<{ user: import("@/types").User | null }>("/auth/session"),
  signOut: () => request<void>("/auth/signout", { method: "POST" }),
  exchangeCode: (code: string) =>
    request<{ token: string }>("/auth/exchange", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ message: string; requiresVerification: boolean }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ token: string; user: import("@/types").User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  resendVerification: (email: string) =>
    request<{ message: string }>("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  verifyOTP: (email: string, otp: string) =>
    request<{ message: string; token: string; user: import("@/types").User }>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    }),
  sendPasswordOTP: () =>
    request<{ message: string }>("/auth/send-password-otp", {
      method: "POST",
    }),
};

// Habits
export const habitsAPI = {
  list: () => request<import("@/types").Habit[]>("/habits"),
  create: (data: { title: string; description: string; targetMinutes: number; scheduledTime?: string; category?: string; icon?: string }) => {
    const validated = CreateHabitSchema.parse(data);
    return request<import("@/types").Habit>("/habits", {
      method: "POST",
      body: JSON.stringify({ ...validated, icon: data.icon }),
    });
  },
  update: (id: string, data: Partial<{ title: string; description: string; targetMinutes: number; scheduledTime: string; category: string; icon: string }>) => {
    const safeId = z.string().trim().min(1).max(100).parse(id);
    return request<import("@/types").Habit>(`/habits/${encodeURIComponent(safeId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
  delete: (id: string) => {
    const safeId = z.string().trim().min(1).max(100).parse(id);
    return request<void>(`/habits/${encodeURIComponent(safeId)}`, { method: "DELETE" });
  },
};

// Habit Logs
export const logsAPI = {
  today: () => request<import("@/types").HabitLog[]>("/logs/today"),
  complete: (data: { habitId: string; minutesCompleted: number }) => {
    const validated = CompleteLogSchema.parse(data);
    return request<import("@/types").HabitLog>("/logs", {
      method: "POST",
      body: JSON.stringify(validated),
    });
  },
};

// User
export const userAPI = {
  profile: () => request<import("@/types").User>("/user/profile"),
  leaderboard: () => request<import("@/types").LeaderboardEntry[]>("/user/leaderboard"),
  analytics: () => request<import("@/types").AnalyticsData>("/user/analytics"),
  toggleEmailNotifications: (enabled: boolean) =>
    request<{ emailNotifications: boolean }>("/user/email-notifications", {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }),
  setPassword: (password: string) =>
    request<{ message: string; hasPassword: boolean }>("/user/set-password", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
};

// AI Coach
export const aiAPI = {
  chat: (message: string) => {
    const validated = ChatMessageSchema.parse({ message });
    return request<{ reply: string }>("/ai/coach", {
      method: "POST",
      body: JSON.stringify(validated),
    });
  },
  history: () => request<import("@/types").ChatMessage[]>("/ai/history"),
  clearHistory: () => request<{ message: string }>("/ai/history", { method: "DELETE" }),
};

// Sessions
export const sessionAPI = {
  start: (habitId: string, declaredGoal: string) =>
    request<import("@/types").HabitSession>("/session/start", {
      method: "POST",
      body: JSON.stringify({ habitId, declaredGoal }),
    }),
  stop: (sessionId: string) =>
    request<import("@/types").SessionStopResult>("/session/stop", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    }),
  generateQuiz: (sessionId: string) =>
    request<{ questions: import("@/types").QuizQuestion[] }>("/session/quiz/generate", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    }),
  submitQuiz: (sessionId: string, answers: number[]) =>
    request<import("@/types").QuizResult>("/session/quiz/submit", {
      method: "POST",
      body: JSON.stringify({ sessionId, answers }),
    }),
};

// Admin
export const adminAPI = {
  users: () => request<import("@/types").User[]>("/admin/users"),
  adjustXP: (userId: string, xp: number) => {
    const validated = AdjustXPSchema.parse({ userId, xp });
    return request<import("@/types").User>(`/admin/users/${encodeURIComponent(validated.userId)}/xp`, {
      method: "PATCH",
      body: JSON.stringify({ xp: validated.xp }),
    });
  },
  resetStreak: (userId: string) =>
    request<import("@/types").User>(`/admin/users/${encodeURIComponent(userId)}/reset-streak`, {
      method: "POST",
    }),
  toggleRole: (userId: string, role: "ADMIN" | "USER") =>
    request<import("@/types").User>(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
  analytics: () =>
    request<{ totalUsers: number; totalXP: number; activeToday: number; avgStreak: number; dailyActive: { date: string; users: number }[] }>(
      "/admin/analytics"
    ),
  recentActivity: () =>
    request<{ _id: string; userName: string; userAvatar: string | null; habitTitle: string; xpEarned: number; minutesCompleted: number; completedAt: string }[]>(
      "/admin/recent-activity"
    ),
};

// Social (Achievements + Partners)
export const socialAPI = {
  // Achievements
  achievements: () => request<import("@/types").Achievement[]>("/social/achievements"),
  checkAchievements: () => request<{ newlyUnlocked: import("@/types").Achievement[] }>("/social/achievements/check", { method: "POST" }),

  // Partnerships
  searchPartners: (q: string) =>
    request<import("@/types").PartnerSearchResult[]>(`/social/partners/search?q=${encodeURIComponent(q)}`),
  requestPartner: (recipientId: string) =>
    request<{ message: string }>("/social/partners/request", {
      method: "POST",
      body: JSON.stringify({ recipientId }),
    }),
  pendingRequests: () => request<import("@/types").PendingPartnerRequest[]>("/social/partners/pending"),
  respondToRequest: (id: string, action: "accept" | "decline") =>
    request<{ message: string }>(`/social/partners/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    }),
  activePartners: () => request<import("@/types").ActivePartner[]>("/social/partners"),
  removePartner: (id: string) =>
    request<{ message: string }>(`/social/partners/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

// Notifications
export const notificationAPI = {
  subscribe: (subscription: PushSubscriptionJSON) =>
    request<{ message: string }>("/notifications/subscribe", {
      method: "POST",
      body: JSON.stringify({ subscription }),
    }),
  unsubscribe: (endpoint: string) =>
    request<{ message: string }>("/notifications/unsubscribe", {
      method: "POST",
      body: JSON.stringify({ endpoint }),
    }),
  status: () => request<{ subscribed: boolean }>("/notifications/status"),
};
