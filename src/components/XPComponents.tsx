import { motion, AnimatePresence } from "framer-motion";

interface XPFloatProps {
  xp: number;
  show: boolean;
}

export function XPFloat({ xp, show }: XPFloatProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          initial={{ opacity: 1, y: 0, scale: 1 }}
          animate={{ opacity: 0, y: -50, scale: 1.2 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="absolute -top-2 left-1/2 -translate-x-1/2 text-[#d4a843] font-bold text-sm pointer-events-none z-10"
          style={{ textShadow: "0 0 10px rgba(212,168,67,0.5)" }}
        >
          +{xp} XP
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function XPCircle({
  current,
  max,
  level,
  size = 120,
}: {
  current: number;
  max: number;
  level: number;
  size?: number;
}) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = max > 0 ? (current / max) * circumference : 0;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={6} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="#d4a843" strokeWidth={6} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ filter: "drop-shadow(0 0 6px rgba(212,168,67,0.3))" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold text-white">{level}</span>
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Level</span>
      </div>
    </div>
  );
}

export function LevelUpModal({ show, level, onClose }: { show: boolean; level: number; onClose: () => void }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-lg p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="glass-panel rounded-2xl p-8 text-center max-w-xs w-full border border-[#d4a843]/30 shadow-[0_0_30px_rgba(212,168,67,0.2)]"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring" }}>
              <span className="material-symbols-outlined text-[56px] text-[#d4a843] fill-1 block mb-4" style={{ filter: "drop-shadow(0 0 15px rgba(212,168,67,0.5))" }}>emoji_events</span>
            </motion.div>
            <h2 className="text-2xl font-black text-white mb-2">Level Up!</h2>
            <p className="text-[#d4a843] text-4xl font-black mb-2" style={{ textShadow: "0 0 20px rgba(212,168,67,0.4)" }}>{level}</p>
            <p className="text-sm text-slate-400 mb-6">Keep forging your streaks!</p>
            <button
              onClick={onClose}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black font-bold hover:shadow-[0_0_15px_rgba(45,212,191,0.3)] transition-all"
            >
              Continue
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
