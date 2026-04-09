import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { aiAPI, userAPI, habitsAPI } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { ChatMessage, User, Habit } from "@/types";
import EmptyState from "@/components/EmptyState";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const SUGGESTIONS = [
  "How can I improve my streak?",
  "Give me a reflection question",
  "Tips for staying consistent",
  "What should I focus on today?",
];

export default function CoachPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [profile, setProfile] = useState<User | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    Promise.all([
      aiAPI.history().catch(() => []),
      userAPI.profile().catch(() => null),
      habitsAPI.list().catch(() => []),
    ]).then(([history, p, h]) => {
      setMessages(history);
      if (p) setProfile(p);
      setHabits(h);
      setHistoryLoading(false);
    });
  }, []);

  const handleSend = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: msg, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const { reply } = await aiAPI.chat(msg);
      const sanitized = reply.substring(0, 5000).replace(/<script[^>]*>.*?<\/script>/gi, "");
      const aiMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: "assistant", content: sanitized, timestamp: new Date().toISOString() };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (e) {
      const errMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: e instanceof Error ? e.message : "Unable to connect to coach. Make sure your backend is running.",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = async () => {
    try { await aiAPI.clearHistory(); setMessages([]); } catch { }
  };

  const handleSaveNote = (content: string) => {
    navigator.clipboard.writeText(content).then(() => {
      toast.success("Note copied to clipboard!");
    }).catch(() => {
      toast.error("Failed to copy note");
    });
  };

  const formatTime = (ts: string) =>
    new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

  const needsDateSep = (idx: number) => {
    if (idx === 0) return true;
    return new Date(messages[idx].timestamp).toDateString() !== new Date(messages[idx - 1].timestamp).toDateString();
  };

  const getDateLabel = (ts: string) => {
    const d = new Date(ts);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return `Today, ${formatTime(ts)}`;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${formatTime(ts)}`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + `, ${formatTime(ts)}`;
  };

  // Detect if coach message is a "Pro Tips" response
  const isProTip = (content: string) => content.length > 150 && (content.includes("**") || content.includes("1.") || content.includes("•"));

  // Parse markdown-style bold in content
  const renderContent = (content: string) => {
    const parts = content.split(/\n\n+/);
    return parts.map((part, i) => {
      // Numbered step with bold title
      const numberedMatch = part.match(/^(\d+)\.\s+\*\*(.+?)\*\*[.:]\s*(.*)/s);
      if (numberedMatch) {
        return (
          <div key={i} className="flex gap-3 items-start bg-white/5 p-3 rounded-lg border border-white/5 mb-3 last:mb-0">
            <span className="flex items-center justify-center size-6 rounded bg-[#13eccf]/20 text-[#13eccf] text-xs font-bold mt-0.5">
              {numberedMatch[1]}
            </span>
            <p className="text-sm text-slate-300">
              <strong className="text-white">{numberedMatch[2]}</strong>
              {numberedMatch[3] ? `. ${numberedMatch[3]}` : ""}
            </p>
          </div>
        );
      }
      // Bullet points
      if (part.startsWith("- ") || part.startsWith("• ")) {
        const bulletMatch = part.match(/^[-•]\s+\*\*(.+?)\*\*[.:]\s*(.*)/s);
        if (bulletMatch) {
          return (
            <div key={i} className="flex gap-3 items-start bg-white/5 p-3 rounded-lg border border-white/5 mb-3 last:mb-0">
              <span className="flex items-center justify-center size-6 rounded bg-[#13eccf]/20 text-[#13eccf] text-xs font-bold mt-0.5">•</span>
              <p className="text-sm text-slate-300">
                <strong className="text-white">{bulletMatch[1]}</strong>
                {bulletMatch[2] ? `. ${bulletMatch[2]}` : ""}
              </p>
            </div>
          );
        }
      }
      // Inline bold
      const boldParts = part.split(/\*\*(.+?)\*\*/g);
      if (boldParts.length > 1) {
        return (
          <p key={i} className="mb-3 last:mb-0 text-sm">
            {boldParts.map((bp, j) =>
              j % 2 === 1 ? <strong key={j} className="text-white font-bold">{bp}</strong> : <span key={j}>{bp}</span>
            )}
          </p>
        );
      }
      return <p key={i} className="mb-3 last:mb-0 text-sm">{part}</p>;
    });
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-0rem)] overflow-hidden relative">
      {/* Dark Overlay — Stitch */}
      <div className="absolute inset-0 bg-[#0a0f1e]/95 backdrop-blur-sm z-0" />

      {/* Header — Stitch: psychology icon, BETA badge, History + Clear Chat */}
      <header className="relative z-10 h-16 shrink-0 border-b border-slate-800/60 bg-[#0a0f1e]/80 backdrop-blur-md flex items-center justify-between px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-gradient-to-tr from-[#13eccf] to-[#0eac96] flex items-center justify-center shadow-lg shadow-[#13eccf]/20">
            <span className="material-symbols-outlined text-[#0a0f1e] text-lg font-bold">psychology</span>
          </div>
          <div>
            <h2 className="text-white font-bold text-lg tracking-tight flex items-center gap-2">
              AI Performance Coach
              <span className="px-2 py-0.5 rounded-full bg-[#ffd700]/10 text-[#ffd700] text-[10px] uppercase font-bold tracking-wider border border-[#ffd700]/20">
                Beta
              </span>
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {messages.length > 0 && (
            <>
              <button className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors text-sm font-medium">
                <span className="material-symbols-outlined text-lg">history</span>
                History
              </button>
              <button
                onClick={handleClearChat}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors text-sm font-medium border border-transparent hover:border-rose-500/20"
              >
                <span className="material-symbols-outlined text-lg">delete</span>
                <span className="hidden sm:inline">Clear Chat</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Chat Area — Stitch */}
      <div ref={scrollRef} className="relative z-10 flex-1 overflow-y-auto p-4 md:p-6 lg:px-10 flex flex-col gap-6 scroll-smooth">
        {historyLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex gap-1.5">
              <div className="size-2 bg-[#13eccf]/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <div className="size-2 bg-[#13eccf]/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <div className="size-2 bg-[#13eccf]/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <EmptyState
              icon={<span className="material-symbols-outlined text-[32px] text-[#13eccf]">psychology</span>}
              title="Start a Conversation"
              description="Ask your AI coach for motivation, reflection questions, or habit advice"
            />
            <div className="flex flex-wrap justify-center gap-2 mt-6 max-w-md">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-[#13eccf]/30 text-xs font-medium text-slate-300 hover:text-white transition-all"
                >
                  <span className="material-symbols-outlined text-[#13eccf] text-sm">auto_awesome</span>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg, idx) => (
              <div key={msg.id}>
                {/* Date separator */}
                {needsDateSep(idx) && (
                  <div className="flex justify-center pb-4">
                    <div className="inline-flex items-center justify-center p-1 rounded-full bg-slate-800/50 border border-slate-700/50 mb-2">
                      <span className="text-xs text-slate-400 px-3">{getDateLabel(msg.timestamp)}</span>
                    </div>
                  </div>
                )}

                {msg.role === "assistant" ? (
                  /* AI Message — Stitch style */
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex gap-4 max-w-5xl mx-auto w-full"
                  >
                    {/* Coach Avatar — Stitch: gradient bg with smart_toy icon */}
                    <div className="size-10 rounded-full bg-gradient-to-b from-slate-700 to-slate-800 flex items-center justify-center shrink-0 border border-slate-600 shadow-lg relative">
                      <span className="material-symbols-outlined text-[#13eccf] text-xl">smart_toy</span>
                      <div className="absolute -bottom-1 -right-1 size-3 bg-green-500 rounded-full border-2 border-[#0a0f1e]" />
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                      <span className="text-xs font-semibold text-slate-400 ml-1 flex items-center gap-1">
                        Coach
                        {isProTip(msg.content) && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#13eccf]/10 text-[#13eccf] uppercase tracking-wide">Pro Tips</span>
                        )}
                      </span>
                      {/* Message bubble — Stitch: rounded-2xl rounded-tl-none, border-l-4 for pro tips */}
                      <div
                        className={`glass-panel p-5 rounded-2xl rounded-tl-none text-slate-200 leading-relaxed shadow-sm relative overflow-hidden group ${isProTip(msg.content) ? "border-l-4 border-l-[#13eccf] p-6 shadow-md" : ""
                          }`}
                      >
                        {/* Decorative glow for pro tips */}
                        {isProTip(msg.content) && (
                          <div className="absolute top-0 right-0 w-32 h-32 bg-[#13eccf]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                        )}
                        <div className="whitespace-pre-wrap">{renderContent(msg.content)}</div>
                        {/* Action buttons — Stitch */}
                        {isProTip(msg.content) && (
                          <div className="flex gap-3 mt-4">
                            <button
                              onClick={() => navigate("/dashboard")}
                              className="flex items-center gap-2 px-4 py-2 bg-[#13eccf]/10 hover:bg-[#13eccf]/20 text-[#13eccf] text-xs font-bold rounded-lg transition-colors border border-[#13eccf]/20"
                            >
                              <span className="material-symbols-outlined text-sm">add_circle</span>
                              View Dashboard
                            </button>
                            <button
                              onClick={() => handleSaveNote(msg.content)}
                              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold rounded-lg transition-colors border border-white/10"
                            >
                              <span className="material-symbols-outlined text-sm">content_copy</span>
                              Save Note
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  /* User Message — Stitch style */
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex gap-4 max-w-5xl mx-auto w-full self-end flex-row-reverse"
                  >
                    {/* User Avatar — Stitch */}
                    <div className="size-10 rounded-full bg-slate-700 overflow-hidden shrink-0 border border-slate-600 shadow-lg">
                      {profile?.avatar ? (
                        <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-sm font-bold text-slate-400">
                            {profile?.name?.charAt(0) || user?.name?.charAt(0) || "?"}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 items-end">
                      <span className="text-xs font-semibold text-slate-400 mr-1">You</span>
                      {/* User bubble — Stitch: bg-primary, rounded-2xl rounded-tr-none */}
                      <div className="bg-[#13eccf] text-[#0a0f1e] p-5 rounded-2xl rounded-tr-none font-medium leading-relaxed shadow-[0_4px_20px_-5px_rgba(19,236,207,0.3)]">
                        <span className="whitespace-pre-wrap">{msg.content}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            ))}
          </AnimatePresence>
        )}

        {/* Loading indicator */}
        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 max-w-5xl mx-auto w-full">
            <div className="size-10 rounded-full bg-gradient-to-b from-slate-700 to-slate-800 flex items-center justify-center shrink-0 border border-slate-600 shadow-lg">
              <span className="material-symbols-outlined text-[#13eccf] text-xl">smart_toy</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-400 ml-1">Coach</span>
              <div className="glass-panel p-5 rounded-2xl rounded-tl-none">
                <div className="flex gap-1.5">
                  <div className="size-2 bg-[#13eccf]/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="size-2 bg-[#13eccf]/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="size-2 bg-[#13eccf]/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Spacer for input area */}
        <div className="h-24" />
      </div>

      {/* Input Area — Stitch: glass-input, attach_file button, gradient send */}
      <div className="relative z-20 p-4 md:p-6 lg:px-10 pb-24 lg:pb-6">
        <div className="max-w-5xl mx-auto">
          <div className="glass-input rounded-2xl p-2 flex items-end gap-2 shadow-2xl relative">
            {/* Attach button — Stitch */}
            <button className="p-3 text-slate-400 hover:text-[#13eccf] transition-colors rounded-xl hover:bg-white/5 shrink-0 flex items-center justify-center" title="Attach file">
              <span className="material-symbols-outlined">attach_file</span>
            </button>
            <div className="flex-1 py-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask your coach anything..."
                className="w-full bg-transparent border-none focus:ring-0 focus:outline-none text-white placeholder-slate-500 text-base leading-relaxed"
              />
            </div>
            <div className="flex items-center gap-1 pb-1">
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                className="h-10 px-6 rounded-xl bg-gradient-to-r from-[#13eccf] to-[#0eac96] text-[#0a0f1e] font-bold text-sm tracking-wide shadow-lg shadow-[#13eccf]/25 hover:shadow-[#13eccf]/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
              >
                <span>Send</span>
                <span className="material-symbols-outlined text-lg">send</span>
              </button>
            </div>
          </div>
          <div className="text-center mt-3">
            <p className="text-[10px] text-slate-600">AI Coach can make mistakes. Verify important information.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
