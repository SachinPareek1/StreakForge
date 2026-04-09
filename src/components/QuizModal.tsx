import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { sessionAPI } from "@/api/client";
import type { QuizQuestion, QuizResult, UnlockedAchievement } from "@/types";
import AchievementPopup from "@/components/AchievementPopup";

interface QuizModalProps {
    sessionId: string;
    onComplete: (bonusXP: number) => void;
    onSkip: () => void;
}

type Phase = "loading" | "quiz" | "results";

export default function QuizModal({ sessionId, onComplete, onSkip }: QuizModalProps) {
    const [phase, setPhase] = useState<Phase>("loading");
    const [questions, setQuestions] = useState<QuizQuestion[]>([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState<number[]>([]);
    const [selected, setSelected] = useState<number | null>(null);
    const [result, setResult] = useState<QuizResult | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pendingAchievements, setPendingAchievements] = useState<UnlockedAchievement[]>([]);
    const [showingAchievements, setShowingAchievements] = useState(false);

    useEffect(() => {
        sessionAPI.generateQuiz(sessionId)
            .then((data) => { setQuestions(data.questions); setAnswers(new Array(data.questions.length).fill(-1)); setPhase("quiz"); })
            .catch((e) => { setError(e instanceof Error ? e.message : "Failed to generate quiz"); });
    }, [sessionId]);

    const handleSelectOption = (optionIdx: number) => { if (!submitting) setSelected(optionIdx); };

    const handleNext = () => {
        if (selected === null) return;
        const newAnswers = [...answers]; newAnswers[currentIdx] = selected; setAnswers(newAnswers); setSelected(null);
        if (currentIdx < questions.length - 1) { setCurrentIdx(currentIdx + 1); }
        else {
            setSubmitting(true);
            sessionAPI.submitQuiz(sessionId, newAnswers)
                .then((res) => {
                    setResult(res);
                    if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
                        setPendingAchievements(res.newlyUnlocked);
                        setShowingAchievements(true);
                    }
                    setPhase("results");
                })
                .catch(() => { setError("Failed to submit quiz. Your answers were not recorded."); })
                .finally(() => setSubmitting(false));
        }
    };

    const isLastQuestion = currentIdx === questions.length - 1;
    const getBonusLabel = (bonusXP: number) => {
        if (bonusXP >= 50) return "Perfect!";
        if (bonusXP >= 30) return "Great Job!";
        if (bonusXP >= 15) return "Not Bad!";
        return "Keep Trying!";
    };

    return (
        <>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-lg p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="glass-panel rounded-2xl p-6 w-full max-w-md border border-white/10 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Loading */}
                {phase === "loading" && !error && (
                    <div className="flex flex-col items-center py-8">
                        <div className="flex gap-1.5 mb-4">
                            <div className="size-2.5 bg-[#2dd4bf]/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                            <div className="size-2.5 bg-[#2dd4bf]/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                            <div className="size-2.5 bg-[#2dd4bf]/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <p className="text-sm text-slate-400">Generating quiz from your session goal...</p>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="flex flex-col items-center py-8">
                        <span className="material-symbols-outlined text-red-400 text-[32px] mb-4">error</span>
                        <p className="text-sm text-slate-400 text-center mb-4">{error}</p>
                        <button onClick={onSkip} className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/5 text-white text-sm font-medium hover:bg-white/10 transition-all">Close</button>
                    </div>
                )}

                {/* Quiz */}
                {phase === "quiz" && questions.length > 0 && (
                    <>
                        <div className="flex items-center justify-between mb-5">
                            <span className="text-xs text-slate-400 font-medium">Question {currentIdx + 1} of {questions.length}</span>
                            <div className="flex gap-1.5">
                                {questions.map((_, i) => (
                                    <div key={i} className={`size-2 rounded-full transition-all ${i < currentIdx ? "bg-[#2dd4bf]" : i === currentIdx ? "bg-[#2dd4bf]/60 shadow-[0_0_6px_rgba(45,212,191,0.4)]" : "bg-white/10"
                                        }`} />
                                ))}
                            </div>
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div key={currentIdx} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                                <h3 className="text-base font-bold text-white mb-5 leading-snug">{questions[currentIdx].question}</h3>
                                <div className="space-y-2">
                                    {questions[currentIdx].options.map((opt, i) => (
                                        <button key={i} onClick={() => handleSelectOption(i)} disabled={submitting}
                                            className={`w-full text-left px-4 py-3.5 rounded-xl text-sm transition-all border ${selected === i
                                                    ? "border-[#2dd4bf]/40 bg-[#2dd4bf]/10 text-white font-medium shadow-[0_0_10px_rgba(45,212,191,0.15)]"
                                                    : "border-white/5 bg-white/[0.03] text-slate-300 hover:bg-white/5 hover:border-white/10"
                                                }`}
                                        >
                                            <span className={`inline-flex items-center justify-center size-6 rounded-full text-xs font-bold mr-3 ${selected === i ? "bg-[#2dd4bf]/20 text-[#2dd4bf]" : "bg-white/5 text-slate-500"
                                                }`}>{String.fromCharCode(65 + i)}</span>
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        </AnimatePresence>

                        <div className="flex gap-3 mt-6">
                            <button onClick={onSkip} className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/5 transition-all">Skip Quiz</button>
                            <button onClick={handleNext} disabled={selected === null || submitting}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black text-sm font-bold hover:shadow-[0_0_15px_rgba(45,212,191,0.3)] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {submitting ? (
                                    <div className="flex gap-1">
                                        <div className="size-1.5 bg-black/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                        <div className="size-1.5 bg-black/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                        <div className="size-1.5 bg-black/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                    </div>
                                ) : isLastQuestion ? "Submit" : (
                                    <>Next <span className="material-symbols-outlined text-sm">arrow_forward</span></>
                                )}
                            </button>
                        </div>
                    </>
                )}

                {/* Results */}
                {phase === "results" && result && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-4">
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}>
                            {result.bonusXP > 0 ? (
                                <span className="material-symbols-outlined text-[48px] text-[#d4a843] fill-1 mb-3 block" style={{ filter: "drop-shadow(0 0 12px rgba(212,168,67,0.5))" }}>workspace_premium</span>
                            ) : (
                                <span className="material-symbols-outlined text-[48px] text-slate-500 mb-3 block">check_circle</span>
                            )}
                        </motion.div>

                        <h3 className="text-lg font-bold text-white mb-1">{getBonusLabel(result.bonusXP)}</h3>
                        <p className="text-sm text-slate-400 mb-4">{result.score}/{result.total} correct</p>

                        {result.bonusXP > 0 && (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                                className="px-5 py-2.5 rounded-xl bg-[#d4a843]/10 border border-[#d4a843]/20 mb-5 shadow-[0_0_15px_rgba(212,168,67,0.15)]"
                            >
                                <span className="text-[#d4a843] font-bold text-lg">+{result.bonusXP} Bonus XP</span>
                            </motion.div>
                        )}

                        {/* Answer review */}
                        <div className="w-full space-y-2 mb-5 max-h-40 overflow-y-auto">
                            {questions.map((q, i) => {
                                const isCorrect = answers[i] === result.correctAnswers[i];
                                return (
                                    <div key={i} className={`flex items-start gap-2 px-3 py-2.5 rounded-xl text-xs border ${isCorrect ? "bg-emerald-500/10 border-emerald-500/20" : "bg-red-500/10 border-red-500/20"
                                        }`}>
                                        <span className={`material-symbols-outlined text-base shrink-0 mt-0.5 fill-1 ${isCorrect ? "text-emerald-400" : "text-red-400"}`}>
                                            {isCorrect ? "check_circle" : "cancel"}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-white font-medium truncate">{q.question}</p>
                                            {!isCorrect && <p className="text-slate-400 mt-0.5">Answer: {q.options[result.correctAnswers[i]]}</p>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <button onClick={() => onComplete(result.bonusXP)}
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-black text-sm font-bold hover:shadow-[0_0_15px_rgba(45,212,191,0.3)] transition-all"
                        >Continue</button>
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
