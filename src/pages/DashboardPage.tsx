import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { habitsAPI, logsAPI, userAPI } from "@/api/client";
import { XPFloat, LevelUpModal } from "@/components/XPComponents";
import EmptyState from "@/components/EmptyState";
import Skeleton from "@/components/Skeleton";
import HabitTimer from "@/components/HabitTimer";
import QuizModal from "@/components/QuizModal";
import AchievementPopup from "@/components/AchievementPopup";
import { useReminders, requestNotificationPermission } from "@/hooks/useReminders";
import type { Habit, HabitLog, User, SessionStopResult } from "@/types";

// Animated counter hook for dashboard stats
function useAnimatedNumber(target: number, duration = 800) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.max(1, Math.ceil(target / (duration / 16)));
    const timer = setInterval(() => {
      start = Math.min(start + step, target);
      setValue(start);
      if (start >= target) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return value;
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const CATEGORIES = ["Health", "Learning", "Fitness", "Mindfulness", "Productivity", "Creative", "Social"];

// Stitch category colors — left bar + badge
const catColors: Record<string, { bar: string; bg: string; text: string; glow: string }> = {
  Mindfulness: { bar: "#6366f1", bg: "rgba(99,102,241,0.10)", text: "#818cf8", glow: "rgba(99,102,241,0.8)" },
  Learning: { bar: "#f59e0b", bg: "rgba(245,158,11,0.10)", text: "#fbbf24", glow: "rgba(245,158,11,0.8)" },
  Fitness: { bar: "#f43f5e", bg: "rgba(244,63,94,0.10)", text: "#fb7185", glow: "rgba(244,63,94,0.8)" },
  Health: { bar: "#ec4899", bg: "rgba(236,72,153,0.10)", text: "#f472b6", glow: "rgba(236,72,153,0.8)" },
  Productivity: { bar: "#a855f7", bg: "rgba(168,85,247,0.10)", text: "#c084fc", glow: "rgba(168,85,247,0.8)" },
  Creative: { bar: "#06b6d4", bg: "rgba(6,182,212,0.10)", text: "#22d3ee", glow: "rgba(6,182,212,0.8)" },
  Social: { bar: "#3b82f6", bg: "rgba(59,130,246,0.10)", text: "#60a5fa", glow: "rgba(59,130,246,0.8)" },
};
const defaultCat = { bar: "#2dd4bf", bg: "rgba(45,212,191,0.10)", text: "#2dd4bf", glow: "rgba(45,212,191,0.8)" };

// Material Symbols mapping for category icons
const catIcons: Record<string, string> = {
  Mindfulness: "self_improvement",
  Learning: "menu_book",
  Fitness: "fitness_center",
  Health: "favorite",
  Productivity: "code",
  Creative: "palette",
  Social: "group",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [todayLogs, setTodayLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [floatingXP, setFloatingXP] = useState<{ id: string; xp: number } | null>(null);
  const [showNewHabit, setShowNewHabit] = useState(false);
  const [newHabit, setNewHabit] = useState({ title: "", description: "", targetMinutes: "30", scheduledTime: "", category: "" });
  const [creating, setCreating] = useState(false);
  const [activeTimer, setActiveTimer] = useState<{ habitId: string; title: string; minutes: number } | null>(null);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted"
  );

  const [quizSessionId, setQuizSessionId] = useState<string | null>(null);
  const [sessionResult, setSessionResult] = useState<SessionStopResult | null>(null);
  const [newAchievements, setNewAchievements] = useState<any[]>([]);
  useReminders(habits);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [p, h, l] = await Promise.all([userAPI.profile(), habitsAPI.list(), logsAPI.today()]);
      setProfile(p); setHabits(h); setTodayLogs(l); setError(null);
    } catch { setError("Connect your backend to see real data"); }
    finally { setLoading(false); }
  };

  const handleStartTimer = (habitId: string, title: string, minutes: number) => {
    setActiveTimer({ habitId, title, minutes });
  };
  const handleSessionComplete = (result: SessionStopResult, sessionId: string) => {
    setSessionResult(result); setActiveTimer(null);
    setFloatingXP({ id: result.sessionId, xp: result.baseXP });
    setTimeout(() => setFloatingXP(null), 1500);
    logsAPI.today().then(setTodayLogs).catch(() => { });
    const oldLevel = profile?.level || 1;
    if (result.level > oldLevel) setLevelUp(result.level);
    setProfile((prev) => prev ? { ...prev, totalXP: result.totalXP, level: result.level, currentStreak: result.currentStreak } : prev);
    setQuizSessionId(sessionId);
    // Check for new achievements from the session result
    if ((result as any).newAchievements && (result as any).newAchievements.length > 0) {
      setNewAchievements((result as any).newAchievements);
    }
  };
  const handleTimerCancel = () => { setActiveTimer(null); loadData(); };
  const handleQuizComplete = (bonusXP: number) => {
    setQuizSessionId(null);
    if (bonusXP > 0) {
      setProfile((prev) => prev ? { ...prev, totalXP: prev.totalXP + bonusXP } : prev);
      userAPI.profile().then(setProfile).catch(() => { });
    }
  };
  const handleQuizSkip = () => { setQuizSessionId(null); };
  const handleDeleteHabit = async (id: string) => {
    try { await habitsAPI.delete(id); setHabits((prev) => prev.filter((h) => h._id !== id)); } catch { }
  };
  const handleCreateHabit = async () => {
    if (!newHabit.title.trim()) return;
    try {
      setCreating(true);
      const mins = Math.max(1, Math.min(480, parseInt(newHabit.targetMinutes) || 30));
      const habit = await habitsAPI.create({ title: newHabit.title, description: newHabit.description, targetMinutes: mins, scheduledTime: newHabit.scheduledTime || undefined, category: newHabit.category || undefined });
      setHabits((prev) => [...prev, habit]);
      setNewHabit({ title: "", description: "", targetMinutes: "30", scheduledTime: "", category: "" });
      setShowNewHabit(false);
    } catch { } finally { setCreating(false); }
  };
  const handleEnableNotifications = async () => {
    requestNotificationPermission();
    const result = await Notification.requestPermission();
    setNotificationsEnabled(result === "granted");
  };

  const isCompleted = (habitId: string) => todayLogs.some((l) => l.habitId === habitId);
  const todayXP = todayLogs.reduce((sum, l) => sum + l.xpEarned, 0);
  const completedCount = todayLogs.length;
  const totalHabits = habits.length;
  const xpForLevel = (level: number) => level * 100;

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const dateStr = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const xpProgress = profile ? (profile.totalXP % xpForLevel(profile.level + 1)) : 0;
  const xpMax = xpForLevel((profile?.level || 0) + 1);
  const xpPercent = xpMax > 0 ? (xpProgress / xpMax) * 100 : 0;
  const animatedTodayXP = useAnimatedNumber(todayXP);
  const animatedStreak = useAnimatedNumber(profile?.currentStreak || 0, 600);

  if (loading) {
    return (
      <div className="p-4 lg:p-8 pb-24 lg:pb-8 space-y-4 max-w-[1400px] mx-auto">
        <Skeleton className="h-24 w-full" />
        <div className="flex gap-3"><Skeleton className="h-32 w-32 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/2" /></div></div>
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 lg:p-8 pb-24 lg:pb-8">
        <EmptyState
          icon={<span className="material-symbols-outlined text-[32px] text-[#2dd4bf]">local_fire_department</span>}
          title="Backend Not Connected"
          description={error}
          action={<p className="text-xs text-slate-400">Set <code className="font-mono bg-white/5 px-1 py-0.5 rounded">VITE_API_URL</code> in your env</p>}
        />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 pb-24 lg:pb-8 max-w-[1400px] mx-auto relative">
      {/* Background Glows — Stitch */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#2dd4bf]/5 to-transparent pointer-events-none" />
      <div className="absolute top-10 right-10 w-96 h-96 bg-[#2dd4bf]/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-[#d4a843]/5 rounded-full blur-[80px] pointer-events-none" />

      <motion.div variants={container} initial="hidden" animate="show" className="relative z-10 flex flex-col gap-5 md:gap-8">
        {/* Hero Section — Stitch desktop dashboard */}
        <motion.header variants={item} className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
          <div className="flex flex-col gap-2">
            <p className="text-slate-400 font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">wb_sunny</span>
              {dateStr}
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-5xl font-bold text-white tracking-tight">
              {getGreeting()}, {profile?.name?.split(" ")[0] || "Forger"}
            </h1>
          </div>

          {/* Gamification HUD — Mobile: compact 2-row layout */}
          <div className="sm:hidden glass-panel rounded-2xl p-4 w-full shadow-[0_4px_30px_rgba(0,0,0,0.1)]">
            {/* Row 1: Level + Streak side by side */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-[#d4a843] blur-lg opacity-25 rounded-full" />
                  <div className="relative size-12 rounded-full border-2 border-[#d4a843]/50 bg-gradient-to-b from-[#2a220f] to-[#0a0f1e] flex flex-col items-center justify-center shadow-[0_0_15px_rgba(212,168,67,0.3)]">
                    <span className="text-[8px] text-[#d4a843] font-bold uppercase tracking-wider leading-none">Lvl</span>
                    <span className="text-lg font-bold text-white leading-none">{profile?.level || 1}</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white leading-tight">{xpProgress} <span className="text-slate-500 font-normal text-xs">/ {xpMax} XP</span></p>
                  <p className="text-[11px] text-slate-400">{xpMax - xpProgress} XP to next level</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/15 rounded-xl px-3 py-2">
                <span className="material-symbols-outlined fill-1 text-orange-500 text-xl">local_fire_department</span>
                <div className="flex flex-col items-center">
                  <span className="text-lg font-bold text-white leading-none">{profile?.currentStreak || 0}</span>
                  <span className="text-[9px] font-semibold text-orange-400 uppercase tracking-wider">Streak</span>
                </div>
              </div>
            </div>
            {/* Row 2: XP bar full width */}
            <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden border border-white/5">
              <motion.div
                className="h-full bg-gradient-to-r from-[#2dd4bf] to-emerald-400 rounded-full shadow-[0_0_10px_rgba(43,212,189,0.5)]"
                initial={{ width: 0 }}
                animate={{ width: `${xpPercent}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* Gamification HUD — Desktop: original horizontal layout */}
          <div className="hidden sm:flex glass-panel rounded-2xl p-6 flex-row items-center gap-8 w-full xl:w-auto shadow-[0_4px_30px_rgba(0,0,0,0.1)]">
            {/* Level Badge */}
            <div className="relative group">
              <div className="absolute inset-0 bg-[#d4a843] blur-xl opacity-30 rounded-full group-hover:opacity-50 transition-opacity" />
              <div className="relative size-20 rounded-full border-2 border-[#d4a843]/50 bg-gradient-to-b from-[#2a220f] to-[#0a0f1e] flex flex-col items-center justify-center shadow-[0_0_20px_rgba(212,168,67,0.4)]">
                <span className="text-xs text-[#d4a843] font-medium uppercase tracking-wider">Level</span>
                <span className="text-2xl font-bold text-white">{profile?.level || 1}</span>
              </div>
            </div>

            {/* XP Progress */}
            <div className="flex-1 min-w-[280px]">
              <div className="flex justify-between items-end mb-2">
                <div>
                  <p className="text-sm font-medium text-white">Experience Points</p>
                  <p className="text-xs text-slate-400">{xpMax - xpProgress} XP to Level {(profile?.level || 0) + 1}</p>
                </div>
                <p className="text-sm font-bold text-[#2dd4bf]">{xpProgress} <span className="text-slate-500 font-normal">/ {xpMax} XP</span></p>
              </div>
              <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden border border-white/5">
                <motion.div
                  className="h-full bg-gradient-to-r from-[#2dd4bf] to-emerald-400 rounded-full shadow-[0_0_10px_rgba(43,212,189,0.5)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPercent}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
              </div>
            </div>

            {/* Streak Badge */}
            <div className="flex items-center gap-3 pl-4 border-l border-white/10">
              <div className="size-12 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500 border border-orange-500/20">
                <span className="material-symbols-outlined fill-1">local_fire_department</span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-white leading-none">{profile?.currentStreak || 0}</span>
                <span className="text-xs font-medium text-orange-400 uppercase tracking-wide">Day Streak</span>
              </div>
            </div>
          </div>
        </motion.header>

        {/* Daily Progress Summary */}
        {habits.length > 0 && (
          <motion.div variants={item} className="glass-panel rounded-2xl p-4 md:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#2dd4bf] text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>target</span>
                <span className="text-sm font-semibold text-white">Today's Progress</span>
              </div>
              <span className="text-xs font-bold text-[#2dd4bf]">{completedCount}/{totalHabits} Complete</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-white/5">
              <motion.div
                className="h-full rounded-full"
                style={{ background: completedCount === totalHabits && totalHabits > 0 ? "linear-gradient(to right, #22c55e, #4ade80)" : "linear-gradient(to right, #2dd4bf, #34d399)" }}
                initial={{ width: 0 }}
                animate={{ width: `${totalHabits > 0 ? (completedCount / totalHabits) * 100 : 0}%` }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </div>
            {completedCount === totalHabits && totalHabits > 0 && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>celebration</span>
                All quests completed! You earned {todayXP} XP today.
              </motion.p>
            )}
          </motion.div>
        )}

        {/* Today's Quests Section */}
        <section className="flex flex-col gap-6">
          <motion.div variants={item} className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-[#2dd4bf]">grid_view</span>
              Today's Quests
            </h2>
            <button
              onClick={() => setShowNewHabit(true)}
              className="bg-gradient-to-r from-[#2dd4bf] to-emerald-500 hover:to-emerald-400 text-black font-semibold py-2 sm:py-2.5 px-4 sm:px-6 rounded-lg shadow-[0_0_15px_rgba(43,212,189,0.3)] flex items-center gap-2 transition-transform hover:scale-105 active:scale-95 text-sm sm:text-base"
            >
              <span className="material-symbols-outlined">add</span>
              Add Habit
            </button>
          </motion.div>

          {/* Habits Grid — Stitch glass-card with left color bar */}
          {habits.length === 0 ? (
            <EmptyState
              title="No Quests Yet"
              description="Create your first habit to start earning XP"
              action={<button onClick={() => setShowNewHabit(true)} className="bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black font-semibold py-2.5 px-6 rounded-lg">Create Habit</button>}
            />
          ) : (
            <motion.div variants={container} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
              {habits.map((habit) => {
                const done = isCompleted(habit._id);
                const cc = catColors[habit.category || ""] || defaultCat;
                const pct = done ? 100 : 0;
                const icon = catIcons[habit.category || ""] || "star";
                return (
                  <motion.div
                    key={habit._id}
                    variants={item}
                    whileHover={{ y: -4, transition: { duration: 0.2 } }}
                    className={`rounded-2xl p-4 md:p-6 flex flex-col justify-between gap-4 md:gap-6 group relative overflow-hidden transition-all duration-300 ${done ? "ring-1 ring-emerald-500/20" : ""}`}
                    style={{
                      background: done ? "rgba(34,197,94,0.03)" : "rgba(255,255,255,0.03)",
                      backdropFilter: "blur(8px)",
                      border: done ? "1px solid rgba(34,197,94,0.15)" : "1px solid rgba(255,255,255,0.05)",
                    }}
                  >
                    <XPFloat xp={floatingXP?.id === habit._id ? floatingXP.xp : 0} show={floatingXP?.id === habit._id} />
                    {/* Left color bar */}
                    <div className="absolute top-0 left-0 w-1 h-full" style={{ background: cc.bar }} />

                    <div className="flex justify-between items-start">
                      <div className="flex flex-col gap-1">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider w-fit"
                          style={{ background: cc.bg, color: cc.text, border: `1px solid ${cc.bar}30` }}
                        >
                          {habit.category || "General"}
                        </span>
                        <h3 className="text-lg font-bold text-white group-hover:text-[#2dd4bf] transition-colors">{habit.title}</h3>
                      </div>
                      <div className="size-8 rounded-full border-2 border-white/10 flex items-center justify-center">
                        <span className="material-symbols-outlined text-slate-500 text-sm">{icon}</span>
                      </div>
                    </div>

                    {/* Progress ring + time — Stitch inline layout */}
                    <div className="flex items-center gap-4">
                      <div className="relative size-12 flex-shrink-0">
                        <svg className="size-full -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-slate-700"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none" stroke="currentColor" strokeWidth="3"
                          />
                          <path
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none" stroke={cc.bar} strokeWidth="3"
                            strokeDasharray={`${pct}, 100`}
                            style={{ filter: `drop-shadow(0 0 4px ${cc.glow})`, transition: "stroke-dasharray 0.6s ease" }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold" style={{ color: done ? "#2dd4bf" : "#94a3b8" }}>
                          {done ? <span className="material-symbols-outlined text-sm">check</span> : `${pct}%`}
                        </div>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-white">{habit.targetMinutes} min</span>
                        <span className="text-xs text-slate-500">{done ? "Completed" : "Goal today"}</span>
                      </div>
                    </div>

                    {/* Action button — Stitch */}
                    {!done ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleStartTimer(habit._id, habit.title, habit.targetMinutes)}
                          className="flex-1 py-2 rounded-lg border border-[#2dd4bf]/30 text-[#2dd4bf] text-sm font-medium hover:bg-[#2dd4bf] hover:text-black transition-all group-hover:shadow-[0_0_15px_rgba(43,212,189,0.3)] flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                          Start Session
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(habit._id)}
                          className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-slate-500 hover:text-red-400 text-lg">delete</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-semibold flex items-center justify-center gap-2">
                          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                          Completed
                        </div>
                        <button
                          onClick={() => handleDeleteHabit(habit._id)}
                          className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-slate-500 hover:text-red-400 text-lg">delete</span>
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </section>

        {/* Bottom Stats Row — Stitch glass-panel */}
        <motion.section variants={item} className="mt-auto pt-6 border-t border-white/5 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <motion.div whileHover={{ scale: 1.02, transition: { duration: 0.2 } }} className="glass-panel rounded-xl p-5 flex items-center gap-4 hover:border-[#2dd4bf]/20 transition-colors">
            <div className="size-10 md:size-12 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            </div>
            <div>
              <p className="text-slate-400 text-sm font-medium">Sessions Completed</p>
              <p className="text-xl md:text-2xl font-bold text-white">{completedCount} <span className="text-slate-600 text-base md:text-lg font-normal">/ {totalHabits}</span></p>
            </div>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02, transition: { duration: 0.2 } }} className="glass-panel rounded-xl p-5 flex items-center gap-4 hover:border-[#2dd4bf]/20 transition-colors">
            <div className="size-10 md:size-12 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
            </div>
            <div>
              <p className="text-slate-400 text-sm font-medium">XP Earned Today</p>
              <p className="text-2xl font-bold text-white">+{animatedTodayXP} {todayXP > 0 && <span className="text-sm font-normal text-green-400 ml-1">▲ {Math.round(todayXP / Math.max(1, totalHabits * 25) * 100)}%</span>}</p>
            </div>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02, transition: { duration: 0.2 } }} className="glass-panel rounded-xl p-5 flex items-center gap-4 hover:border-[#2dd4bf]/20 transition-colors">
            <div className="size-10 md:size-12 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>calendar_month</span>
            </div>
            <div>
              <p className="text-slate-400 text-sm font-medium">Current Streak</p>
              <p className="text-2xl font-bold text-white">{animatedStreak} <span className="text-slate-600 text-lg font-normal">Days</span></p>
            </div>
          </motion.div>
        </motion.section>
      </motion.div>

      {/* Timer Modal */}
      <AnimatePresence>
        {activeTimer && (
          <HabitTimer habitId={activeTimer.habitId} targetMinutes={activeTimer.minutes} habitTitle={activeTimer.title} onComplete={handleSessionComplete} onCancel={handleTimerCancel} />
        )}
      </AnimatePresence>

      {/* Quiz Modal */}
      <AnimatePresence>
        {quizSessionId && (
          <QuizModal sessionId={quizSessionId} onComplete={handleQuizComplete} onSkip={handleQuizSkip} />
        )}
      </AnimatePresence>

      {/* Level Up Modal */}
      <LevelUpModal show={!!levelUp} level={levelUp || 1} onClose={() => setLevelUp(null)} />

      {/* Achievement Popup */}
      <AnimatePresence>
        {newAchievements.length > 0 && (
          <AchievementPopup achievements={newAchievements} onDismiss={() => setNewAchievements([])} />
        )}
      </AnimatePresence>

      {/* New Habit Modal — Stitch glass styling */}
      <AnimatePresence>
        {showNewHabit && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowNewHabit(false)}
          >
            <motion.div
              initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="glass-panel rounded-2xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-white mb-4">New Habit</h3>
              <div className="space-y-3">
                <input placeholder="Habit title" value={newHabit.title} onChange={(e) => setNewHabit((p) => ({ ...p, title: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd4bf]/30" />
                <input placeholder="Description (optional)" value={newHabit.description} onChange={(e) => setNewHabit((p) => ({ ...p, description: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dd4bf]/30" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block font-medium">Duration (minutes)</label>
                    <div className="flex items-center gap-0 rounded-xl bg-white/5 border border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-[#2dd4bf]/30">
                      <button type="button" onClick={() => setNewHabit((p) => ({ ...p, targetMinutes: String(Math.max(1, (parseInt(p.targetMinutes) || 0) - 5)) }))}
                        className="px-3 py-2.5 text-slate-400 hover:text-white hover:bg-white/5 transition-colors border-r border-white/10">
                        <span className="material-symbols-outlined text-base">remove</span>
                      </button>
                      <input
                        type="text" inputMode="numeric" pattern="[0-9]*"
                        value={newHabit.targetMinutes}
                        onChange={(e) => { const v = e.target.value.replace(/[^0-9]/g, ''); setNewHabit((p) => ({ ...p, targetMinutes: v })); }}
                        onBlur={() => { const n = parseInt(newHabit.targetMinutes) || 1; setNewHabit((p) => ({ ...p, targetMinutes: String(Math.max(1, Math.min(480, n))) })); }}
                        className="flex-1 text-center bg-transparent text-white text-sm font-semibold focus:outline-none py-2.5 w-0 min-w-0"
                      />
                      <button type="button" onClick={() => setNewHabit((p) => ({ ...p, targetMinutes: String(Math.min(480, (parseInt(p.targetMinutes) || 0) + 5)) }))}
                        className="px-3 py-2.5 text-slate-400 hover:text-white hover:bg-white/5 transition-colors border-l border-white/10">
                        <span className="material-symbols-outlined text-base">add</span>
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block font-medium">Reminder time</label>
                    <div className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-3 focus-within:ring-2 focus-within:ring-[#2dd4bf]/30">
                      <span className="material-symbols-outlined text-slate-400 text-lg">schedule</span>
                      <input type="time" value={newHabit.scheduledTime} onChange={(e) => setNewHabit((p) => ({ ...p, scheduledTime: e.target.value }))} className="flex-1 bg-transparent text-white text-sm py-2.5 focus:outline-none [color-scheme:dark]" />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">Category</label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => (
                      <button key={cat} type="button" onClick={() => setNewHabit((p) => ({ ...p, category: p.category === cat ? "" : cat }))}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${newHabit.category === cat ? "bg-[#2dd4bf] text-black shadow-[0_0_10px_rgba(45,212,191,0.3)]" : "bg-white/5 text-slate-400 hover:text-white border border-white/10"}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-5">
                <button onClick={() => setShowNewHabit(false)} className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-medium hover:bg-white/10 transition-colors">Cancel</button>
                <button onClick={handleCreateHabit} disabled={creating || !newHabit.title.trim()} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black font-bold text-sm disabled:opacity-50 transition-all hover:shadow-[0_0_15px_rgba(45,212,191,0.3)]">
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
