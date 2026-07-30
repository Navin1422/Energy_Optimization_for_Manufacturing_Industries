import { useState, useRef, useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Zap, Sun, Moon, Bell, ShieldCheck, AlertTriangle, Trash2, Shield } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useApp } from "../context/AppContext";
import { HITLApprovalPopup } from "./safety/HITLApprovalPopup";
import { VoiceWidget } from "./voice/VoiceWidget";


const navLinks = [
  { to: "/", label: "Overview" },
  { to: "/energy", label: "Energy & Battery" },
  { to: "/machines", label: "Machine Health" },
  { to: "/ai-swarm", label: "AI Swarm" },
  { to: "/safety", label: "Safety Guard", highlight: true },
  { to: "/analytics", label: "Analytics & Settings" },
];

export default function Layout() {
  const { isDark, toggleTheme } = useTheme();
  const {
    notifications,
    dismissNotification,
    clearAllNotifications,
    markAllNotificationsRead,
    currentLoad,
    maxLoad,
    machines,
    hitlRequests,
    handleHitlApprove,
    handleHitlReject,
    triggerBackendPipeline,
    isPipelineRunning,
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasWarningMachines = machines.some((m) => m.statusVariant === "warning");
  const isHighLoad = currentLoad > maxLoad * 0.85;

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand */}
            <div className="flex items-center gap-4">
              <NavLink to="/" className="flex items-center gap-2.5 group">
                <div className="p-2 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-400 group-hover:bg-brand-500/25 transition-all shadow-sm border border-brand-500/30">
                  <Zap className="w-5 h-5 animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    VOLTGUARD <span className="text-brand-500 font-extrabold">AI</span>
                  </span>
                  <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 -mt-1">
                    Industrial Swarm Grid
                  </span>
                </div>
              </NavLink>

              {/* Status Badge */}
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>
                  {hasWarningMachines
                    ? "SWARM ALERT - ATTENTION"
                    : isHighLoad
                    ? "PEAK SHAVING ACTIVE"
                    : "SWARM ACTIVE - OPTIMAL"}
                </span>
              </div>
            </div>

            {/* Nav Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === "/"}
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 font-semibold shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              {/* Notification Menu */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setShowNotifications(!showNotifications);
                    if (!showNotifications && unreadCount > 0) {
                      markAllNotificationsRead();
                    }
                  }}
                  className="relative p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-bounce">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Dropdown panel */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden animate-fade-in-up">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-brand-500" />
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                          System Alerts
                        </h3>
                      </div>
                      {notifications.length > 0 && (
                        <button
                          onClick={clearAllNotifications}
                          className="text-xs text-slate-400 hover:text-rose-500 transition-colors flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Clear
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          No active notifications. All systems operating smoothly.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-start justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`p-1.5 rounded-md mt-0.5 ${
                                  n.type === "warning"
                                    ? "bg-amber-500/10 text-amber-500"
                                    : n.type === "success"
                                    ? "bg-emerald-500/10 text-emerald-500"
                                    : "bg-brand-500/10 text-brand-500"
                                }`}
                              >
                                {n.type === "warning" ? (
                                  <AlertTriangle className="w-4 h-4" />
                                ) : (
                                  <ShieldCheck className="w-4 h-4" />
                                )}
                              </div>
                              <div>
                                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                  {n.title}
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {n.desc}
                                </p>
                                <span className="text-[10px] text-slate-400 font-mono mt-1 inline-block">
                                  {n.time}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => dismissNotification(n.id)}
                              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
                            >
                              ✕
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Run AI Swarm Pipeline Button */}
              <button
                onClick={() => triggerBackendPipeline()}
                disabled={isPipelineRunning}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-brand-500 via-brand-600 to-indigo-600 hover:from-brand-600 hover:to-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-50 border border-brand-400/30"
                title="Execute 7-Agent LangGraph Swarm Pipeline"
              >
                <Zap className={`w-3.5 h-3.5 ${isPipelineRunning ? "animate-spin text-amber-300" : "animate-pulse text-amber-300"}`} />
                <span>{isPipelineRunning ? "Running Swarm..." : "Run AI Pipeline"}</span>
              </button>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

            </div>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex gap-1 overflow-x-auto">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </header>

      {/* Page Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Real-time Safety Guard HITL Approval Popup */}
      <HITLApprovalPopup
        onApprove={handleHitlApprove}
        onReject={handleHitlReject}
        hitlRequests={hitlRequests}
      />

      {/* Global Interactive AI Voice Agent Widget */}
      <VoiceWidget />
    </div>
  );
}


