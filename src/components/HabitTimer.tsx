import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { sessionAPI } from "@/api/client";
import type { SessionStopResult, UnlockedAchievement } from "@/types";
import AchievementPopup from "@/components/AchievementPopup";

interface HabitTimerProps {
  habitId: string;
  targetMinutes: number;
  habitTitle: string;
  onComplete: (result: SessionStopResult, sessionId: string) => void;
  onCancel: () => void;
}

type Phase = "goal" | "timer" | "stopping" | "done";

export default function HabitTimer({ habitId, targetMinutes, habitTitle, onComplete, onCancel }: HabitTimerProps) {
  const totalSeconds = targetMinutes * 60;
  const [phase, setPhase] = useState<Phase>("goal");
  const [goal, setGoal] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SessionStopResult | null>(null);
  const [pendingAchievements, setPendingAchievements] = useState<UnlockedAchievement[]>([]);
  const [showingAchievements, setShowingAchievements] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Timestamp-based tracking to survive browser throttling
  const startTimestampRef = useRef<number | null>(null);
  const pausedElapsedRef = useRef<number>(0);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  }, []);

  // Calculate secondsLeft from real timestamps instead of decrementing
  const calcSecondsLeft = useCallback(() => {
    if (!startTimestampRef.current) return totalSeconds;
    const elapsed = pausedElapsedRef.current + (Date.now() - startTimestampRef.current) / 1000;
    return Math.max(0, Math.ceil(totalSeconds - elapsed));
  }, [totalSeconds]);

  useEffect(() => {
    if (phase === "timer" && running) {
      // Record when we started/resumed
      startTimestampRef.current = Date.now();

      intervalRef.current = setInterval(() => {
        const remaining = calcSecondsLeft();
        setSecondsLeft(remaining);
        if (remaining <= 0) {
          clearTimer(); setRunning(false);
          pausedElapsedRef.current = totalSeconds; // mark fully elapsed
          
          const audio = new Audio("/rmd.mp3");
          audio.play().catch(e => console.warn("Audio playback failed:", e));

          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Timer Complete!", { body: `"${habitTitle}" session is done! Stop to claim XP.`, icon: "/favicon.ico" });
          }
        }
      }, 250); // Check every 250ms for more responsive updates after tab switch
    }
    return clearTimer;
  }, [phase, running, clearTimer, habitTitle, calcSecondsLeft, totalSeconds]);

  // Recalculate immediately when tab becomes visible again
  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden && running && startTimestampRef.current) {
        setSecondsLeft(calcSecondsLeft());
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [running, calcSecondsLeft]);

  const handleStartSession = async () => {
    if (!goal.trim()) return;
    setError(null);
    try {
      const session = await sessionAPI.start(habitId, goal.trim());
      setSessionId(session.sessionId);
      pausedElapsedRef.current = 0;
      startTimestampRef.current = Date.now();
      setPhase("timer");
      setRunning(true);
    }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to start session"); }
  };

  const handleStopSession = async () => {
    if (!sessionId) return;
    // Accumulate elapsed time before stopping
    if (startTimestampRef.current) {
      pausedElapsedRef.current += (Date.now() - startTimestampRef.current) / 1000;
      startTimestampRef.current = null;
    }
    clearTimer(); setRunning(false); setPhase("stopping");
    try {
      const res = await sessionAPI.stop(sessionId);
      setResult(res);
      if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
        setPendingAchievements(res.newlyUnlocked);
        setShowingAchievements(true);
      }
      setPhase("done");
    }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to stop session"); setPhase("timer"); }
  };

  const toggle = () => {
    if (running) {
      // Pausing: accumulate elapsed so far
      if (startTimestampRef.current) {
        pausedElapsedRef.current += (Date.now() - startTimestampRef.current) / 1000;
        startTimestampRef.current = null;
      }
    }
    // Resuming: startTimestampRef will be set by the useEffect
    setRunning((r) => !r);
  };
  const reset = () => {
    clearTimer(); setRunning(false); setSecondsLeft(totalSeconds);
    pausedElapsedRef.current = 0; startTimestampRef.current = null;
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const elapsed = totalSeconds - secondsLeft;
  const progress = totalSeconds > 0 ? (elapsed / totalSeconds) * 100 : 0;

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (Math.min(progress, 100) / 100) * circumference;

  return (
    <>
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-lg p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        className="glass-panel rounded-2xl p-8 w-full max-w-xs text-center border border-white/10 shadow-2xl"
      >
        <h3 className="text-lg font-bold text-white mb-1">{habitTitle}</h3>

        {/* ── Goal Input Phase ── */}
        {phase === "goal" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-xs text-slate-400 mb-5">Set your focus goal for this session</p>
            <div className="mb-5">
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/5 focus-within:border-[#2dd4bf]/30 transition-all mb-3">
                <span className="material-symbols-outlined text-[#2dd4bf] text-lg">target</span>
                <input
                  value={goal} onChange={(e) => setGoal(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleStartSession()}
                  placeholder="e.g. Complete 2 chapters..."
                  maxLength={500}
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  autoFocus
                />
              </div>
              {error && <p className="text-xs text-red-400 mb-2">{error}</p>}
            </div>
            <div className="flex gap-3">
              <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/5 transition-all">Cancel</button>
              <button onClick={handleStartSession} disabled={!goal.trim()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black text-sm font-bold hover:shadow-[0_0_15px_rgba(45,212,191,0.3)] transition-all disabled:opacity-50"
              >Start Session</button>
            </div>
          </motion.div>
        )}

        {/* ── Timer Phase ── */}
        {(phase === "timer" || phase === "stopping") && (
          <>
            <p className="text-xs text-slate-400 mb-6">{targetMinutes} min session</p>
            <div className="relative inline-flex items-center justify-center mb-6">
              <svg width={168} height={168} className="-rotate-90">
                <circle cx={84} cy={84} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={8} />
                <motion.circle
                  cx={84} cy={84} r={radius} fill="none"
                  stroke={secondsLeft === 0 ? "#d4a843" : "#2dd4bf"}
                  strokeWidth={8} strokeLinecap="round"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.5 }}
                  style={{ filter: secondsLeft === 0 ? "drop-shadow(0 0 8px rgba(212,168,67,0.5))" : "drop-shadow(0 0 8px rgba(45,212,191,0.3))" }}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-bold font-mono text-white">{String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}</span>
                <span className="text-xs text-slate-400 mt-1">
                  {phase === "stopping" ? "Saving..." : secondsLeft === 0 ? "Complete!" : running ? "Focus..." : "Paused"}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-4 px-2 truncate">Goal: {goal}</p>

            <div className="flex items-center justify-center gap-3 mb-4">
              {phase === "stopping" ? (
                <div className="p-4 rounded-xl bg-white/5">
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                    <span className="material-symbols-outlined text-slate-400 text-2xl">refresh</span>
                  </motion.div>
                </div>
              ) : (
                <>
                  <button onClick={reset} className="p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
                    <span className="material-symbols-outlined text-slate-400">restart_alt</span>
                  </button>
                  {secondsLeft > 0 && (
                    <button onClick={toggle} className="p-4 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black hover:shadow-[0_0_15px_rgba(45,212,191,0.3)] transition-all">
                      <span className="material-symbols-outlined text-2xl fill-1">{running ? "pause" : "play_arrow"}</span>
                    </button>
                  )}
                  <motion.button initial={{ scale: 0.8 }} animate={{ scale: 1 }} onClick={handleStopSession}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#d4a843] to-amber-500 text-black font-bold hover:shadow-[0_0_15px_rgba(212,168,67,0.4)] transition-all"
                  >
                    <span className="material-symbols-outlined fill-1">check_circle</span>
                    Stop & Claim
                  </motion.button>
                </>
              )}
            </div>
            <button onClick={onCancel} disabled={phase === "stopping"} className="text-xs text-slate-500 hover:text-white transition-colors disabled:opacity-50">Cancel</button>
          </>
        )}

        {/* ── Done Phase ── */}
        {phase === "done" && result && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <p className="text-xs text-slate-400 mb-5">Session complete!</p>
            <div className="space-y-2 mb-6">
              <div className="flex justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/5">
                <span className="text-xs text-slate-400">Time focused</span>
                <span className="text-sm font-bold text-white">{result.minutesFocused} min</span>
              </div>
              <div className="flex justify-between px-4 py-3 rounded-xl bg-[#d4a843]/10 border border-[#d4a843]/20">
                <span className="text-xs text-[#d4a843]">Base XP earned</span>
                <span className="text-sm font-bold text-[#d4a843]">+{result.baseXP} XP</span>
              </div>
              <div className="flex justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/5">
                <span className="text-xs text-slate-400">Streak</span>
                <span className="text-sm font-bold text-white">{result.currentStreak} days</span>
              </div>
            </div>
            <button onClick={() => onComplete(result, sessionId!)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black text-sm font-bold hover:shadow-[0_0_15px_rgba(45,212,191,0.3)] transition-all"
            >Take Bonus Quiz</button>
            <button onClick={onCancel} className="w-full mt-2 text-xs text-slate-500 hover:text-white transition-colors">Skip quiz</button>
          </motion.div>
        )}
      </motion.div>
    </motion.div>

    {/* Achievement Popup */}
    {showingAchievements && pendingAchievements.length > 0 && (
      <AchievementPopup
        achievements={pendingAchievements}
        onDone={() => setShowingAchievements(false)}
      />
    )}
    </>
  );
}
