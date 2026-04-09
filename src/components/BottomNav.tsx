import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

const navItems = [
  { to: "/dashboard", icon: "dashboard", label: "Home" },
  { to: "/coach", icon: "smart_toy", label: "Coach" },
  { to: "/leaderboard", icon: "trophy", label: "Ranks" },
  { to: "/analytics", icon: "analytics", label: "Stats" },
  { to: "/profile", icon: "person", label: "Profile" },
];

export default function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0d1221]/95 backdrop-blur-xl border-t border-white/5 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="relative flex flex-col items-center justify-center w-16 h-full"
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-px left-3 right-3 h-0.5 rounded-full bg-[#2dd4bf]"
                  style={{ boxShadow: "0 0 8px rgba(45, 212, 191, 0.5)" }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span
                className={`material-symbols-outlined text-[22px] transition-colors ${isActive ? "text-[#2dd4bf]" : "text-slate-500"
                  }`}
                style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {item.icon}
              </span>
              <span
                className={`text-[10px] mt-1 font-medium transition-colors ${isActive ? "text-[#2dd4bf]" : "text-slate-500"
                  }`}
              >
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
