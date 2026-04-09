import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { userAPI } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { LeaderboardEntry, User } from "@/types";
import Skeleton from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export default function LeaderboardPage() {
  const { user: authUser } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [period, setPeriod] = useState<"weekly" | "monthly" | "all">("weekly");

  useEffect(() => {
    Promise.all([userAPI.leaderboard(), userAPI.profile().catch(() => null)])
      .then(([e, p]) => {
        setEntries(e);
        if (p) setProfile(p);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-6 lg:p-10 pb-24 lg:pb-10 space-y-4 max-w-5xl mx-auto">
        <Skeleton className="h-10 w-64 mb-6" />
        <Skeleton className="h-[340px] w-full mb-8" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 lg:p-10 pb-24 lg:pb-10">
        <EmptyState
          icon={<span className="material-symbols-outlined text-[32px] text-[#d4a843]">emoji_events</span>}
          title="Leaderboard Unavailable"
          description="Connect your backend to view rankings"
        />
      </div>
    );
  }

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  // Stitch podium order: 2nd | 1st | 3rd
  const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : [];
  const podiumRanks = [2, 1, 3];

  // Stitch medal colors
  const medalColors: Record<number, { border: string; text: string; bg: string; label: string }> = {
    1: { border: "border-t-yellow-400", text: "text-yellow-400", bg: "bg-yellow-400", label: "#1" },
    2: { border: "border-t-[#C0C0C0]", text: "text-[#C0C0C0]", bg: "bg-[#C0C0C0]", label: "#2" },
    3: { border: "border-t-[#CD7F32]", text: "text-[#CD7F32]", bg: "bg-[#CD7F32]", label: "#3" },
  };
  const podiumHeights: Record<number, string> = { 1: "h-[180px] sm:h-[240px] md:h-[300px]", 2: "h-[160px] sm:h-[210px] md:h-[260px]", 3: "h-[150px] sm:h-[200px] md:h-[240px]" };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-6 pb-24 md:px-10 md:py-10 lg:pb-10 relative">
        {/* Subtle background glow — Stitch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-64 bg-[#13eccf]/5 blur-[100px] pointer-events-none rounded-full" />

        <motion.div variants={container} initial="hidden" animate="show" className="relative z-10">
          {/* Header — Stitch exact */}
          <motion.div variants={item} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-1">
                <span className="material-symbols-outlined text-[#13eccf] text-3xl">military_tech</span>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">Global Leaderboard</h2>
              </div>
              <p className="text-slate-400 max-w-lg">Compete with top habit builders worldwide to earn exclusive badges and premium rewards.</p>
            </div>

            {/* Period Selector — Stitch: bg-slate-800/50, active = bg-primary text-black */}
            <div className="flex bg-slate-800/50 p-1 rounded-lg w-full md:w-auto">
              {[
                { key: "all", label: "All Time" },
                { key: "weekly", label: "Weekly" },
                { key: "monthly", label: "Monthly" },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPeriod(p.key as any)}
                  className={`flex-1 md:flex-none px-3 md:px-4 py-2 text-xs md:text-sm font-medium transition-all ${period === p.key
                    ? "font-bold text-[#0a0f1e] bg-[#13eccf] rounded-md shadow-sm"
                    : "text-slate-400 hover:text-white"
                    }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Podium — Stitch: 3 glass-card columns, avatars overflow top */}
          {podiumOrder.length === 3 && (
            <motion.div variants={item} className="grid grid-cols-3 gap-2 sm:gap-4 md:gap-6 items-end mb-8 md:mb-12 min-h-[200px] sm:min-h-[280px] md:min-h-[340px]">
              {podiumOrder.map((entry, idx) => {
                const rank = podiumRanks[idx];
                const medal = medalColors[rank];
                const isFirst = rank === 1;
                const orderClass = rank === 2 ? "order-2 md:order-1" : rank === 1 ? "order-1 md:order-2" : "order-3";
                const height = podiumHeights[rank];

                return (
                  <motion.div
                    key={entry._id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + idx * 0.12 }}
                    className={`${orderClass} glass-panel rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-6 flex flex-col items-center relative ${height} ${medal.border} border-t-4 ${isFirst ? "gold-glow z-10 bg-gradient-to-b from-yellow-500/10 to-transparent" : ""
                      }`}
                    style={{ background: isFirst ? undefined : "rgba(17, 26, 45, 0.6)" }}
                  >
                    {/* Avatar — Stitch: absolute -top-6 overflowing */}
                    <div className="absolute -top-6 flex flex-col items-center">
                      {isFirst && (
                        <span className="material-symbols-outlined text-yellow-400 text-2xl sm:text-4xl mb-0.5 sm:mb-1 drop-shadow-lg">crown</span>
                      )}
                      <div className="relative">
                        <div
                          className={`${isFirst ? "w-12 h-12 sm:w-16 sm:h-16 md:w-24 md:h-24" : "w-10 h-10 sm:w-14 sm:h-14 md:w-20 md:h-20"} rounded-full border-2 md:border-4 ${isFirst ? "border-yellow-400 shadow-xl shadow-yellow-500/20" : rank === 2 ? "border-[#C0C0C0]" : "border-[#CD7F32]"
                            } overflow-hidden flex items-center justify-center bg-slate-800 shadow-lg`}
                        >
                          {entry.avatar ? (
                            <img src={entry.avatar} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className={`${isFirst ? "text-sm sm:text-xl md:text-2xl" : "text-xs sm:text-base md:text-lg"} font-bold text-slate-400`}>
                              {entry.name?.charAt(0)}
                            </span>
                          )}
                        </div>
                        {/* Rank badge below avatar */}
                        <div
                          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 ${medal.bg} ${isFirst ? "text-slate-900 text-sm px-3" : rank === 2 ? "text-slate-900" : "text-white"
                            } text-xs font-bold px-2 py-0.5 rounded-full shadow-sm`}
                        >
                          {medal.label}
                        </div>
                      </div>
                    </div>

                    {/* Content — below avatar area */}
                    <div className={`${isFirst ? "mt-8 sm:mt-12 md:mt-16" : "mt-6 sm:mt-10 md:mt-14"} text-center w-full`}>
                      <h3 className={`${isFirst ? "text-xs sm:text-base md:text-xl" : "text-[11px] sm:text-sm md:text-lg"} font-bold text-white mb-0.5 sm:mb-1 truncate`}>
                        {entry.name?.split(" ")[0]}
                      </h3>
                      <div
                        className={`hidden sm:inline-flex items-center justify-center px-2 py-0.5 rounded text-[10px] md:text-xs font-medium ${isFirst
                          ? "bg-yellow-900/30 text-yellow-200 border border-yellow-700/50"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                          } mb-3`}
                      >
                        Lvl {entry.level}
                      </div>

                      {/* Divider */}
                      <div className={`w-full h-px ${isFirst ? "bg-yellow-700/30" : "bg-slate-700/50"} mb-2 sm:mb-4 hidden sm:block`} />

                      {/* Total XP */}
                      <div className="flex flex-col gap-0.5 sm:gap-1">
                        <span className={`text-[9px] sm:text-xs ${isFirst ? "text-yellow-200/70" : "text-slate-400"} uppercase tracking-wider font-medium`}>
                          Total XP
                        </span>
                        <span className={`${isFirst ? "text-base sm:text-xl md:text-3xl" : "text-sm sm:text-lg md:text-2xl"} font-black ${isFirst ? "text-yellow-400" : rank === 2 ? "text-[#C0C0C0]" : "text-[#CD7F32]"
                          }`}>
                          {entry.totalXP.toLocaleString()}
                        </span>
                      </div>

                      {/* Streak / Trend */}
                      <div className="mt-1 sm:mt-3 text-emerald-400 text-[10px] sm:text-sm font-medium flex items-center justify-center gap-0.5 sm:gap-1">
                        <span className="material-symbols-outlined text-[12px] sm:text-[16px]">local_fire_department</span>
                        <span className="hidden sm:inline">{entry.currentStreak} Day Streak</span>
                        <span className="sm:hidden">{entry.currentStreak}d</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Ranking Table — Stitch: proper <table> with thead/tbody */}
          {entries.length === 0 ? (
            <EmptyState title="No Users Yet" description="Be the first to forge a streak!" />
          ) : (
            <motion.div
              variants={item}
              className="rounded-xl border border-slate-800 overflow-hidden bg-[#111a2d]/40 backdrop-blur-sm"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0d1424]/80">
                    <th className="py-3 px-3 md:py-4 md:px-6 text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider w-12 md:w-20">Rank</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider">User</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider text-center hidden sm:table-cell">Level</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Streak</th>
                    <th className="py-3 px-3 md:py-4 md:px-6 text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Total XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(rest.length > 0 ? rest : entries).map((entry, i) => {
                    const rank = rest.length > 0 ? i + 4 : i + 1;
                    const isCurrentUser = profile && entry._id === profile._id;

                    return (
                      <tr
                        key={entry._id}
                        className={
                          isCurrentUser
                            ? "glass-highlight"
                            : "hover:bg-slate-800/30 transition-colors group"
                        }
                      >
                        {/* Rank */}
                        <td className={`py-3 px-3 md:py-4 md:px-6 text-sm font-${isCurrentUser ? "bold" : "medium"} ${isCurrentUser ? "text-[#13eccf]" : "text-slate-400"
                          }`}>
                          {rank}
                        </td>

                        {/* User */}
                        <td className="py-3 px-3 md:py-4 md:px-6">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div
                                className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center bg-slate-800 ${isCurrentUser
                                  ? "ring-2 ring-[#13eccf]"
                                  : "ring-2 ring-transparent group-hover:ring-slate-600 transition-all"
                                  }`}
                              >
                                {entry.avatar ? (
                                  <img src={entry.avatar} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-sm font-semibold text-slate-400">
                                    {entry.name?.charAt(0) || "?"}
                                  </span>
                                )}
                              </div>
                              {isCurrentUser && (
                                <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#13eccf] rounded-full border border-[#0a0f1e]" />
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className={`font-${isCurrentUser ? "bold" : "semibold"} text-white flex items-center gap-2`}>
                                {entry.name}
                                {isCurrentUser && (
                                  <span className="bg-[#13eccf]/20 text-[#13eccf] text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wide">
                                    You
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Level */}
                        <td className="py-3 px-3 md:py-4 md:px-6 text-center hidden sm:table-cell">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${isCurrentUser
                              ? "font-bold bg-[#13eccf]/20 text-[#13eccf] border border-[#13eccf]/30"
                              : "bg-slate-800 text-slate-300"
                              }`}
                          >
                            Lvl {entry.level}
                          </span>
                        </td>

                        {/* Streak — Stitch: orange fire icon, not teal pill */}
                        <td className="py-3 px-3 md:py-4 md:px-6 hidden md:table-cell">
                          <div className={`flex items-center gap-1.5 ${isCurrentUser ? "text-[#13eccf]" : "text-orange-500"}`}>
                            <span className={`material-symbols-outlined text-[18px] ${isCurrentUser ? "fill-current" : ""}`}>
                              local_fire_department
                            </span>
                            <span className={`text-sm font-${isCurrentUser ? "bold" : "medium"}`}>
                              {entry.currentStreak} days
                            </span>
                          </div>
                        </td>

                        {/* Total XP — Stitch: yellow-500 for others, primary for current user */}
                        <td className={`py-3 px-3 md:py-4 md:px-6 text-right text-sm md:text-base font-bold ${isCurrentUser ? "text-[#13eccf]" : "text-yellow-500"
                          }`}>
                          {entry.totalXP.toLocaleString()} XP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
