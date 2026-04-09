import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { authAPI, userAPI, socialAPI } from "@/api/client";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Skeleton from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import type { User, Achievement } from "@/types";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

// Icon mapping for achievement keys — original Stitch style (solid gradient circles)
const ACHIEVEMENT_ICONS: Record<string, { icon: string; gradient: string; iconColor: string }> = {
  streak_3: { icon: "local_fire_department", gradient: "from-orange-600 to-yellow-500", iconColor: "text-white" },
  streak_7: { icon: "local_fire_department", gradient: "from-teal-600 to-emerald-500", iconColor: "text-white" },
  streak_14: { icon: "fitness_center", gradient: "from-blue-600 to-cyan-500", iconColor: "text-white" },
  streak_30: { icon: "emoji_events", gradient: "from-yellow-600 to-amber-400", iconColor: "text-white" },
  streak_100: { icon: "workspace_premium", gradient: "from-purple-600 to-pink-500", iconColor: "text-white" },
  xp_100: { icon: "military_tech", gradient: "from-yellow-600 to-orange-500", iconColor: "text-white" },
  xp_500: { icon: "star_half", gradient: "from-amber-600 to-orange-400", iconColor: "text-white" },
  xp_1000: { icon: "diamond", gradient: "from-cyan-600 to-blue-500", iconColor: "text-white" },
  xp_5000: { icon: "verified", gradient: "from-red-600 to-orange-500", iconColor: "text-white" },
  level_5: { icon: "trending_up", gradient: "from-green-600 to-emerald-500", iconColor: "text-white" },
  level_10: { icon: "rocket_launch", gradient: "from-blue-600 to-violet-500", iconColor: "text-white" },
  first_session: { icon: "flag", gradient: "from-blue-600 to-purple-500", iconColor: "text-white" },
  sessions_10: { icon: "filter_10", gradient: "from-indigo-600 to-blue-500", iconColor: "text-white" },
  sessions_50: { icon: "military_tech", gradient: "from-yellow-600 to-amber-400", iconColor: "text-white" },
  quiz_ace: { icon: "psychology", gradient: "from-purple-600 to-pink-500", iconColor: "text-white" },
  night_owl: { icon: "dark_mode", gradient: "from-indigo-600 to-blue-500", iconColor: "text-white" },
  early_bird: { icon: "wb_sunny", gradient: "from-yellow-500 to-orange-500", iconColor: "text-white" },
  habits_5: { icon: "checklist", gradient: "from-teal-600 to-green-500", iconColor: "text-white" },
};

export default function ProfilePage() {
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [totalSessions, setTotalSessions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [emailNotif, setEmailNotif] = useState(false);
  const [emailToggleLoading, setEmailToggleLoading] = useState(false);
  const [darkModeHover, setDarkModeHover] = useState(false);

  // Password flow: collapsed → password → otp → success
  type PwdStep = "collapsed" | "password" | "otp" | "success";
  const [pwdStep, setPwdStep] = useState<PwdStep>("collapsed");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [hasPassword, setHasPassword] = useState(false);
  const [pwdOtp, setPwdOtp] = useState(["" ,"", "", "", "", ""]);
  const pwdOtpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    Promise.all([
      userAPI.profile(),
      userAPI.analytics().catch(() => null),
      socialAPI.achievements().catch(() => []),
    ])
      .then(([p, analytics, achs]) => {
        setProfile(p);
        setEmailNotif(!!(p as any).emailNotifications);
        setHasPassword(!!(p as any).hasPassword);
        if (analytics) setTotalSessions(analytics.totalCompletions || 0);
        if (achs) setAchievements(achs);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const handleSignOut = async () => {
    try {
      await authAPI.signOut();
    } catch { }
    localStorage.removeItem("streakforge_token");
    window.location.href = "/";
  };

  const xpForLevel = (level: number) => level * 100;

  if (loading) {
    return (
      <div className="p-8 lg:p-12 space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-6">
          <Skeleton className="w-28 h-28 rounded-full" />
          <div className="space-y-3 flex-1">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 lg:p-12">
        <EmptyState title="Profile Unavailable" description="Connect your backend to view your profile" />
      </div>
    );
  }

  const currentLevelXP = profile ? profile.totalXP % xpForLevel(profile.level + 1) : 0;
  const nextLevelXP = xpForLevel((profile?.level || 0) + 1);
  const progressPct = profile ? (currentLevelXP / nextLevelXP) * 100 : 0;


  const handleEmailToggle = async () => {
    setEmailToggleLoading(true);
    try {
      const newState = !emailNotif;
      await userAPI.toggleEmailNotifications(newState);
      setEmailNotif(newState);
    } catch (err) {
      console.error("Failed to toggle email notifications", err);
    } finally {
      setEmailToggleLoading(false);
    }
  };


  return (
    <main className="flex-1 flex flex-col h-screen overflow-y-auto relative scroll-smooth">
      {/* Background Gradient Decoration — Stitch */}
      <div className="absolute top-0 left-0 w-full h-[400px] bg-gradient-to-b from-[#13eccf05] to-transparent pointer-events-none" />

      <div className="w-full max-w-6xl mx-auto p-4 md:p-8 lg:p-12 pb-24 lg:pb-12 flex flex-col gap-6 md:gap-10 z-10">
        {/* 1. Profile Header — Stitch exact */}
        <motion.section
          variants={container}
          initial="hidden"
          animate="show"
          className="flex flex-col gap-8 items-center md:items-start md:flex-row md:justify-between"
        >
          <div className="flex flex-col gap-6 items-center md:items-start text-center md:text-left md:flex-row">
            {/* Avatar — Stitch: size-28 gradient ring with inner dark circle */}
            <motion.div variants={item} className="relative group">
              <div className="size-20 md:size-28 rounded-full bg-gradient-to-tr from-[#0eac96] to-[#13eccf] p-1 shadow-[0_0_20px_rgba(19,236,207,0.15)] transition-transform duration-300 group-hover:scale-105">
                <div className="w-full h-full rounded-full bg-[#0d1221] flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#13eccf]/20 to-transparent opacity-50" />
                  {profile?.avatar ? (
                    <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl md:text-4xl font-bold text-[#13eccf] font-display relative z-10">
                      {profile?.name?.charAt(0) || "?"}
                    </span>
                  )}
                </div>
              </div>
              {/* Edit icon — Stitch */}
              <div className="absolute bottom-1 right-1 bg-[#0a0f1e] rounded-full p-1.5 border border-white/[0.08] shadow-lg">
                <span className="material-symbols-outlined text-[#13eccf] text-sm">edit</span>
              </div>
            </motion.div>

            {/* User Info — Stitch */}
            <motion.div variants={item} className="flex flex-col gap-1 pt-2">
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{profile?.name}</h2>
              <div className="flex items-center justify-center md:justify-start gap-2 text-slate-400 text-sm">
                <span>{profile?.email}</span>
                <span className="size-1 rounded-full bg-slate-600" />
                <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-full px-2 py-0.5">
                  <svg className="w-3 h-3" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  <span className="text-xs font-medium text-slate-300">Google</span>
                </div>
              </div>

              {/* Mobile Level bar */}
              {profile && (
                <div className="flex md:hidden flex-col gap-2 mt-4 w-full max-w-xs">
                  <div className="flex justify-between items-end">
                    <div className="flex items-center gap-2 text-yellow-400 font-bold">
                      <span className="material-symbols-outlined fill-1 text-yellow-400">military_tech</span>
                      <span>Level {profile.level}</span>
                    </div>
                    <span className="text-xs text-slate-400">{currentLevelXP} / {nextLevelXP} XP</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                    <motion.div
                      className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 1 }}
                      style={{ boxShadow: "0 0 10px rgba(250,204,21,0.5)" }}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Level & XP Box (Desktop) — Stitch */}
          {profile && (
            <motion.div
              variants={item}
              className="hidden md:flex flex-col gap-3 min-w-[280px] lg:min-w-[300px] bg-white/[0.03] border border-white/[0.08] p-4 lg:p-5 rounded-2xl backdrop-blur-sm"
            >
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <div className="size-8 rounded-full bg-yellow-400/10 flex items-center justify-center border border-yellow-400/20 shadow-[0_0_15px_rgba(255,215,0,0.2)]">
                    <span className="material-symbols-outlined text-yellow-400 text-lg">military_tech</span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Current Rank</p>
                    <p className="text-white font-bold text-lg leading-none">Level {profile.level}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 font-mono">
                    {currentLevelXP.toLocaleString()} <span className="text-slate-600">/</span> {nextLevelXP.toLocaleString()} XP
                  </p>
                  <p className="text-[10px] text-[#13eccf] mt-0.5 font-medium">+{nextLevelXP - currentLevelXP} XP to next reward</p>
                </div>
              </div>
              <div className="relative h-2.5 w-full bg-black/40 rounded-full overflow-hidden">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-gradient-to-r from-[#13eccf] to-[#0eac96] rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  style={{ boxShadow: "0 0 12px rgba(19,236,207,0.6)" }}
                />
              </div>
            </motion.div>
          )}
        </motion.section>

        {/* 2. Stats Grid — Stitch: p-6, ghost icon top-right, trend text */}
        {profile && (
          <motion.section
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {[
              {
                icon: "emoji_events", label: "Total XP", value: profile.totalXP.toLocaleString(), suffix: "",
                ghostColor: "text-[#13eccf]", trendIcon: "trending_up", trendColor: "text-[#13eccf]",
                trend: `Top ${Math.max(1, Math.round(100 / Math.max(1, profile.level * 2)))}% of users`,
              },
              {
                icon: "local_fire_department", label: "Current Streak",
                value: `${profile.currentStreak}`, suffix: "days",
                ghostColor: "text-white", trendIcon: "", trendColor: "text-slate-400",
                trend: profile.currentStreak > 0 ? "Keep it up! 🔥" : "Start today!",
                glowClass: "absolute -right-6 -top-6 size-24 bg-[#13eccf]/10 rounded-full blur-2xl group-hover:bg-[#13eccf]/20 transition-all",
                valueColor: "text-[#13eccf]",
              },
              {
                icon: "history", label: "Longest Streak",
                value: `${profile.longestStreak}`, suffix: "days",
                ghostColor: "text-white", trendIcon: "", trendColor: "text-slate-400",
                trend: `Best: ${new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}`,
              },
              {
                icon: "check_box", label: "Total Sessions",
                value: `${totalSessions}`, suffix: "",
                ghostColor: "text-white", trendIcon: "", trendColor: "text-slate-400",
                trend: `~${Math.round(totalSessions * 20 / 60)} hrs focused`,
              },
            ].map((stat, i) => (
              <motion.div
                key={i}
                variants={item}
                className="relative overflow-hidden rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 md:p-6 backdrop-blur-md hover:bg-white/5 transition-colors group"
              >
                {/* Decorative glow for streak card */}
                {stat.glowClass && <div className={stat.glowClass} />}
                {/* Ghost icon — Stitch */}
                <div className="absolute top-0 right-0 p-3 md:p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <span className={`material-symbols-outlined text-2xl md:text-4xl ${stat.ghostColor}`}>{stat.icon}</span>
                </div>
                <p className="text-sm font-medium text-slate-400 mb-1">{stat.label}</p>
                <h3 className={`text-2xl md:text-3xl font-bold tracking-tight ${stat.valueColor || "text-white"}`}>
                  {stat.value}
                  {stat.suffix && <span className="text-lg font-medium text-slate-500 ml-1">{stat.suffix}</span>}
                </h3>
                <div className={`mt-2 flex items-center gap-1 text-xs ${stat.trendColor}`}>
                  {stat.trendIcon && <span className="material-symbols-outlined text-sm">{stat.trendIcon}</span>}
                  <span>{stat.trend}</span>
                </div>
              </motion.div>
            ))}
          </motion.section>
        )}

        {/* 3. Achievements — Original Stitch style: dark cards with gradient icon circles */}
        {profile && (
          <motion.section variants={container} initial="hidden" animate="show">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <span className="material-symbols-outlined text-yellow-400">stars</span>
                Achievements
              </h3>
              {achievements.length > 6 && (
                <button
                  onClick={() => setShowAllAchievements(!showAllAchievements)}
                  className="text-sm text-[#13eccf] hover:text-[#0eac96] transition-colors font-medium"
                >
                  {showAllAchievements ? "Show Less" : "View All"}
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
              {(showAllAchievements ? achievements : achievements.slice(0, 6)).map((ach) => {
                const style = ACHIEVEMENT_ICONS[ach.key] || {
                  icon: "emoji_events",
                  gradient: "from-slate-600 to-slate-500",
                  iconColor: "text-slate-400",
                };
                const unlocked = ach.unlocked;
                return (
                  <motion.div
                    key={ach.key}
                    variants={item}
                    whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
                    className={`flex flex-col items-center gap-3 p-4 md:p-5 rounded-2xl bg-[#0d1221] border transition-all duration-300 group cursor-default ${
                      unlocked
                        ? "border-[#2dd4bf]/20 shadow-[0_0_20px_rgba(45,212,191,0.1)] hover:shadow-[0_0_30px_rgba(45,212,191,0.2)] hover:border-[#2dd4bf]/40"
                        : "border-white/[0.06] hover:border-white/[0.12] opacity-60"
                    }`}
                    title={unlocked ? `${ach.description} (+${ach.xpReward} XP)` : ach.description}
                  >
                    <div className="relative">
                      {/* Glow ring for unlocked */}
                      {unlocked && (
                        <div className="absolute -inset-1 rounded-full bg-gradient-to-br opacity-30 blur-md animate-pulse" style={{ backgroundImage: `linear-gradient(135deg, var(--tw-gradient-stops))` }} />
                      )}
                      <div
                        className={`relative size-14 md:size-16 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 ${
                          unlocked
                            ? `bg-gradient-to-br ${style.gradient} shadow-[0_0_15px_rgba(45,212,191,0.25)] ring-2 ring-white/10`
                            : "bg-[#1a2035] border border-white/[0.06]"
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-2xl md:text-3xl ${
                            unlocked ? style.iconColor : "text-slate-600"
                          }`}
                          style={unlocked ? { fontVariationSettings: "'FILL' 1" } : undefined}
                        >
                          {style.icon}
                        </span>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className={`text-xs md:text-sm font-bold ${unlocked ? "text-white" : "text-slate-500"}`}>
                        {ach.title}
                      </p>
                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#2dd4bf]/10 text-[#2dd4bf] text-[10px] font-semibold">
                          <span className="material-symbols-outlined text-[10px]">check_circle</span>
                          Unlocked
                        </span>
                      ) : (
                        <p className="text-[11px] mt-0.5 text-slate-600">Locked</p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* 4. Settings — Stitch: bg-[#0d1221] card, clean toggle rows */}
        <motion.section
          variants={container}
          initial="hidden"
          animate="show"
          className="bg-[#0d1221] rounded-2xl border border-white/[0.08] p-4 md:p-6 lg:p-8 mt-auto"
        >
          <h3 className="text-lg font-semibold text-white mb-6 border-b border-white/10 pb-4">App Settings</h3>
          <div className="space-y-6">
            {/* Appearance — always dark with Coming Soon tooltip */}
            <div
              className="flex items-center justify-between relative"
              onMouseEnter={() => setDarkModeHover(true)}
              onMouseLeave={() => setDarkModeHover(false)}
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-800 text-slate-300">
                  <span className="material-symbols-outlined text-xl">palette</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white">Appearance</span>
                  <span className="text-xs text-slate-400">Dark mode is active</span>
                </div>
              </div>
              <div className="relative">
                {/* Coming Soon tooltip */}
                {darkModeHover && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="absolute bottom-full right-0 mb-2 px-3 py-1.5 rounded-lg bg-[#1a2035] border border-white/10 shadow-lg whitespace-nowrap z-10"
                  >
                    <span className="text-[11px] font-semibold text-[#2dd4bf] flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[12px]">construction</span>
                      Coming Soon
                    </span>
                    <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white/10" />
                  </motion.div>
                )}
                <button className="w-11 h-6 bg-[#13eccf] rounded-full relative transition-colors cursor-not-allowed opacity-70 hover:opacity-50">
                  <span className="absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform translate-x-5 shadow-sm" />
                </button>
              </div>
            </div>

            {/* Notifications — functional toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${emailNotif ? 'bg-[#13eccf]/10 text-[#13eccf]' : 'bg-slate-800 text-slate-300'}`}>
                  <span className="material-symbols-outlined text-xl">{emailNotif ? 'notifications_active' : 'notifications'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white">Email Notifications</span>
                  <span className="text-xs text-slate-400">
                    {emailToggleLoading ? 'Updating...' : emailNotif ? 'Weekly reports & streak alerts' : 'Receive email updates'}
                  </span>
                </div>
              </div>
              <button
                onClick={handleEmailToggle}
                disabled={emailToggleLoading}
                className={`w-11 h-6 rounded-full relative transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0d1221] ${
                  emailNotif
                    ? 'bg-[#13eccf] focus:ring-[#13eccf]'
                    : 'bg-slate-700 focus:ring-slate-500'
                } ${emailToggleLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className={`absolute left-1 top-1 w-4 h-4 rounded-full transition-transform shadow-sm ${
                  emailNotif ? 'translate-x-5 bg-white' : 'translate-x-0 bg-slate-300'
                }`} />
              </button>
            </div>

            <div className="border-t border-white/10 my-4" />

            {/* Security: Set/Change Password — Collapsible with OTP */}
            <AnimatePresence mode="wait">
              {pwdStep === "collapsed" && (
                <motion.button
                  key="collapsed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setPwdStep("password")}
                  className="w-full flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${hasPassword ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                      <span className="material-symbols-outlined text-xl">{hasPassword ? 'lock' : 'lock_open'}</span>
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-sm font-medium text-white group-hover:text-[#2dd4bf] transition-colors">{hasPassword ? 'Change Password' : 'Add Password to Account'}</span>
                      <span className="text-xs text-slate-400">{hasPassword ? 'Update your existing login password' : 'Enable signing in with email & password'}</span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-500 group-hover:text-[#2dd4bf] transition-colors">chevron_right</span>
                </motion.button>
              )}

              {pwdStep === "password" && (
                <motion.div
                  key="password"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                        <span className="material-symbols-outlined text-xl">lock_open</span>
                      </div>
                      <span className="text-sm font-medium text-white">{hasPassword ? 'Change Password' : 'Set Password'}</span>
                    </div>
                    <button onClick={() => { setPwdStep("collapsed"); setPasswordError(""); setNewPassword(""); setConfirmPassword(""); }} className="text-slate-500 hover:text-white transition-colors">
                      <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                  </div>
                  <input type="password" placeholder="New password (min 6 chars)" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setPasswordError(""); }} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 transition-all" />
                  <input type="password" placeholder="Confirm password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError(""); }} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 transition-all" />
                  {passwordError && (
                    <p className="text-xs text-red-400 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">error</span>{passwordError}
                    </p>
                  )}
                  <button
                    onClick={async () => {
                      if (newPassword.length < 6) { setPasswordError("Password must be at least 6 characters"); return; }
                      if (newPassword !== confirmPassword) { setPasswordError("Passwords do not match"); return; }
                      setPasswordLoading(true);
                      try {
                        await authAPI.sendPasswordOTP();
                        setPwdStep("otp");
                        setPwdOtp(["", "", "", "", "", ""]);
                        toast.success("Verification code sent to your email!");
                      } catch (err: any) {
                        setPasswordError(err.message || "Failed to send verification code");
                      } finally {
                        setPasswordLoading(false);
                      }
                    }}
                    disabled={passwordLoading || !newPassword}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-[#0a0f1e] text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    {passwordLoading ? <div className="size-4 border-2 border-[#0a0f1e]/30 border-t-[#0a0f1e] rounded-full animate-spin" /> : (<><span className="material-symbols-outlined text-[16px]">mail</span>Send Verification Code</>)}
                  </button>
                </motion.div>
              )}

              {pwdStep === "otp" && (
                <motion.div
                  key="otp"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="size-12 rounded-full bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#2dd4bf] text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_read</span>
                  </div>
                  <p className="text-sm text-slate-400 text-center">Enter the 6-digit code sent to your email</p>
                  {passwordError && (
                    <p className="text-xs text-red-400 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">error</span>{passwordError}
                    </p>
                  )}
                  <div className="flex gap-2" onPaste={(e) => {
                    e.preventDefault();
                    const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                    const d = [...pwdOtp]; t.split("").forEach((c, i) => { d[i] = c; }); setPwdOtp(d);
                  }}>
                    {pwdOtp.map((d, i) => (
                      <input
                        key={i}
                        ref={(el) => { pwdOtpRefs.current[i] = el; }}
                        type="text" inputMode="numeric" maxLength={1} value={d}
                        onChange={(e) => {
                          if (!/^\d*$/.test(e.target.value)) return;
                          const nd = [...pwdOtp]; nd[i] = e.target.value.slice(-1); setPwdOtp(nd);
                          if (e.target.value && i < 5) pwdOtpRefs.current[i + 1]?.focus();
                        }}
                        onKeyDown={(e) => { if (e.key === "Backspace" && !pwdOtp[i] && i > 0) pwdOtpRefs.current[i - 1]?.focus(); }}
                        className={`w-10 h-12 text-center text-lg font-bold rounded-xl border transition-all focus:outline-none ${d ? "bg-[#2dd4bf]/10 border-[#2dd4bf]/30 text-[#2dd4bf]" : "bg-white/[0.04] border-white/[0.08] text-white"} focus:border-[#2dd4bf]/50`}
                      />
                    ))}
                  </div>
                  <button
                    onClick={async () => {
                      const otp = pwdOtp.join("");
                      if (otp.length !== 6) { setPasswordError("Enter the full 6-digit code"); return; }
                      setPasswordLoading(true); setPasswordError("");
                      try {
                        // Verify OTP then set password
                        await authAPI.verifyOTP(profile?.email || "", otp);
                        await userAPI.setPassword(newPassword);
                        setPwdStep("success");
                        setHasPassword(true);
                        toast.success("Password set successfully!");
                      } catch (err: any) {
                        setPasswordError(err.message || "Invalid code");
                      } finally {
                        setPasswordLoading(false);
                      }
                    }}
                    disabled={passwordLoading || pwdOtp.join("").length !== 6}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-[#0a0f1e] text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    {passwordLoading ? <div className="size-4 border-2 border-[#0a0f1e]/30 border-t-[#0a0f1e] rounded-full animate-spin" /> : (<><span className="material-symbols-outlined text-[16px]">verified</span>Verify & Set Password</>)}
                  </button>
                  <button onClick={() => { setPwdStep("password"); setPasswordError(""); }} className="text-xs text-slate-500 hover:text-white transition-colors">← Go back</button>
                </motion.div>
              )}

              {pwdStep === "success" && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
                >
                  <span className="material-symbols-outlined text-emerald-400 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-emerald-400">Password set successfully!</span>
                    <span className="text-xs text-slate-400">You can now sign in with email & password</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="border-t border-white/10 my-4" />

            {/* About StreakForge Link */}
            <Link to="/about-page" className="flex items-center justify-between group">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                  <span className="material-symbols-outlined text-xl">info</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white group-hover:text-[#2dd4bf] transition-colors">About StreakForge</span>
                  <span className="text-xs text-slate-400">Project info & credits</span>
                </div>
              </div>
              <span className="material-symbols-outlined text-slate-500 group-hover:text-[#2dd4bf] transition-colors">chevron_right</span>
            </Link>

            <div className="border-t border-white/10 my-4" />

            {/* Sign Out */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-500/10 text-red-500">
                  <span className="material-symbols-outlined text-xl">logout</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white">Log Out</span>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 text-sm font-medium transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
