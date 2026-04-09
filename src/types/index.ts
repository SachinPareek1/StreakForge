export interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  role: "ADMIN" | "USER";
  totalXP: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  createdAt: string;
}

export interface Habit {
  _id: string;
  userId: string;
  title: string;
  description: string;
  targetMinutes: number;
  scheduledTime?: string;
  category?: string;
  icon?: string;
  createdAt: string;
}

export interface HabitLog {
  _id: string;
  userId: string;
  habitId: string;
  minutesCompleted: number;
  completedAt: string;
  xpEarned: number;
  newAchievements?: Achievement[];
}

export interface AIReflection {
  _id: string;
  userId: string;
  question: string;
  answer: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface LeaderboardEntry {
  name: string;
  avatar?: string;
  totalXP: number;
  level: number;
  currentStreak: number;
  rank: number;
  isYou?: boolean;
}

export interface WeeklyDay {
  date: string;
  xp: number;
  minutes: number;
  completions: number;
}

export interface AnalyticsData {
  weeklyData: WeeklyDay[];
  weeklyXP: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
}

export interface HabitSession {
  sessionId: string;
  habitId: string;
  declaredGoal: string;
  startedAt: string;
  endedAt?: string;
  minutesFocused: number;
  baseXP: number;
  bonusXP: number;
  quizAttempted: boolean;
  quizScore: number;
  quizTotal: number;
}

export interface UnlockedAchievement {
  key: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
}

export interface SessionStopResult {
  sessionId: string;
  minutesFocused: number;
  baseXP: number;
  totalXP: number;
  level: number;
  currentStreak: number;
  newlyUnlocked?: UnlockedAchievement[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
}

export interface QuizResult {
  score: number;
  total: number;
  bonusXP: number;
  correctAnswers: number[];
  newlyUnlocked?: UnlockedAchievement[];
}

// ─── Achievements & Social ───

export interface Achievement {
  key: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface PartnerSearchResult {
  userId: string;
  name: string;
  avatar: string;
  level: number;
}

export interface PendingPartnerRequest {
  id: string;
  from: {
    name: string;
    avatar: string;
    level: number;
  };
  sentAt: string;
}

export interface ActivePartner {
  partnershipId: string;
  name: string;
  avatar: string;
  level: number;
  currentStreak: number;
  completedToday: number;
  since: string;
}
