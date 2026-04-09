import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

/* ─────────────────────── DATA ─────────────────────── */

const features = [
  {
    icon: "psychology",
    title: "AI-Powered Coaching",
    desc: "Dual-provider architecture (Google Gemini + OpenRouter) ensures reliable, personalized coaching with live user-data injection.",
    gradient: "from-violet-500 to-purple-600",
    glow: "shadow-purple-500/20",
  },
  {
    icon: "local_fire_department",
    title: "Gamification Engine",
    desc: "Dynamic XP system with exponential leveling, streak multipliers, and a competitive global leaderboard.",
    gradient: "from-amber-500 to-orange-600",
    glow: "shadow-amber-500/20",
  },
  {
    icon: "shield",
    title: "Security Hardened",
    desc: "Google OAuth 2.0, rate limiting, input sanitization, NoSQL injection protection, and secure HttpOnly cookies.",
    gradient: "from-emerald-500 to-teal-600",
    glow: "shadow-emerald-500/20",
  },
  {
    icon: "quiz",
    title: "AI-Generated Quizzes",
    desc: "Focus-session quizzes auto-generated from your declared study goals, awarding bonus XP for knowledge retention.",
    gradient: "from-blue-500 to-cyan-600",
    glow: "shadow-blue-500/20",
  },
  {
    icon: "analytics",
    title: "Deep Analytics",
    desc: "Weekly activity breakdowns, XP trend charts, habit heatmaps, and session history — all visualized in real-time.",
    gradient: "from-pink-500 to-rose-600",
    glow: "shadow-pink-500/20",
  },
  {
    icon: "military_tech",
    title: "Achievement System",
    desc: "Milestone-based badges unlocked through consistency. Visual progress tracking with gradient iconography.",
    gradient: "from-yellow-500 to-amber-600",
    glow: "shadow-yellow-500/20",
  },
];

const techStack = [
  { name: "React 18", desc: "Component UI", icon: "web" },
  { name: "TypeScript", desc: "Type Safety", icon: "code" },
  { name: "Vite", desc: "Build Tool", icon: "bolt" },
  { name: "Tailwind CSS", desc: "Styling", icon: "palette" },
  { name: "Framer Motion", desc: "Animations", icon: "animation" },
  { name: "Node.js", desc: "Runtime", icon: "dns" },
  { name: "Express.js", desc: "API Server", icon: "api" },
  { name: "MongoDB Atlas", desc: "Database", icon: "storage" },
  { name: "Google Gemini", desc: "Primary AI", icon: "smart_toy" },
  { name: "OpenRouter", desc: "Fallback AI", icon: "route" },
  { name: "Passport.js", desc: "OAuth", icon: "lock" },
  { name: "Mongoose", desc: "ODM", icon: "schema" },
];

const team = [
  {
    name: "Sachin Pareek",
    id: "R43291",
    role: "Team Leader & Core System Architect",
    avatar: "S",
    gradient: "from-[#2dd4bf] to-emerald-600",
    contributions: [
      { icon: "architecture", label: "System Architecture & DFD Design" },
      { icon: "terminal", label: "Full Backend Development (Express.js)" },
      { icon: "security", label: "OAuth 2.0 & Security Hardening" },
      { icon: "database", label: "MongoDB Schema Design" },
      { icon: "smart_toy", label: "Dual AI Engine (Gemini + OpenRouter)" },
      { icon: "integration_instructions", label: "Full-Stack System Integration" },
    ],
  },
  {
    name: "Siddharth Sharma",
    id: "R43695",
    role: "Frontend Developer & UI Engineer",
    avatar: "S",
    gradient: "from-blue-500 to-indigo-600",
    contributions: [
      { icon: "web", label: "React Frontend (Vite + TypeScript)" },
      { icon: "widgets", label: "Reusable Component Architecture" },
      { icon: "data_object", label: "State Management (Context + Hooks)" },
      { icon: "api", label: "Frontend-Backend API Integration" },
      { icon: "dashboard_customize", label: "Responsive Dashboard & UI/UX" },
    ],
  },
  {
    name: "Ankit Lamba",
    id: "R44208",
    role: "Integration Engineer & QA Lead",
    avatar: "A",
    gradient: "from-purple-500 to-pink-600",
    contributions: [
      { icon: "integration_instructions", label: "Feature Integration & CRUD Ops" },
      { icon: "bug_report", label: "API Testing & Debugging (Postman)" },
      { icon: "psychology", label: "AI Response & Fallback Testing" },
      { icon: "verified", label: "Edge Case & Validation Testing" },
      { icon: "description", label: "Documentation & QA Support" },
    ],
  },
];

const securityLayers = [
  { threat: "DDoS / Brute Force", mitigation: "Rate limiting (200 req/min global, 20/min AI)", icon: "shield" },
  { threat: "XSS Attacks", mitigation: "Input sanitization & HTML stripping", icon: "cleaning_services" },
  { threat: "NoSQL Injection", mitigation: "ObjectId validation on all params", icon: "gpp_good" },
  { threat: "Session Hijacking", mitigation: "HttpOnly, SameSite=Lax, Secure cookies", icon: "cookie" },
  { threat: "Data Leakage", mitigation: "PII stripped from public endpoints", icon: "visibility_off" },
  { threat: "Secret Exposure", mitigation: "Strict env validation — crash on missing secrets", icon: "key" },
];

/* ─────────────────── ANIMATION HELPERS ─────────────── */

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: (i: number) => ({
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] },
  }),
};

/* ────────────────── REUSABLE COMPONENTS ────────────── */

function SectionHeading({ badge, title, subtitle }: { badge: string; title: string; subtitle: string }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      variants={fadeUp}
      custom={0}
      className="text-center mb-16"
    >
      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase bg-[#2dd4bf]/10 text-[#2dd4bf] border border-[#2dd4bf]/20 mb-4">
        <span className="size-1.5 rounded-full bg-[#2dd4bf] animate-pulse" />
        {badge}
      </span>
      <h2 className="text-3xl md:text-4xl font-bold text-white mt-3 mb-3">{title}</h2>
      <p className="text-slate-400 max-w-2xl mx-auto text-base md:text-lg leading-relaxed">{subtitle}</p>
    </motion.div>
  );
}

function GlowDivider() {
  return (
    <div className="relative my-24 mx-auto max-w-xs">
      <div className="h-px bg-gradient-to-r from-transparent via-[#2dd4bf]/40 to-transparent" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-2 rounded-full bg-[#2dd4bf]/60 shadow-[0_0_12px_rgba(45,212,191,0.4)]" />
    </div>
  );
}

/* ─────────────────── MAIN COMPONENT ─────────────────── */

export default function AboutPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroOpacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white overflow-x-hidden">

      {/* ─────────── FLOATING NAV BACK (only for non-logged-in users) ─────────── */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="fixed top-6 left-6 z-50"
        >
          <Link
            to="/"
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white hover:border-[#2dd4bf]/30 transition-all duration-300 text-sm font-medium"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back
          </Link>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════
          HERO SECTION
          ═══════════════════════════════════════════ */}
      <section ref={heroRef} className="relative min-h-[100vh] flex flex-col items-center justify-center px-6 overflow-hidden">
        {/* Ambient glows */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-[700px] h-[700px] bg-[#2dd4bf]/8 rounded-full filter blur-[140px] animate-blob" />
          <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-600/8 rounded-full filter blur-[120px] animate-blob" style={{ animationDelay: "3s" }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-slate-800/30 rounded-full filter blur-[100px]" />
        </div>

        {/* Grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(45,212,191,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(45,212,191,.3) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />

        <motion.div style={{ opacity: heroOpacity, y: heroY }} className="relative z-10 text-center max-w-4xl mx-auto">
          {/* JNU Logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, type: "spring", stiffness: 150 }}
            className="mb-6 flex justify-center"
          >
            <div className="relative">
              <img
                src="/jnu.png"
                alt="Jaipur National University"
                className="h-20 md:h-24 w-auto object-contain drop-shadow-[0_0_30px_rgba(45,212,191,0.15)]"
              />
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-xs md:text-sm tracking-[.25em] uppercase text-[#2dd4bf]/70 font-semibold mb-3"
          >
            Jaipur National University — School of Computer & System Sciences
          </motion.p>

          {/* Logo icon + Title */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.7 }}
            className="flex flex-col items-center gap-4 mb-6"
          >
            <div className="size-16 md:size-20 rounded-2xl bg-gradient-to-br from-[#2dd4bf] to-emerald-600 flex items-center justify-center shadow-[0_0_40px_rgba(45,212,191,0.3)] overflow-hidden">
              <img src="/logo.png" alt="StreakForge" className="size-14 md:size-16 object-contain" />
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight">
              <span className="text-gradient-primary">Streak</span>
              <span className="text-white">Forge</span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="text-lg md:text-xl text-slate-400 leading-relaxed max-w-2xl mx-auto mb-8"
          >
            A next-generation <span className="text-white font-semibold">gamified habit performance platform</span> combining
            productivity tracking with AI-driven coaching, intelligent quizzes, and competitive gamification.
          </motion.p>

          {/* Animated stat pills */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="flex flex-wrap justify-center gap-3 mb-10"
          >
            {[
              { icon: "bolt", label: "Real-time XP", value: "Dynamic" },
              { icon: "psychology", label: "AI Engine", value: "Dual-Provider" },
              { icon: "lock", label: "Auth", value: "OAuth 2.0" },
              { icon: "storage", label: "Database", value: "MongoDB Atlas" },
            ].map((pill, i) => (
              <motion.div
                key={pill.label}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.9 + i * 0.1, type: "spring", stiffness: 200 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm"
              >
                <span className="material-symbols-outlined text-[#2dd4bf] text-[16px]">{pill.icon}</span>
                <span className="text-xs text-slate-400">{pill.label}:</span>
                <span className="text-xs font-semibold text-white">{pill.value}</span>
              </motion.div>
            ))}
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4 }}
            className="flex flex-col items-center gap-2 text-slate-500"
          >
            <span className="text-xs tracking-wider uppercase">Scroll to explore</span>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="material-symbols-outlined text-[20px]">expand_more</span>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════
          ABOUT SECTION
          ═══════════════════════════════════════════ */}
      <section className="relative py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <SectionHeading
            badge="About"
            title="What is StreakForge?"
            subtitle="Transforming habit tracking into an engaging, adaptive, and intelligent experience."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={fadeUp}
            custom={1}
            className="relative rounded-2xl p-8 md:p-10"
            style={{
              background: "rgba(16, 25, 45, 0.6)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(45, 212, 191, 0.1)",
            }}
          >
            <div className="absolute top-0 right-0 w-40 h-40 bg-[#2dd4bf]/5 rounded-full filter blur-[80px]" />
            <div className="relative space-y-5 text-slate-300 leading-relaxed text-[15px] md:text-base">
              <p>
                <strong className="text-white">StreakForge</strong> is a gamified habit performance platform that enables users to
                build and maintain daily habits, track streaks and performance metrics, earn XP through consistent effort,
                and interact with an AI coach for personalized guidance and evaluation.
              </p>
              <p>
                Built on a scalable multi-layer architecture using <span className="text-[#2dd4bf]">React</span>,{" "}
                <span className="text-[#2dd4bf]">Node.js</span>, <span className="text-[#2dd4bf]">MongoDB Atlas</span>, and{" "}
                <span className="text-[#2dd4bf]">Google Gemini AI</span>, the platform combines productivity tracking with
                intelligent automation and AI-driven coaching.
              </p>
              <p>
                By integrating gamification mechanics with artificial intelligence, StreakForge transforms routine habit
                tracking into a deeply engaging, competitive, and adaptive experience that drives long-term discipline.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <GlowDivider />

      {/* ═══════════════════════════════════════════
          FEATURES GRID
          ═══════════════════════════════════════════ */}
      <section className="relative py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <SectionHeading
            badge="Capabilities"
            title="System Highlights"
            subtitle="Six pillars of intelligent habit engineering powering the StreakForge platform."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                variants={fadeUp}
                custom={i}
                whileHover={{ y: -6, transition: { duration: 0.25 } }}
                className={`group relative rounded-2xl p-6 border border-white/[0.06] hover:border-white/[0.12] transition-all duration-300 shadow-lg ${f.glow} hover:shadow-xl cursor-default`}
                style={{ background: "rgba(16, 25, 45, 0.5)", backdropFilter: "blur(8px)" }}
              >
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <div className={`size-12 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <span className="material-symbols-outlined text-white text-[22px]">{f.icon}</span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <GlowDivider />

      {/* ═══════════════════════════════════════════
          TECH STACK
          ═══════════════════════════════════════════ */}
      <section className="relative py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <SectionHeading
            badge="Stack"
            title="Technologies Used"
            subtitle="A modern, production-grade stack chosen for performance, scalability, and developer experience."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3"
          >
            {techStack.map((t, i) => (
              <motion.div
                key={t.name}
                variants={scaleIn}
                custom={i}
                whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-white/[0.06] hover:border-[#2dd4bf]/20 transition-all duration-300 cursor-default group"
                style={{ background: "rgba(16, 25, 45, 0.4)" }}
              >
                <div className="size-10 rounded-lg bg-[#2dd4bf]/10 flex items-center justify-center group-hover:bg-[#2dd4bf]/20 transition-colors">
                  <span className="material-symbols-outlined text-[#2dd4bf] text-[20px]">{t.icon}</span>
                </div>
                <span className="text-xs font-semibold text-white text-center">{t.name}</span>
                <span className="text-[10px] text-slate-500 text-center">{t.desc}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <GlowDivider />

      {/* ═══════════════════════════════════════════
          ARCHITECTURE OVERVIEW
          ═══════════════════════════════════════════ */}
      <section className="relative py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <SectionHeading
            badge="Architecture"
            title="System Design"
            subtitle="A layered, modular architecture ensuring scalability, maintainability, and fault tolerance."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={stagger}
            className="space-y-4"
          >
            {[
              { layer: "Frontend Layer", desc: "React 18 SPA with Vite, TypeScript, Tailwind CSS, and Framer Motion. Context API for global state, custom hooks for component logic.", icon: "web", color: "from-blue-500 to-cyan-500" },
              { layer: "Backend Layer", desc: "Express.js REST API handling business logic, XP/streak calculations, session management, and multi-provider AI orchestration.", icon: "dns", color: "from-emerald-500 to-teal-500" },
              { layer: "Database Layer", desc: "MongoDB Atlas with Mongoose ODM. Indexed collections for Users, Habits, Sessions, Logs, and AI Chat History.", icon: "storage", color: "from-purple-500 to-indigo-500" },
              { layer: "AI Layer", desc: "Dual-provider system: Google Gemini (primary) with OpenRouter cascade fallback. 3-layer resilience for Coach and Quiz engines.", icon: "smart_toy", color: "from-amber-500 to-orange-500" },
            ].map((l, i) => (
              <motion.div
                key={l.layer}
                variants={fadeUp}
                custom={i}
                className="flex items-start gap-5 p-5 rounded-xl border border-white/[0.06] hover:border-white/[0.1] transition-all duration-300"
                style={{ background: "rgba(16, 25, 45, 0.4)" }}
              >
                <div className={`size-12 rounded-xl bg-gradient-to-br ${l.color} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                  <span className="material-symbols-outlined text-white text-[22px]">{l.icon}</span>
                </div>
                <div>
                  <h4 className="text-base font-bold text-white mb-1">{l.layer}</h4>
                  <p className="text-sm text-slate-400 leading-relaxed">{l.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <GlowDivider />

      {/* ═══════════════════════════════════════════
          SECURITY
          ═══════════════════════════════════════════ */}
      <section className="relative py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <SectionHeading
            badge="Security"
            title="Defense in Depth"
            subtitle="Multi-layered security architecture protecting against common web attack vectors."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {securityLayers.map((s, i) => (
              <motion.div
                key={s.threat}
                variants={scaleIn}
                custom={i}
                className="p-5 rounded-xl border border-white/[0.06] hover:border-emerald-500/20 transition-all duration-300 group"
                style={{ background: "rgba(16, 25, 45, 0.4)" }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-9 rounded-lg bg-red-500/10 group-hover:bg-emerald-500/10 flex items-center justify-center transition-colors">
                    <span className="material-symbols-outlined text-red-400 group-hover:text-emerald-400 transition-colors text-[18px]">{s.icon}</span>
                  </div>
                  <span className="text-sm font-bold text-white">{s.threat}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{s.mitigation}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <GlowDivider />

      {/* ═══════════════════════════════════════════
          TEAM SECTION
          ═══════════════════════════════════════════ */}
      <section className="relative py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <SectionHeading
            badge="Team"
            title="Team & Contributions"
            subtitle="Developed through a structured division of responsibilities at Jaipur National University."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={stagger}
            className="grid md:grid-cols-3 gap-6"
          >
            {team.map((member, i) => (
              <motion.div
                key={member.id}
                variants={fadeUp}
                custom={i}
                whileHover={{ y: -4, transition: { duration: 0.25 } }}
                className="rounded-2xl p-6 border border-white/[0.06] hover:border-white/[0.12] transition-all duration-300 flex flex-col"
                style={{ background: "rgba(16, 25, 45, 0.5)", backdropFilter: "blur(8px)" }}
              >
                {/* Avatar + Info */}
                <div className="flex items-center gap-4 mb-5">
                  <div className={`size-14 rounded-full bg-gradient-to-br ${member.gradient} flex items-center justify-center text-xl font-bold text-white shadow-lg`}>
                    {member.avatar}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">{member.name}</h4>
                    <p className="text-[11px] text-slate-500 font-mono">{member.id}</p>
                    <p className="text-xs text-[#2dd4bf] font-medium mt-0.5">{member.role}</p>
                  </div>
                </div>

                {/* Contribution list */}
                <div className="space-y-2.5 flex-1">
                  {member.contributions.map((c) => (
                    <div key={c.label} className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-[#2dd4bf]/60 text-[16px] mt-0.5 flex-shrink-0">{c.icon}</span>
                      <span className="text-xs text-slate-400 leading-snug">{c.label}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <GlowDivider />

      {/* ═══════════════════════════════════════════
          VISION
          ═══════════════════════════════════════════ */}
      <section className="relative py-16 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <SectionHeading
            badge="Vision"
            title="Our Mission"
            subtitle="Redefining productivity tools through the convergence of habit science, gamification, and AI."
          />

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={fadeUp}
            custom={1}
            className="rounded-2xl p-8 md:p-10 border border-[#2dd4bf]/10"
            style={{ background: "linear-gradient(135deg, rgba(45,212,191,0.05) 0%, rgba(16,25,45,0.6) 100%)" }}
          >
            <div className="space-y-4 text-slate-300 text-[15px] leading-relaxed">
              <p>
                StreakForge aims to help users <span className="text-white font-semibold">build long-term discipline</span>,
                stay consistent with their goals, and improve productivity through intelligent, real-time feedback.
              </p>
              <p>
                By combining habit tracking, competitive gamification, and adaptive AI coaching into a single cohesive platform,
                we envision a tool that evolves with the user — making every streak a step towards personal mastery.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          FOOTER
          ═══════════════════════════════════════════ */}
      <footer className="relative py-12 px-6 border-t border-white/5">
        <div className="max-w-4xl mx-auto flex flex-col items-center gap-4 text-center">
          <img src="/jnu.png" alt="JNU" className="h-10 w-auto opacity-60" />
          <p className="text-xs text-slate-500 leading-relaxed max-w-md">
            Developed as an academic project at <span className="text-slate-400">Jaipur National University</span>,
            School of Computer & System Sciences.
          </p>
          <div className="flex items-center gap-2 text-slate-600 text-xs">
            <span className="material-symbols-outlined text-[14px]">copyright</span>
            <span>2026 StreakForge. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
