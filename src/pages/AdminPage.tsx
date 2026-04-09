import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { adminAPI } from "@/api/client";
import type { User } from "@/types";
import Skeleton from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

// Animated counter hook
function useCounter(target: number, duration = 1200) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.max(1, Math.ceil(target / (duration / 16)));
    const timer = setInterval(() => {
      start = Math.min(start + step, target);
      setCount(start);
      if (start >= target) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

type SortKey = "xp" | "level" | "streak" | "name";
type Activity = { _id: string; userName: string; userAvatar: string | null; habitTitle: string; xpEarned: number; minutesCompleted: number; completedAt: string };

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<{
    totalUsers: number; totalXP: number; activeToday: number; avgStreak: number;
    dailyActive: { date: string; users: number }[];
  } | null>(null);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [xpAmount, setXpAmount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("xp");
  const [activeTab, setActiveTab] = useState<"users" | "activity">("users");

  useEffect(() => {
    Promise.all([adminAPI.users(), adminAPI.analytics(), adminAPI.recentActivity()])
      .then(([u, s, a]) => {
        setUsers(u);
        setStats(s);
        setActivity(a);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const handleAdjustXP = async (userId: string) => {
    if (xpAmount === 0) return;
    try {
      const updated = await adminAPI.adjustXP(userId, xpAmount);
      setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
      setAdjusting(null);
      setXpAmount(0);
    } catch { }
  };

  const handleResetStreak = async (userId: string) => {
    try {
      const updated = await adminAPI.resetStreak(userId);
      setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
    } catch { }
  };

  const handleToggleRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === "ADMIN" ? "USER" : "ADMIN";
    try {
      const updated = await adminAPI.toggleRole(userId, newRole as "ADMIN" | "USER");
      setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
    } catch { }
  };

  // Filtered + sorted users
  const filteredUsers = useMemo(() => {
    let result = [...users];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((u) =>
        u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => {
      switch (sortKey) {
        case "xp": return b.totalXP - a.totalXP;
        case "level": return b.level - a.level;
        case "streak": return b.currentStreak - a.currentStreak;
        case "name": return (a.name || "").localeCompare(b.name || "");
        default: return 0;
      }
    });
    return result;
  }, [users, searchQuery, sortKey]);

  const animatedUsers = useCounter(stats?.totalUsers || 0);
  const animatedXP = useCounter(stats?.totalXP || 0, 1800);
  const animatedActive = useCounter(stats?.activeToday || 0);

  if (loading) {
    return (
      <div className="p-4 md:p-8 pb-24 lg:pb-8 space-y-4 max-w-6xl mx-auto">
        <Skeleton className="h-10 w-64 mb-6" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 md:p-8 pb-24 lg:pb-8">
        <EmptyState
          icon={<span className="material-symbols-outlined text-[32px] text-[#13eccf]">shield</span>}
          title="Access Denied"
          description="Admin access required or backend not connected"
        />
      </div>
    );
  }

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  return (
    <div className="p-4 md:p-8 pb-24 lg:pb-8 max-w-7xl mx-auto relative">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-64 bg-[#13eccf]/5 blur-[100px] pointer-events-none rounded-full" />
      <div className="absolute top-20 right-0 w-96 h-96 bg-indigo-600/5 rounded-full blur-[80px] pointer-events-none" />

      <motion.div variants={container} initial="hidden" animate="show" className="relative z-10 space-y-8">
        {/* Header */}
        <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-xl bg-gradient-to-br from-[#13eccf] to-emerald-600 flex items-center justify-center shadow-[0_0_20px_rgba(19,236,207,0.3)] overflow-hidden">
              <img src="/logo.png" alt="StreakForge" className="size-10 object-contain" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Admin Panel</h1>
              <p className="text-sm text-slate-400">{dateStr} · {timeStr}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2">
              <span className="material-symbols-outlined text-emerald-400 text-lg">verified_user</span>
              <span className="text-sm font-medium text-emerald-300">Admin Access</span>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid with animated counters */}
        {stats && (
          <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: "group", label: "Total Users", value: animatedUsers.toString(), ghostColor: "text-[#13eccf]", trend: "Platform-wide", glow: "rgba(19,236,207,0.15)" },
              { icon: "diamond", label: "Total XP Earned", value: animatedXP.toLocaleString(), ghostColor: "text-yellow-400", trend: "All time", valueColor: "text-yellow-400", glow: "rgba(234,179,8,0.15)" },
              { icon: "trending_up", label: "Active Today", value: animatedActive.toString(), ghostColor: "text-emerald-400", trend: "Last 24h", valueColor: "text-emerald-400", glow: "rgba(52,211,153,0.15)" },
              { icon: "local_fire_department", label: "Avg Streak", value: `${stats.avgStreak}`, suffix: "days", ghostColor: "text-orange-400", trend: "Per user", glow: "rgba(251,146,60,0.15)" },
            ].map((stat, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
                className="relative overflow-hidden rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 md:p-6 backdrop-blur-md hover:bg-white/5 hover:border-white/15 transition-all group"
                style={{ boxShadow: `0 0 30px ${stat.glow}` }}
              >
                {/* Ghost icon */}
                <div className="absolute top-0 right-0 p-3 md:p-4 opacity-10 group-hover:opacity-25 transition-opacity">
                  <span className={`material-symbols-outlined text-3xl md:text-4xl ${stat.ghostColor}`} style={{ fontVariationSettings: "'FILL' 1" }}>{stat.icon}</span>
                </div>
                <p className="text-xs md:text-sm font-medium text-slate-400 mb-1">{stat.label}</p>
                <h3 className={`text-xl md:text-3xl font-bold tracking-tight ${stat.valueColor || "text-white"}`}>
                  {stat.value}
                  {stat.suffix && <span className="text-sm md:text-lg font-medium text-slate-500 ml-1">{stat.suffix}</span>}
                </h3>
                <p className="text-[10px] md:text-xs text-slate-500 mt-1">{stat.trend}</p>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Daily Active Users Chart + Quick Actions */}
        <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Chart */}
          <div className="lg:col-span-2 rounded-2xl bg-white/[0.03] border border-white/[0.08] p-5 pb-3 backdrop-blur-sm self-start">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-[#2dd4bf] text-lg">bar_chart</span>
                Daily Active Users
              </h2>
              <span className="text-xs text-slate-500">Last 7 days</span>
            </div>
            {stats?.dailyActive && stats.dailyActive.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={stats.dailyActive} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, (dataMax: number) => Math.max(2, dataMax + 1)]} tickCount={4} />
                  <Tooltip contentStyle={{ background: "rgba(17,24,39,0.9)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12, color: "#fff" }} />
                  <Bar dataKey="users" name="Active Users" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-slate-500">
                <span className="material-symbols-outlined text-2xl text-slate-600 mr-2">bar_chart</span>
                No activity data yet
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-5 backdrop-blur-sm flex flex-col gap-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-slate-400 text-lg">speed</span>
              Platform Health
            </h2>
            {[
              { label: "Online Now", value: stats?.activeToday || 0, icon: "cloud", color: "text-emerald-400", bg: "bg-emerald-500/10" },
              { label: "Total Habits", value: users.reduce((s, u) => s, users.length), icon: "checklist", color: "text-blue-400", bg: "bg-blue-500/10" },
              { label: "Avg Level", value: users.length > 0 ? Math.round(users.reduce((s, u) => s + u.level, 0) / users.length) : 0, icon: "trending_up", color: "text-purple-400", bg: "bg-purple-500/10" },
              { label: "Peak Streak", value: users.length > 0 ? Math.max(...users.map(u => u.currentStreak)) : 0, icon: "local_fire_department", color: "text-orange-400", bg: "bg-orange-500/10" },
            ].map((q, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                <div className={`size-9 rounded-lg ${q.bg} flex items-center justify-center ${q.color}`}>
                  <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>{q.icon}</span>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-slate-500">{q.label}</p>
                  <p className="text-lg font-bold text-white">{q.value}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Tabs: Users / Activity */}
        <motion.div variants={item}>
          <div className="flex items-center gap-2 mb-4">
            {(["users", "activity"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`relative px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === tab
                  ? "text-black bg-[#2dd4bf] shadow-[0_0_15px_rgba(45,212,191,0.3)]"
                  : "text-slate-400 hover:text-white bg-white/[0.03] border border-white/[0.06]"
                  }`}
              >
                {tab === "users" ? (
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">people</span>
                    Users ({users.length})
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">history</span>
                    Activity
                  </span>
                )}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "users" ? (
              <motion.div key="users" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                {/* Search & Sort */}
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <div className="flex-1 flex items-center gap-2 bg-white/[0.03] border border-white/[0.08] rounded-xl px-4 focus-within:border-[#2dd4bf]/30 transition-colors">
                    <span className="material-symbols-outlined text-slate-500 text-lg">search</span>
                    <input
                      type="text"
                      placeholder="Search by name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 bg-transparent text-white text-sm py-2.5 focus:outline-none placeholder:text-slate-600"
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery("")} className="text-slate-500 hover:text-white transition-colors">
                        <span className="material-symbols-outlined text-lg">close</span>
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                    {([
                      { key: "xp", label: "XP", icon: "diamond" },
                      { key: "level", label: "Lvl", icon: "trending_up" },
                      { key: "streak", label: "Streak", icon: "local_fire_department" },
                      { key: "name", label: "Name", icon: "sort_by_alpha" },
                    ] as const).map((s) => (
                      <button
                        key={s.key}
                        onClick={() => setSortKey(s.key)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${sortKey === s.key
                          ? "bg-[#2dd4bf] text-black"
                          : "text-slate-500 hover:text-white"
                          }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">{s.icon}</span>
                        <span className="hidden sm:inline">{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Users Table */}
                <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-[#111a2d]/40 backdrop-blur-sm">
                  {/* Desktop table */}
                  <div className="hidden md:block">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 bg-[#0d1424]/80">
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider">User</th>
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider">Email</th>
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Level</th>
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Streak</th>
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">XP</th>
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Role</th>
                          <th className="py-4 px-5 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {filteredUsers.map((u) => (
                          <motion.tr key={u._id} layout className="hover:bg-slate-800/30 transition-colors group">
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center bg-slate-800 ring-2 ring-transparent group-hover:ring-slate-600 transition-all">
                                  {u.avatar ? (
                                    <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <span className="text-sm font-semibold text-slate-400">{u.name?.charAt(0) || "?"}</span>
                                  )}
                                </div>
                                <span className="font-semibold text-white text-sm">{u.name}</span>
                              </div>
                            </td>
                            <td className="py-4 px-5 text-sm text-slate-400 truncate max-w-[180px]">{u.email}</td>
                            <td className="py-4 px-5 text-center">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300">
                                Lvl {u.level}
                              </span>
                            </td>
                            <td className="py-4 px-5 text-center">
                              <div className="flex items-center justify-center gap-1 text-orange-500">
                                <span className="material-symbols-outlined text-[16px]">local_fire_department</span>
                                <span className="text-sm font-medium">{u.currentStreak}d</span>
                              </div>
                            </td>
                            <td className="py-4 px-5 text-right font-bold text-yellow-500 text-sm">{u.totalXP.toLocaleString()} XP</td>
                            <td className="py-4 px-5 text-center">
                              <button
                                onClick={() => handleToggleRole(u._id, (u as any).role || "user")}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all ${(u as any).role === "ADMIN"
                                  ? "bg-[#2dd4bf]/10 text-[#2dd4bf] border border-[#2dd4bf]/20 hover:bg-[#2dd4bf]/20"
                                  : "bg-slate-800 text-slate-400 border border-white/5 hover:bg-slate-700"
                                  }`}
                              >
                                {(u as any).role === "ADMIN" ? "Admin" : "User"}
                              </button>
                            </td>
                            <td className="py-4 px-5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => { setAdjusting(adjusting === u._id ? null : u._id); setXpAmount(0); }}
                                  className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
                                  title="Adjust XP"
                                >
                                  <span className={`material-symbols-outlined text-lg ${adjusting === u._id ? "text-[#13eccf]" : "text-slate-500"}`}>tune</span>
                                </button>
                                <button
                                  onClick={() => handleResetStreak(u._id)}
                                  className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                                  title="Reset Streak"
                                >
                                  <span className="material-symbols-outlined text-lg text-slate-500 hover:text-red-400">restart_alt</span>
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden divide-y divide-slate-800">
                    {filteredUsers.map((u) => (
                      <div key={u._id} className="p-4 hover:bg-slate-800/30 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-slate-800 shrink-0">
                            {u.avatar ? (
                              <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-sm font-semibold text-slate-400">{u.name?.charAt(0) || "?"}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-white truncate">{u.name}</p>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${(u as any).role === "ADMIN" ? "bg-[#2dd4bf]/10 text-[#2dd4bf]" : "bg-slate-800 text-slate-500"}`}>
                                {(u as any).role === "ADMIN" ? "Admin" : "User"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-bold text-yellow-500">{u.totalXP.toLocaleString()} XP</p>
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-xs text-slate-400">Lvl {u.level}</span>
                              <span className="text-slate-600">·</span>
                              <span className="material-symbols-outlined text-orange-500 text-[14px]">local_fire_department</span>
                              <span className="text-xs text-orange-500 font-medium">{u.currentStreak}d</span>
                            </div>
                          </div>
                        </div>
                        {/* Mobile action buttons */}
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/[0.05]">
                          <button
                            onClick={() => { setAdjusting(adjusting === u._id ? null : u._id); setXpAmount(0); }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-medium text-slate-400 hover:text-white transition-colors"
                          >
                            <span className="material-symbols-outlined text-[14px]">tune</span>
                            Adjust XP
                          </button>
                          <button
                            onClick={() => handleResetStreak(u._id)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-medium text-slate-400 hover:text-red-400 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[14px]">restart_alt</span>
                            Reset Streak
                          </button>
                          <button
                            onClick={() => handleToggleRole(u._id, (u as any).role || "user")}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-xs font-medium text-slate-400 hover:text-[#2dd4bf] transition-colors"
                          >
                            <span className="material-symbols-outlined text-[14px]">shield</span>
                            Toggle Role
                          </button>
                        </div>

                        {/* Mobile XP adjust */}
                        {adjusting === u._id && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="mt-3 pt-3 border-t border-white/[0.08]">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 shrink-0">XP:</span>
                              <button onClick={() => setXpAmount((p) => p - 10)} className="size-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors">
                                <span className="material-symbols-outlined text-white text-lg">remove</span>
                              </button>
                              <input type="number" value={xpAmount} onChange={(e) => setXpAmount(Number(e.target.value))}
                                className="w-20 text-center text-sm py-1.5 rounded-lg bg-[#0d1221] border border-white/[0.08] text-white focus:ring-1 focus:ring-[#13eccf] focus:outline-none"
                              />
                              <button onClick={() => setXpAmount((p) => p + 10)} className="size-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors">
                                <span className="material-symbols-outlined text-white text-lg">add</span>
                              </button>
                              <button
                                onClick={() => handleAdjustXP(u._id)}
                                disabled={xpAmount === 0}
                                className="ml-auto px-4 py-1.5 rounded-lg bg-[#13eccf] text-[#0a0f1e] text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-40"
                              >
                                Apply
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Desktop XP adjust panel */}
                  {adjusting && (
                    <div className="hidden md:block border-t border-white/[0.08] bg-[#0d1221]/80 p-4">
                      <div className="flex items-center gap-3 max-w-md mx-auto">
                        <span className="text-sm text-slate-400">
                          Adjust XP for <strong className="text-white">{users.find((u) => u._id === adjusting)?.name}</strong>:
                        </span>
                        <button onClick={() => setXpAmount((p) => p - 10)} className="size-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors">
                          <span className="material-symbols-outlined text-white text-lg">remove</span>
                        </button>
                        <input type="number" value={xpAmount} onChange={(e) => setXpAmount(Number(e.target.value))}
                          className="w-24 text-center text-sm py-1.5 rounded-lg bg-[#0a0f1e] border border-white/[0.08] text-white focus:ring-1 focus:ring-[#13eccf] focus:outline-none"
                        />
                        <button onClick={() => setXpAmount((p) => p + 10)} className="size-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors">
                          <span className="material-symbols-outlined text-white text-lg">add</span>
                        </button>
                        <button
                          onClick={() => handleAdjustXP(adjusting)}
                          disabled={xpAmount === 0}
                          className="px-5 py-1.5 rounded-lg bg-[#13eccf] text-[#0a0f1e] text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-40"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {filteredUsers.length === 0 && searchQuery && (
                  <div className="text-center py-12">
                    <span className="material-symbols-outlined text-3xl text-slate-600 mb-2 block">search_off</span>
                    <p className="text-sm text-slate-500">No users found matching "{searchQuery}"</p>
                  </div>
                )}
              </motion.div>
            ) : (
              /* Activity Feed */
              <motion.div key="activity" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-[#111a2d]/40 backdrop-blur-sm divide-y divide-slate-800">
                  {activity.length > 0 ? (
                    activity.map((a) => (
                      <div key={a._id} className="flex items-center gap-3 p-4 hover:bg-slate-800/30 transition-colors">
                        <div className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center bg-slate-800 shrink-0">
                          {a.userAvatar ? (
                            <img src={a.userAvatar} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm font-semibold text-slate-400">{a.userName?.charAt(0) || "?"}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white">
                            <strong>{a.userName}</strong>
                            <span className="text-slate-400"> completed </span>
                            <span className="text-[#2dd4bf] font-medium">{a.habitTitle}</span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {a.minutesCompleted}min · {new Date(a.completedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <span className="px-2.5 py-1 rounded-lg bg-yellow-500/10 text-yellow-500 text-xs font-bold border border-yellow-500/10">
                            +{a.xpEarned} XP
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-16 text-center">
                      <span className="material-symbols-outlined text-3xl text-slate-600 mb-2 block">history</span>
                      <p className="text-sm text-slate-500">No recent activity</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}
