import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

interface AchievementNotification {
  key: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
}

interface AchievementPopupProps {
  achievements: AchievementNotification[];
  onDone: () => void;
}

export default function AchievementPopup({ achievements, onDone }: AchievementPopupProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (!show) return;

    const audio = new Audio("/unlocked.mp3");
    audio.play().catch(e => console.warn("Audio playback failed:", e));

    const timer = setTimeout(() => {
      if (currentIdx < achievements.length - 1) {
        setCurrentIdx((i) => i + 1);
      } else {
        setShow(false);
        setTimeout(onDone, 400);
      }
    }, 3500);
    return () => clearTimeout(timer);
  }, [currentIdx, achievements.length, onDone, show]);

  if (!achievements.length) return null;

  const ach = achievements[currentIdx];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
        >
          {/* Backdrop glow */}
          <div className="absolute inset-0 bg-black/40 pointer-events-none" />

          <motion.div
            key={ach.key}
            initial={{ scale: 0.3, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.5, opacity: 0, y: -30 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
            className="relative pointer-events-auto"
            onClick={() => {
              if (currentIdx < achievements.length - 1) setCurrentIdx((i) => i + 1);
              else { setShow(false); setTimeout(onDone, 300); }
            }}
          >
            {/* Pulsing glow ring */}
            <motion.div
              className="absolute inset-0 rounded-3xl"
              animate={{
                boxShadow: [
                  "0 0 30px rgba(45,212,191,0.0), 0 0 60px rgba(45,212,191,0.0)",
                  "0 0 30px rgba(45,212,191,0.3), 0 0 80px rgba(45,212,191,0.15)",
                  "0 0 30px rgba(45,212,191,0.0), 0 0 60px rgba(45,212,191,0.0)",
                ],
              }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />

            <div
              className="relative flex flex-col items-center p-8 rounded-3xl border border-[#2dd4bf]/20 min-w-[280px] max-w-[320px]"
              style={{
                background: "linear-gradient(145deg, rgba(16,25,45,0.95) 0%, rgba(10,15,30,0.98) 100%)",
                backdropFilter: "blur(20px)",
              }}
            >
              {/* Sparkle particles */}
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute size-1 rounded-full bg-[#2dd4bf]"
                  initial={{
                    x: 0, y: 0, opacity: 0,
                    left: "50%", top: "30%",
                  }}
                  animate={{
                    x: [0, (Math.random() - 0.5) * 200],
                    y: [0, (Math.random() - 0.5) * 200],
                    opacity: [0, 1, 0],
                    scale: [0, 1.5, 0],
                  }}
                  transition={{
                    duration: 1.5,
                    delay: 0.2 + i * 0.15,
                    ease: "easeOut",
                  }}
                />
              ))}

              {/* Badge Label */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 mb-4"
              >
                <span className="material-symbols-outlined text-[#2dd4bf] text-xs">emoji_events</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2dd4bf]">Achievement Unlocked</span>
              </motion.div>

              {/* Icon */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.15 }}
                className="text-5xl mb-3"
              >
                {ach.icon}
              </motion.div>

              {/* Title */}
              <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="text-xl font-extrabold text-white mb-1 text-center"
              >
                {ach.title}
              </motion.h3>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35 }}
                className="text-xs text-slate-400 text-center mb-4"
              >
                {ach.description}
              </motion.p>

              {/* XP Reward */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.45, type: "spring", stiffness: 300 }}
                className="px-4 py-1.5 rounded-full bg-[#d4a843]/10 border border-[#d4a843]/20"
              >
                <span className="text-sm font-bold text-[#d4a843]">+{ach.xpReward} XP</span>
              </motion.div>

              {/* Counter */}
              {achievements.length > 1 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="text-[10px] text-slate-600 mt-3 uppercase tracking-wider font-semibold"
                >
                  {currentIdx + 1} of {achievements.length} • Tap to continue
                </motion.p>
              )}

              {/* Single achievement tap hint */}
              {achievements.length === 1 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  transition={{ delay: 1.5 }}
                  className="text-[10px] text-slate-600 mt-3"
                >
                  Tap to dismiss
                </motion.p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
