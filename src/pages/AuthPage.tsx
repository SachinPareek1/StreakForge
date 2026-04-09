import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Navigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { authAPI } from "@/api/client";
import Skeleton from "@/components/Skeleton";
import { toast } from "sonner";

const floatingFeatures = [
  { icon: "local_fire_department", label: "Streaks", x: "8%", y: "18%", delay: 0 },
  { icon: "psychology", label: "AI Coach", x: "85%", y: "15%", delay: 0.5 },
  { icon: "emoji_events", label: "Achievements", x: "12%", y: "78%", delay: 1 },
  { icon: "leaderboard", label: "Compete", x: "82%", y: "75%", delay: 1.5 },
  { icon: "analytics", label: "Analytics", x: "6%", y: "48%", delay: 2 },
  { icon: "quiz", label: "Quizzes", x: "90%", y: "48%", delay: 2.5 },
];

type AuthView = "login" | "register" | "otp";

export default function AuthPage() {
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
  const { user, loading, loginWithToken } = useAuth();
  const [searchParams] = useSearchParams();

  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP state
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const verify = searchParams.get("verify");
    if (verify === "success") toast.success("Email verified! You can now sign in.");
    else if (verify === "expired") toast.error("Verification link expired.");
    else if (verify === "error") toast.error("Verification failed.");
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f1e]">
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  const handleOTPChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOTPKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOTPPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newDigits = [...otpDigits];
    text.split("").forEach((ch, i) => { newDigits[i] = ch; });
    setOtpDigits(newDigits);
    const nextEmpty = text.length < 6 ? text.length : 5;
    otpRefs.current[nextEmpty]?.focus();
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!email || !password) { setFormError("Email and password are required"); return; }
    setSubmitting(true);
    try {
      const res = await authAPI.login(email, password);
      loginWithToken(res.token);
    } catch (err: any) {
      setFormError(err.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!name || !email || !password) { setFormError("All fields are required"); return; }
    if (password.length < 6) { setFormError("Password must be at least 6 characters"); return; }
    if (password !== confirmPassword) { setFormError("Passwords do not match"); return; }
    setSubmitting(true);
    try {
      await authAPI.register(name, email, password);
      setView("otp");
      setOtpDigits(["", "", "", "", "", ""]);
    } catch (err: any) {
      setFormError(err.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOTP = async () => {
    const otp = otpDigits.join("");
    if (otp.length !== 6) { setFormError("Please enter the full 6-digit code"); return; }
    setFormError("");
    setSubmitting(true);
    try {
      const res = await authAPI.verifyOTP(email, otp);
      toast.success("Email verified!");
      loginWithToken(res.token);
    } catch (err: any) {
      setFormError(err.message || "Invalid code");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    try {
      await authAPI.resendVerification(email);
      toast.success("New code sent!");
    } catch { toast.error("Failed to resend code"); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0f1e] px-4 relative overflow-hidden selection:bg-[#13eccf] selection:text-[#0a0f1e]">

      {/* Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[700px] h-[700px] bg-[#13eccf]/12 rounded-full filter blur-[140px] animate-blob" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[700px] h-[700px] bg-indigo-600/15 rounded-full filter blur-[140px] animate-blob" style={{ animationDelay: "3s" }} />
        <div className="absolute top-[30%] left-[50%] -translate-x-1/2 w-[500px] h-[500px] bg-purple-800/8 rounded-full filter blur-[100px] animate-blob" style={{ animationDelay: "6s" }} />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: `linear-gradient(rgba(45,212,191,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(45,212,191,.4) 1px, transparent 1px)`, backgroundSize: "80px 80px" }} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0a0f1e_80%)]" />
      </div>

      {/* Floating pills (desktop) */}
      <div className="hidden md:block fixed inset-0 z-[1] pointer-events-none">
        {floatingFeatures.map((f, i) => (
          <motion.div key={f.label} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2 + f.delay * 0.3, duration: 0.6, type: "spring" }} className="absolute" style={{ left: f.x, top: f.y }}>
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3 + i * 0.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] backdrop-blur-sm">
              <span className="material-symbols-outlined text-[#2dd4bf]/60 text-[14px]">{f.icon}</span>
              <span className="text-[10px] text-slate-500 font-medium">{f.label}</span>
            </motion.div>
          </motion.div>
        ))}
      </div>

      {/* Main Card */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center p-4 min-h-screen w-full max-w-lg">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="w-full rounded-3xl flex flex-col items-center text-center overflow-hidden group/card"
          style={{
            background: "linear-gradient(145deg, rgba(16, 25, 45, 0.75) 0%, rgba(10, 15, 30, 0.85) 100%)",
            backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
            border: "1px solid rgba(45, 212, 191, 0.1)",
            boxShadow: "0 25px 60px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(45, 212, 191, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.03)",
          }}
        >
          <div className="w-full h-px bg-gradient-to-r from-transparent via-[#2dd4bf]/30 to-transparent" />

          <div className="w-full p-8 md:p-10">
            {/* Logo */}
            <div className="mb-6 flex flex-col items-center">
              <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2, type: "spring", stiffness: 150, damping: 15 }} className="relative mb-4">
                <div className="absolute inset-0 rounded-2xl bg-[#2dd4bf]/20 blur-xl scale-150 group-hover/card:bg-[#2dd4bf]/30 transition-all duration-700" />
                <div className="relative size-16 rounded-2xl bg-gradient-to-br from-[#2dd4bf] to-emerald-700 flex items-center justify-center shadow-[0_0_30px_rgba(45,212,191,0.25)] overflow-hidden">
                  <img src="/logo.png" alt="StreakForge" className="size-12 object-contain drop-shadow-lg" />
                </div>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }} className="absolute -inset-2 rounded-2xl border border-dashed border-[#2dd4bf]/15" />
              </motion.div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                <span className="text-gradient-primary">Streak</span><span className="text-white">Forge</span>
              </h2>
              <p className="text-slate-500 text-xs font-medium mt-1">Forge your habits. Level up your life.</p>
            </div>

            <AnimatePresence mode="wait">
              {/* ═══ OTP VERIFICATION VIEW ═══ */}
              {view === "otp" ? (
                <motion.div key="otp" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="flex flex-col items-center gap-4">
                  <div className="size-16 rounded-full bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#2dd4bf] text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_read</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">Enter Verification Code</h3>
                  <p className="text-sm text-slate-400 max-w-xs">
                    We sent a 6-digit code to <strong className="text-white">{email}</strong>
                  </p>

                  {/* Error */}
                  {formError && (
                    <div className="w-full p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-left flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px]">error</span>
                      {formError}
                    </div>
                  )}

                  {/* OTP Input */}
                  <div className="flex gap-2.5 my-2" onPaste={handleOTPPaste}>
                    {otpDigits.map((d, i) => (
                      <input
                        key={i}
                        ref={(el) => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={d}
                        onChange={(e) => handleOTPChange(i, e.target.value)}
                        onKeyDown={(e) => handleOTPKeyDown(i, e)}
                        className={`w-12 h-14 text-center text-xl font-bold rounded-xl border transition-all focus:outline-none ${
                          d ? "bg-[#2dd4bf]/10 border-[#2dd4bf]/30 text-[#2dd4bf]" : "bg-white/[0.04] border-white/[0.08] text-white"
                        } focus:border-[#2dd4bf]/50 focus:bg-[#2dd4bf]/5`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={handleVerifyOTP}
                    disabled={submitting || otpDigits.join("").length !== 6}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-[#0a0f1e] font-bold text-sm shadow-[0_4px_20px_rgba(45,212,191,0.3)] hover:shadow-[0_8px_30px_rgba(45,212,191,0.4)] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
                  >
                    {submitting ? <div className="size-5 border-2 border-[#0a0f1e]/30 border-t-[#0a0f1e] rounded-full animate-spin" /> : (
                      <><span className="material-symbols-outlined text-lg">verified</span>Verify & Sign In</>
                    )}
                  </button>
                  <div className="flex items-center gap-3 text-xs">
                    <button onClick={handleResend} className="text-slate-400 hover:text-[#2dd4bf] transition-colors font-medium">Resend Code</button>
                    <span className="text-slate-700">•</span>
                    <button onClick={() => { setView("register"); setFormError(""); }} className="text-slate-400 hover:text-white transition-colors font-medium">Go Back</button>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="forms" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {/* Tab Switcher */}
                  <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] mb-6 w-full">
                    {(["login", "register"] as const).map((t) => (
                      <button key={t} onClick={() => { setView(t); setFormError(""); }} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${view === t ? "bg-[#2dd4bf] text-[#0a0f1e] shadow-[0_0_15px_rgba(45,212,191,0.25)]" : "text-slate-400 hover:text-white"}`}>
                        {t === "login" ? "Sign In" : "Create Account"}
                      </button>
                    ))}
                  </div>

                  {/* Error */}
                  <AnimatePresence>
                    {formError && (
                      <motion.div initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -8, height: 0 }} className="w-full mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-left flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px]">error</span>
                        {formError}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence mode="wait">
                    {view === "login" ? (
                      <motion.form key="login" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} onSubmit={handleEmailLogin} className="w-full flex flex-col gap-4">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg">mail</span>
                          <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 focus:bg-white/[0.06] transition-all" autoComplete="email" />
                        </div>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg">lock</span>
                          <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-12 pr-12 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 focus:bg-white/[0.06] transition-all" autoComplete="current-password" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                            <span className="material-symbols-outlined text-lg">{showPassword ? "visibility_off" : "visibility"}</span>
                          </button>
                        </div>
                        <button type="submit" disabled={submitting} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-[#0a0f1e] font-bold text-sm tracking-wide shadow-[0_4px_20px_rgba(45,212,191,0.3)] hover:shadow-[0_8px_30px_rgba(45,212,191,0.4)] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2">
                          {submitting ? <div className="size-5 border-2 border-[#0a0f1e]/30 border-t-[#0a0f1e] rounded-full animate-spin" /> : (<><span className="material-symbols-outlined text-lg">login</span>Sign In</>)}
                        </button>
                      </motion.form>
                    ) : (
                      <motion.form key="register" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} onSubmit={handleRegister} className="w-full flex flex-col gap-3.5">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg">person</span>
                          <input type="text" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 focus:bg-white/[0.06] transition-all" autoComplete="name" />
                        </div>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg">mail</span>
                          <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 focus:bg-white/[0.06] transition-all" autoComplete="email" />
                        </div>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg">lock</span>
                          <input type={showPassword ? "text" : "password"} placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-12 pr-12 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 focus:bg-white/[0.06] transition-all" autoComplete="new-password" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                            <span className="material-symbols-outlined text-lg">{showPassword ? "visibility_off" : "visibility"}</span>
                          </button>
                        </div>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg">lock</span>
                          <input type="password" placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-[#2dd4bf]/30 focus:bg-white/[0.06] transition-all" autoComplete="new-password" />
                        </div>
                        <button type="submit" disabled={submitting} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2dd4bf] to-emerald-500 text-[#0a0f1e] font-bold text-sm tracking-wide shadow-[0_4px_20px_rgba(45,212,191,0.3)] hover:shadow-[0_8px_30px_rgba(45,212,191,0.4)] hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2">
                          {submitting ? <div className="size-5 border-2 border-[#0a0f1e]/30 border-t-[#0a0f1e] rounded-full animate-spin" /> : (<><span className="material-symbols-outlined text-lg">person_add</span>Create Account</>)}
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Divider + Google */}
                  <div className="w-full flex items-center gap-4 my-5">
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                    <span className="text-[10px] text-slate-600 uppercase font-semibold tracking-wider">or</span>
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                  </div>
                  <motion.a href={`${apiUrl}/auth/google`} whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }} className="relative w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-900 font-bold py-3.5 px-6 rounded-xl transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:shadow-[0_8px_30px_rgba(45,212,191,0.15)] group/btn overflow-hidden">
                    <div className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-[#2dd4bf]/10 to-transparent" />
                    <svg className="size-5 relative" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                    <span className="relative text-sm">Continue with Google</span>
                  </motion.a>
                  <div className="flex items-center justify-center gap-4 mt-4">
                    {[{ icon: "lock", label: "Secure" }, { icon: "verified_user", label: "Private" }, { icon: "speed", label: "Fast" }].map((t) => (
                      <div key={t.label} className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-emerald-500/50 text-[13px]">{t.icon}</span>
                        <span className="text-[10px] text-slate-600 font-medium">{t.label}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-full h-px bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent" />
        </motion.div>

        {/* Bottom links */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.5 }} className="mt-6 flex flex-col items-center gap-3">
          <Link to="/about" className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.03] border border-white/[0.06] text-slate-500 hover:text-[#2dd4bf] hover:border-[#2dd4bf]/20 text-xs tracking-wider uppercase font-semibold transition-all duration-300">
            <span className="material-symbols-outlined text-[14px]">info</span>
            About Project
          </Link>
          <span className="text-slate-700 text-[10px] tracking-wider uppercase font-semibold select-none">v 2.5.0 • StreakForge Premium</span>
        </motion.div>
      </div>
    </div>
  );
}
