import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { userAPI } from "@/api/client";
import type { User } from "@/types";
import Skeleton from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart,
} from "recharts";

// Animated counter hook
function useAnimatedNumber(target: number, duration = 1000) {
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
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [period, setPeriod] = useState<"30d" | "3m" | "year">("30d");

  useEffect(() => {
    Promise.all([userAPI.analytics(), userAPI.profile()])
      .then(([d, p]) => { setData(d); setProfile(p); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  // Hooks MUST be called before any early returns (React rules of hooks)
  const animatedXP = useAnimatedNumber(profile?.totalXP || 0, 1200);
  const animatedStreak = useAnimatedNumber(data?.currentStreak || 0, 800);
  const animatedCompletions = useAnimatedNumber(data?.totalCompletions || 0);

  if (loading) {
    return (
      <div className="p-4 lg:p-8 pb-24 lg:pb-8 space-y-4 max-w-[1400px] mx-auto">
        <Skeleton className="h-8 w-48 mb-4" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}</div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4"><Skeleton className="h-72" /><Skeleton className="lg:col-span-2 h-72" /></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 lg:p-8 pb-24 lg:pb-8">
        <EmptyState
          icon={<span className="material-symbols-outlined text-[32px] text-[#2dd4bf]">analytics</span>}
          title="Analytics Unavailable"
          description="Connect your backend to view analytics"
        />
      </div>
    );
  }

  const chartData = (data.weeklyData || []).map((d: any, i: number) => ({
    day: DAYS[i % 7], xp: d.xp, minutes: d.minutes,
  }));

  const heatmap: { date: string; count: number; xp: number }[] = data.heatmap || [];
  const xpTrend: { date: string; xp: number }[] = data.xpTrend || [];
  const totalXpTrend = xpTrend.reduce((s, t) => s + t.xp, 0);
  const recentSessions: any[] = data.recentSessions || [];
  const maxCount = Math.max(1, ...heatmap.map((h) => h.count));

  // Heatmap intensity levels matching Stitch design
  const getHeatmapColor = (count: number) => {
    if (count === 0) return "rgba(255,255,255,0.03)";
    const ratio = count / maxCount;
    if (ratio > 0.7) return "rgba(45,212,191,0.9)";
    if (ratio > 0.4) return "rgba(45,212,191,0.5)";
    if (ratio > 0.1) return "rgba(45,212,191,0.25)";
    return "rgba(45,212,191,0.12)";
  };

  // KPI stats
  const kpiCards = [
    {
      icon: "emoji_events", iconBg: "bg-[#d4a843]/10", iconColor: "text-[#d4a843]",
      title: "Total XP", value: (profile?.totalXP || 0).toLocaleString(),
      delta: data.weeklyXP > 0 ? `+${data.weeklyXP} this week` : null,
      deltaSuffix: "trending_up", deltaColor: "text-emerald-400",
      shadowColor: "rgba(212,168,67,0.3)",
    },
    {
      icon: "local_fire_department", iconBg: "bg-orange-500/10", iconColor: "text-orange-500",
      title: "Current Streak", value: `${data.currentStreak || 0}`,
      valueSuffix: "Days",
      delta: (data.longestStreak || 0) > 0 ? `Best: ${data.longestStreak}` : null,
      deltaSuffix: "history", deltaColor: "text-slate-400",
      shadowColor: "rgba(249,115,22,0.3)",
    },
    {
      icon: "check_circle", iconBg: "bg-[#2dd4bf]/10", iconColor: "text-[#2dd4bf]",
      title: "Habits Completed", value: (data.totalCompletions || 0).toLocaleString(),
      delta: (data.completionRate || 0) > 0 ? `${data.completionRate}% yesterday` : null,
      deltaSuffix: "trending_up", deltaColor: "text-emerald-400",
      shadowColor: "rgba(45,212,191,0.3)",
    },
    {
      icon: "schedule", iconBg: "bg-blue-500/10", iconColor: "text-blue-400",
      title: "Avg Focus Time", value: `${data.avgMinutes || "—"}`,
      valueSuffix: "min",
      delta: data.totalMinutes > 0 ? `~${Math.round(data.totalMinutes / 60)}h total` : null,
      deltaSuffix: "timer", deltaColor: "text-slate-400",
      shadowColor: "rgba(59,130,246,0.3)",
    },
  ];

  // Personal bests
  const bestDailyXP = heatmap.length > 0 ? Math.max(...heatmap.map(h => h.xp)) : 0;
  const bestDailyCount = heatmap.length > 0 ? Math.max(...heatmap.map(h => h.count)) : 0;

  // Habit color dot for sessions table
  const sessionColors = ["#2dd4bf", "#f59e0b", "#f43f5e", "#6366f1", "#a855f7", "#06b6d4"];

  return (
    <div className="p-4 lg:p-8 pb-24 lg:pb-8 max-w-[1400px] mx-auto relative">
      {/* Background glows */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-[#2dd4bf]/5 to-transparent pointer-events-none" />
      <div className="absolute top-10 right-10 w-80 h-80 bg-[#2dd4bf]/10 rounded-full blur-[100px] pointer-events-none" />

      <motion.div variants={container} initial="hidden" animate="show" className="relative z-10">
        {/* Header — Stitch */}
        <motion.div variants={item} className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black tracking-tight text-white mb-2">Analytics Overview</h1>
              <p className="text-slate-400 text-base">Track your performance metrics and habit consistency.</p>
            </div>
            {/* Period tabs — Stitch segmented control */}
            <div className="flex gap-1 p-1 rounded-lg bg-white/5 border border-white/5 w-full sm:w-auto">
              {[
                { key: "30d", label: "30 Days" },
                { key: "3m", label: "3 Months" },
                { key: "year", label: "Year" },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPeriod(p.key as any)}
                  className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-md text-xs font-semibold transition-all ${period === p.key
                    ? "bg-[#2dd4bf] text-black shadow-[0_0_10px_rgba(45,212,191,0.3)]"
                    : "text-slate-400 hover:text-white"
                    }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* KPI Cards — Stitch h-32 glass-panel with icon containers */}
        <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {kpiCards.map((kpi, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
              className="glass-panel rounded-2xl h-auto md:h-32 p-4 md:p-5 flex flex-col justify-between relative overflow-hidden group hover:border-white/15 transition-all gap-2 md:gap-0"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">{kpi.title}</span>
                <div className={`size-8 md:size-10 rounded-xl ${kpi.iconBg} flex items-center justify-center ${kpi.iconColor}`} style={{ boxShadow: `0 0 15px ${kpi.shadowColor}` }}>
                  <span className="material-symbols-outlined text-lg fill-1" style={{ fontVariationSettings: "'FILL' 1" }}>{kpi.icon}</span>
                </div>
              </div>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl md:text-2xl font-bold text-white">
                    {i === 0 ? animatedXP.toLocaleString()
                      : i === 1 ? animatedStreak
                      : i === 2 ? animatedCompletions.toLocaleString()
                      : kpi.value}
                  </span>
                  {kpi.valueSuffix && <span className="text-sm text-slate-500 font-normal">{kpi.valueSuffix}</span>}
                </div>
                {kpi.delta && (
                  <div className="flex items-center gap-1 mt-1">
                    <span className={`material-symbols-outlined text-xs ${kpi.deltaColor}`}>{kpi.deltaSuffix}</span>
                    <span className={`text-[11px] font-medium ${kpi.deltaColor}`}>{kpi.delta}</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Charts Row — Stitch 1/3 + 2/3 layout */}
        <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          {/* Weekly Activity Bar Chart */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Weekly Activity</h2>
              <span className="material-symbols-outlined text-slate-500 text-lg cursor-pointer hover:text-white transition-colors">more_horiz</span>
            </div>
            {chartData.length > 0 && chartData.some((d: any) => d.xp > 0 || d.minutes > 0) ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, (dataMax: number) => Math.max(10, dataMax + 5)]} tickCount={4} />
                  <Tooltip contentStyle={{ background: "rgba(17,24,39,0.9)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12, color: "#fff" }} />
                  <Bar dataKey="xp" name="XP Gained" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-slate-500">
                <div className="text-center">
                  <span className="material-symbols-outlined text-2xl text-slate-600 mb-2 block">bar_chart</span>
                  <p>No activity data yet</p>
                </div>
              </div>
            )}
          </div>

          {/* XP Progress Area Chart — 2/3 width */}
          <div className="lg:col-span-2 glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                XP Progress
                <span className="text-xs text-slate-500 font-normal">• XP Gained</span>
              </h2>
              {totalXpTrend > 0 && (
                <span className="text-xs font-semibold text-[#2dd4bf] flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">trending_up</span>
                  +{totalXpTrend} XP last 30 days
                </span>
              )}
            </div>
            {xpTrend.length > 0 && xpTrend.some((t) => t.xp > 0) ? (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={xpTrend}>
                  <defs>
                    <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} interval={Math.ceil(xpTrend.length / 6)} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} domain={[0, (dataMax: number) => Math.max(10, dataMax + 5)]} tickCount={4} />
                  <Tooltip contentStyle={{ background: "rgba(17,24,39,0.9)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12, color: "#fff" }} />
                  <Area type="monotone" dataKey="xp" stroke="#2dd4bf" strokeWidth={2} fill="url(#xpGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-slate-500">
                <div className="text-center">
                  <span className="material-symbols-outlined text-2xl text-slate-600 mb-2 block">trending_up</span>
                  <p>Complete more sessions to see trends</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Consistency Heatmap + Recent Sessions — Stitch */}
        <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Heatmap — Stitch grid-rows-7 grid-flow-col */}
          <div className="glass-panel rounded-2xl p-5 self-start">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Consistency Heatmap</h2>
              <span className="text-xs text-slate-500">Last 35 days</span>
            </div>
            {heatmap.length > 0 ? (
              <>
                <div className="grid grid-rows-7 grid-flow-col gap-1 auto-cols-fr">
                  {heatmap.map((h, i) => (
                    <div
                      key={i}
                      className="size-3 rounded-sm transition-colors cursor-pointer hover:ring-1 hover:ring-[#2dd4bf]/50"
                      title={`${h.date}: ${h.count} sessions, ${h.xp} XP`}
                      style={{ background: getHeatmapColor(h.count) }}
                    />
                  ))}
                </div>
                {/* Legend */}
                <div className="flex items-center gap-2 mt-4 justify-end">
                  <span className="text-[10px] text-slate-500">Less</span>
                  {[0, 0.12, 0.25, 0.5, 0.9].map((v, i) => (
                    <div key={i} className="size-3 rounded-sm" style={{
                      background: v === 0 ? "rgba(255,255,255,0.03)" : `rgba(45,212,191,${v})`,
                    }} />
                  ))}
                  <span className="text-[10px] text-slate-500">More</span>
                </div>
              </>
            ) : (
              <div className="grid grid-rows-7 grid-flow-col gap-1 auto-cols-fr">
                {Array.from({ length: 35 }).map((_, i) => (
                  <div key={i} className="size-3 rounded-sm" style={{ background: "rgba(255,255,255,0.03)" }} />
                ))}
              </div>
            )}
          </div>

          {/* Personal Bests Card */}
          <div className="glass-panel rounded-2xl p-5 self-start">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-yellow-400 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>emoji_events</span>
              Personal Bests
            </h2>
            <div className="space-y-3">
              {[
                { label: "Best Daily XP", value: bestDailyXP, icon: "bolt", color: "text-yellow-400", bg: "bg-yellow-500/10" },
                { label: "Longest Streak", value: `${data.longestStreak || 0} days`, icon: "local_fire_department", color: "text-orange-400", bg: "bg-orange-500/10" },
                { label: "Most Sessions/Day", value: bestDailyCount, icon: "check_circle", color: "text-[#2dd4bf]", bg: "bg-[#2dd4bf]/10" },
                { label: "Peak Level", value: profile?.level || 0, icon: "military_tech", color: "text-purple-400", bg: "bg-purple-500/10" },
              ].map((pb, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] hover:border-white/[0.1] transition-colors">
                  <div className={`size-9 rounded-lg ${pb.bg} flex items-center justify-center ${pb.color}`}>
                    <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>{pb.icon}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500">{pb.label}</p>
                    <p className="text-base font-bold text-white">{pb.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Sessions Table — Stitch */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Recent Sessions</h2>
              <span className="text-xs text-[#2dd4bf] font-medium cursor-pointer hover:underline">View All</span>
            </div>
            {recentSessions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/5">
                      <th className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold text-left pb-3 pr-2">Date</th>
                      <th className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold text-left pb-3 pr-2">Habit</th>
                      <th className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold text-center pb-3 pr-2">Duration</th>
                      <th className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold text-center pb-3 pr-2">XP</th>
                      <th className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold text-right pb-3">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSessions.slice(0, 5).map((session: any, i: number) => (
                      <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                        <td className="text-xs text-slate-400 py-3 pr-2">{session.date}</td>
                        <td className="text-xs text-white font-medium py-3 pr-2">
                          <div className="flex items-center gap-2">
                            <div className="size-2 rounded-full flex-shrink-0" style={{ background: sessionColors[i % sessionColors.length] }} />
                            <span className="truncate max-w-[120px]">{session.habit}</span>
                          </div>
                        </td>
                        <td className="text-xs text-slate-400 py-3 text-center pr-2">{session.duration}</td>
                        <td className="text-xs text-[#d4a843] font-semibold py-3 text-center pr-2">+{session.xp}</td>
                        <td className="text-xs py-3 text-right">
                          {session.quizScore != null ? (
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${session.quizScore >= 80
                              ? "text-[#2dd4bf] bg-[#2dd4bf]/10"
                              : "text-orange-400 bg-orange-400/10"
                              }`}>
                              {session.quizScore}%
                            </span>
                          ) : (
                            <span className="text-slate-600 text-[10px]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-xs text-slate-500">
                <div className="text-center">
                  <span className="material-symbols-outlined text-2xl text-slate-600 mb-2 block">calendar_month</span>
                  <p>Complete sessions to see history</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
