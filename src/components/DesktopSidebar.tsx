import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";

const navItems = [
  { to: "/dashboard", icon: "dashboard", label: "Dashboard" },
  { to: "/analytics", icon: "analytics", label: "Analytics" },
  { to: "/coach", icon: "smart_toy", label: "AI Coach" },
  { to: "/leaderboard", icon: "trophy", label: "Leaderboard" },
  { to: "/profile", icon: "person", label: "Profile" },
];

export default function DesktopSidebar() {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <aside className="hidden lg:flex flex-col w-20 xl:w-64 h-screen fixed left-0 top-0 bg-[#0d1221] border-r border-white/5 z-40 transition-all duration-300">
      <div className="flex flex-col gap-6 p-4">
        {/* Logo */}
        <div className="flex items-center gap-3 px-2">
          <div className="size-10 rounded-xl bg-gradient-to-br from-[#2dd4bf] to-emerald-600 flex items-center justify-center shadow-[0_0_15px_rgba(45,212,191,0.3)] flex-shrink-0 overflow-hidden">
            <img src="/logo.png" alt="StreakForge" className="size-8 object-contain" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white hidden xl:block">StreakForge</h1>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-2 mt-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative flex items-center gap-4 px-3 py-3 rounded-lg transition-all group ${isActive
                  ? "bg-[#2dd4bf]/10 text-[#2dd4bf] active-nav-glow"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#2dd4bf] rounded-r-full"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span
                  className={`material-symbols-outlined text-[20px] ${!isActive ? "group-hover:scale-110 transition-transform" : ""
                    }`}
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  {item.icon}
                </span>
                <span className="font-medium hidden xl:block">{item.label}</span>
              </NavLink>
            );
          })}

          {user?.role === "ADMIN" && (
            <NavLink
              to="/admin"
              className={`relative flex items-center gap-4 px-3 py-3 rounded-lg transition-all group ${location.pathname === "/admin"
                ? "bg-[#2dd4bf]/10 text-[#2dd4bf] active-nav-glow"
                : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
            >
              <span className="material-symbols-outlined text-[20px]">shield</span>
              <span className="font-medium hidden xl:block">Admin</span>
            </NavLink>
          )}

          {/* About Link */}
          <NavLink
            to="/about-page"
            className={`relative flex items-center gap-4 px-3 py-3 rounded-lg transition-all group ${location.pathname === "/about-page"
              ? "bg-[#2dd4bf]/10 text-[#2dd4bf] active-nav-glow"
              : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
          >
            <span className="material-symbols-outlined text-[20px]">info</span>
            <span className="font-medium hidden xl:block">About</span>
          </NavLink>
        </nav>
      </div>

      {/* User Mini Profile — Stitch bottom section */}
      {user && (
        <div className="mt-auto p-4 border-t border-white/5">
          <NavLink to="/profile" className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
            <div className="relative">
              <div className="size-10 rounded-full border-2 border-[#2dd4bf]/30 overflow-hidden flex items-center justify-center bg-[#2dd4bf]/10">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-[#2dd4bf]">{user.name?.charAt(0)}</span>
                )}
              </div>
              <div className="absolute bottom-0 right-0 size-3 bg-green-500 border-2 border-[#0d1221] rounded-full" />
            </div>
            <div className="flex-col hidden xl:flex">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-[#2dd4bf]">Pro Member</p>
            </div>
            <span className="material-symbols-outlined text-slate-500 ml-auto hidden xl:block text-lg">more_vert</span>
          </NavLink>
        </div>
      )}
    </aside>
  );
}
