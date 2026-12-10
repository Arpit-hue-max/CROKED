"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import BrandLogo from "./BrandLogo";
import {
  Bell,
  Settings,
  BookOpen,
  HelpCircle,
  LayoutDashboard,
  Gauge,
  Palette,
  Check,
  X,
  Sparkles,
  ArrowRight,
  LogIn,
  LogOut,
  User as UserIcon,
} from "lucide-react";

export interface HeaderProps {
  currentTab: "dashboard" | "drift";
  setCurrentTab: (tab: "dashboard" | "drift") => void;
  marketOpen: boolean;
  istTime: string;
  setIsMapOpen: (open: boolean) => void;
  onSelectSymbol: (symbol: string) => void;
  accentColor: "cyan" | "emerald" | "indigo" | "violet";
  setAccentColor: (color: "cyan" | "emerald" | "indigo" | "violet") => void;
  marketType: "stocks" | "fno" | "commodity";
  setMarketType: (type: "stocks" | "fno" | "commodity") => void;
  user: { id: number; email: string } | null;
  onLogout: () => void;
  indexPrices: {
    nifty: { val: number; change: number; pct: number };
    sensex: { val: number; change: number; pct: number };
    banknifty: { val: number; change: number; pct: number };
  };
}

export const ACCENTS = {
  cyan: {
    primary: "bg-amber-600",
    hoverBg: "hover:bg-amber-500",
    hoverBgLight: "hover:bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    borderFocus: "focus-within:border-amber-500/70 focus-within:ring-amber-500/20",
    gradient: "from-amber-500 via-yellow-500 to-amber-600",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    lightBg: "bg-amber-500/10",
    ring: "focus:ring-amber-500",
    shadow: "shadow-amber-500/20",
    glow: "shadow-amber-500/10",
  },
  emerald: {
    primary: "bg-emerald-600",
    hoverBg: "hover:bg-emerald-500",
    hoverBgLight: "hover:bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    borderFocus: "focus-within:border-emerald-500/70 focus-within:ring-emerald-500/20",
    gradient: "from-emerald-500 to-emerald-600",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    lightBg: "bg-emerald-500/10",
    ring: "focus:ring-emerald-500",
    shadow: "shadow-emerald-500/20",
    glow: "shadow-emerald-500/10",
  },
  indigo: {
    primary: "bg-orange-600",
    hoverBg: "hover:bg-orange-500",
    hoverBgLight: "hover:bg-orange-500/10",
    text: "text-orange-400",
    border: "border-orange-500/30",
    borderFocus: "focus-within:border-orange-500/70 focus-within:ring-orange-500/20",
    gradient: "from-orange-500 to-amber-600",
    badge: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    lightBg: "bg-orange-500/10",
    ring: "focus:ring-orange-500",
    shadow: "shadow-orange-500/20",
    glow: "shadow-orange-500/10",
  },
  violet: {
    primary: "bg-rose-600",
    hoverBg: "hover:bg-rose-500",
    hoverBgLight: "hover:bg-rose-500/10",
    text: "text-rose-400",
    border: "border-rose-500/30",
    borderFocus: "focus-within:border-rose-500/70 focus-within:ring-rose-500/20",
    gradient: "from-rose-500 to-rose-600",
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    lightBg: "bg-rose-500/10",
    ring: "focus:ring-rose-500",
    shadow: "shadow-rose-500/20",
    glow: "shadow-rose-500/10",
  },
};

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  type: "signal" | "macro" | "volatility" | "info";
  read: boolean;
}

export default function Header({
  currentTab,
  setCurrentTab,
  marketOpen,
  istTime,
  setIsMapOpen,
  onSelectSymbol,
  accentColor,
  setAccentColor,
  marketType,
  setMarketType,
  user,
  onLogout,
  indexPrices,
}: HeaderProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "nt-1",
      title: "⚡ ML Ensemble Consensus Buy Signal",
      description: "Ensemble predictor estimates 84% bullish direction confidence for Nifty 50 over the next 5 days.",
      time: "Just now",
      type: "signal",
      read: false,
    },
    {
      id: "nt-2",
      title: "🏦 RBI Monetary Policy Updates",
      description: "RBI retains repo rate at 6.50% stating target inflation controls. Positive impact on financial equities.",
      time: "2 hours ago",
      type: "macro",
      read: false,
    },
    {
      id: "nt-3",
      title: "⚠️ High Watchlist Volatility",
      description: "ETERNAL.NS (Zomato) ticking rate spiked +22%. Volume breakout indicator triggered.",
      time: "4 hours ago",
      type: "volatility",
      read: false,
    },
    {
      id: "nt-4",
      title: "💡 Multi-Layer Verification complete",
      description: "Sentiment index registers positive shift (+0.12) as FII net flows turn positive (₹1,420 Cr buy value).",
      time: "Yesterday",
      type: "info",
      read: true,
    },
  ]);

  const activeTheme = ACCENTS[accentColor];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const handleReadNotification = (id: string) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const settingsRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) setIsSettingsOpen(false);
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) setIsAlertsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const TOUR_STEPS = [
    { title: "Welcome to CROOKED Analytics 🚀", desc: "CROOKED is a premium ML forecasting dashboard for Indian equities, commodity futures, and F&O. Let's take a quick tour!" },
    { title: "Real-time NSE/BSE Search 🔍", desc: "Search any SEBI-registered stock, ETF, index or newly listed IPO. It dynamically maps legacy symbols (e.g. Zomato → ETERNAL.NS)." },
    { title: "3D Forecast Direction Gauge 🎯", desc: "Our speedometer gauge shows aggregate forecasting signals and model confidence (strong bullish to strong bearish) in 3D space." },
    { title: "Technical Consensus Scorecard 📊", desc: "Scores EMA crossovers, RSI bounds, MACD signals, and Google News sentiment to flag unified Buy/Sell consensus levels." },
    { title: "Multi-Layer Intelligence 💡", desc: "View Google News sentiment, daily FII/DII institutional flows (Cr INR), macro factors (inflation, USDINR, crude oil), and delivery stats." },
  ];

  const INDEX_CHIPS = [
    { label: "Nifty 50",   symbol: "^NSEI",    val: indexPrices.nifty.val,     pct: indexPrices.nifty.pct,     change: indexPrices.nifty.change },
    { label: "Sensex",     symbol: "^BSESN",   val: indexPrices.sensex.val,    pct: indexPrices.sensex.pct,    change: indexPrices.sensex.change },
    { label: "Nifty Bank", symbol: "^NSEBANK",  val: indexPrices.banknifty.val, pct: indexPrices.banknifty.pct, change: indexPrices.banknifty.change },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-zinc-950/85 backdrop-blur-xl border-b border-zinc-800/80 transition-colors duration-300">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">

          {/* ── ROW 1: Logo  ·  Action controls ── */}
          <div className="flex items-center justify-between min-h-14 py-1.5 gap-2">

            {/* Logo */}
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setCurrentTab("dashboard")}
              className="group cursor-pointer shrink-0 min-w-0"
            >
              <div className="sm:hidden">
                <BrandLogo size="sm" showSubtitle={false} />
              </div>
              <div className="hidden sm:block">
                <BrandLogo size="md" />
              </div>
            </motion.div>

            {/* Right-side controls */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">

              {/* Live indicator badge */}
              <div className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl ${activeTheme.primary} text-white text-[9px] sm:text-[10px] font-black shadow-sm`}>
                <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2 bg-white" />
                </span>
                <span className="hidden sm:inline">LIVE</span>
              </div>

              {/* IST clock */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] font-bold text-zinc-400 shadow-xs whitespace-nowrap">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${marketOpen ? "bg-emerald-400" : "bg-amber-400"}`} />
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${marketOpen ? "bg-emerald-500" : "bg-amber-500"}`} />
                </span>
                <span className="hidden lg:inline">NSE {marketOpen ? "OPEN" : "CLOSED"} |</span>
                <span className="font-mono text-zinc-200">{istTime || "12:00:00 PM"} IST</span>
              </div>

              {/* Icon: Rebranding map */}
              <button
                onClick={() => setIsMapOpen(true)}
                className="p-1.5 sm:p-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 rounded-xl hover:text-amber-300 transition shadow-sm"
                title="Equities Rebranding Map"
              >
                <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              {/* Icon: Help tour */}
              <button
                onClick={() => { setTourStep(0); setIsTourOpen(true); }}
                className="p-1.5 sm:p-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 rounded-xl hover:text-amber-300 transition shadow-sm"
                title="Feature Walkthrough"
              >
                <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              {/* Notification bell */}
              <div className="relative" ref={alertsRef}>
                <button
                  onClick={() => setIsAlertsOpen(!isAlertsOpen)}
                  className="p-1.5 sm:p-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 rounded-xl hover:text-amber-300 transition shadow-sm relative"
                  title="Trading Alerts"
                >
                  <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {unreadCount > 0 && (
                    <span className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full ${activeTheme.primary} px-1 text-[8px] font-black text-white ring-2 ring-zinc-950`}>
                      {unreadCount}
                    </span>
                  )}
                </button>
                <AnimatePresence>
                  {isAlertsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-4 z-50 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                        <div className="flex items-center gap-1.5">
                          <Bell className={`h-4 w-4 ${activeTheme.text}`} />
                          <h4 className="text-[10px] font-black uppercase text-zinc-200 tracking-wider">Trading & Market Alerts</h4>
                        </div>
                        {unreadCount > 0 && (
                          <button onClick={handleMarkAllRead} className={`text-[9px] font-black uppercase ${activeTheme.text} hover:underline`}>
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => handleReadNotification(notif.id)}
                            className={`p-2.5 rounded-xl border transition text-left cursor-pointer ${notif.read ? "bg-zinc-950/50 border-zinc-800/60 opacity-60 hover:opacity-100" : "bg-zinc-950 border-zinc-800 hover:border-amber-500/30"}`}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-[10px] font-bold text-zinc-100 leading-tight">{notif.title}</span>
                              {!notif.read && <span className={`h-1.5 w-1.5 rounded-full ${activeTheme.primary} shrink-0 mt-1`} />}
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-1 leading-normal">{notif.description}</p>
                            <span className="text-[8px] font-bold text-zinc-500 uppercase mt-1.5 block">{notif.time}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Settings */}
              <div className="relative" ref={settingsRef}>
                <button
                  onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                  className="p-1.5 sm:p-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 rounded-xl hover:text-amber-300 transition shadow-sm"
                  title="Dashboard Settings"
                >
                  <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
                <AnimatePresence>
                  {isSettingsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-64 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-4 z-50 space-y-4"
                    >
                      <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2">
                        <Settings className={`h-4 w-4 ${activeTheme.text}`} />
                        <h4 className="text-[10px] font-black uppercase text-zinc-200 tracking-wider">Dashboard Settings</h4>
                      </div>
                      <div className="space-y-2">
                        <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                          <Palette className="h-3.5 w-3.5" /> Accent Color
                        </span>
                        <div className="grid grid-cols-4 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                          {(Object.keys(ACCENTS) as Array<keyof typeof ACCENTS>).map((colorKey) => {
                            const kt = ACCENTS[colorKey];
                            const sel = accentColor === colorKey;
                            return (
                              <button
                                key={colorKey}
                                onClick={() => setAccentColor(colorKey)}
                                className={`h-7 rounded-lg flex items-center justify-center border transition-all ${sel ? `bg-zinc-900 ${kt.border} ${kt.text} shadow-xs` : "border-transparent text-zinc-500 hover:text-zinc-200"}`}
                                title={colorKey === "cyan" ? "Gold/Amber" : colorKey === "indigo" ? "Sunset Orange" : colorKey === "violet" ? "Crimson Rose" : "Vibrant Green"}
                              >
                                <span className={`h-3 w-3 rounded-full ${kt.primary} flex items-center justify-center`}>
                                  {sel && <Check className="h-2 w-2 text-white" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Login / User profile */}
              {user ? (
                <div
                  className="flex items-center gap-1.5 sm:gap-2 bg-zinc-900 border border-amber-500/30 pl-2 sm:pl-3 pr-1.5 sm:pr-2 py-1 sm:py-1.5 rounded-xl text-xs font-semibold text-zinc-200 shadow-sm"
                  title={`Signed in as ${user.email}`}
                >
                  <UserIcon className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span className="hidden md:inline text-zinc-200 truncate max-w-[150px]">{user.email}</span>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="text-rose-400 hover:text-rose-300 transition flex items-center gap-1 border-l border-zinc-800 pl-1.5 sm:pl-2 sm:ml-1 text-[11px] cursor-pointer"
                    title="Sign out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className={`flex items-center gap-1.5 rounded-xl ${activeTheme.primary} ${activeTheme.hoverBg} text-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold transition shadow-md ${activeTheme.shadow}`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </Link>
              )}

            </div>
          </div>

          {/* ── ROW 2: Nav tabs  ·  Index price chips ── */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pb-2.5 border-t border-zinc-800/70">

            {/* Left: page tabs + market type switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 w-full md:w-auto">
              <div className="grid grid-cols-2 sm:flex items-center gap-0.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 w-full sm:w-auto">
                <button
                  onClick={() => setCurrentTab("dashboard")}
                  className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${currentTab === "dashboard" ? `bg-zinc-800 ${activeTheme.text} shadow-sm` : "text-zinc-400 hover:text-zinc-100"}`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
                  <span>Dashboard</span>
                </button>
                <button
                  onClick={() => setCurrentTab("drift")}
                  className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${currentTab === "drift" ? `bg-zinc-800 ${activeTheme.text} shadow-sm` : "text-zinc-400 hover:text-zinc-100"}`}
                >
                  <Gauge className="h-3.5 w-3.5 shrink-0" />
                  <span>Drift Monitor</span>
                </button>
              </div>

              {currentTab === "dashboard" && (
                <div className="grid grid-cols-3 sm:flex items-center gap-0.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 w-full sm:w-auto">
                  {[
                    { value: "stocks", label: "Stocks" },
                    { value: "fno", label: "F&O" },
                    { value: "commodity", label: "Commodities" },
                  ].map((m) => (
                    <button
                      key={m.value}
                      onClick={() => setMarketType(m.value as "stocks" | "fno" | "commodity")}
                      className={`px-2 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition text-center whitespace-nowrap ${marketType === m.value ? `bg-zinc-800 ${activeTheme.text} shadow-sm` : "text-zinc-400 hover:text-zinc-100"}`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: live index price chips */}
            <div className="hidden md:flex items-center gap-1.5 pt-2">
              {INDEX_CHIPS.map(({ label, symbol, val, pct, change }) => (
                <div
                  key={symbol}
                  onClick={() => onSelectSymbol(symbol)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 rounded-xl cursor-pointer shadow-xs hover:bg-zinc-800/80 transition"
                  title={`Click to load ${label}`}
                >
                  <span className="text-[9px] font-black text-zinc-400 uppercase">{label}</span>
                  <span className="text-[10px] font-mono font-bold text-zinc-100">₹{val.toLocaleString("en-IN")}</span>
                  <span className={`text-[9px] font-mono font-black ${change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {change >= 0 ? "+" : ""}{pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </header>

      {/* ── Guided Feature Tour Overlay ── */}
      <AnimatePresence>
        {isTourOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl space-y-4 text-zinc-200"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className={`h-5 w-5 ${activeTheme.text}`} />
                  <span className="text-xs font-black uppercase text-zinc-400 tracking-wider">
                    Walkthrough · Step {tourStep + 1} of {TOUR_STEPS.length}
                  </span>
                </div>
                <button onClick={() => setIsTourOpen(false)} className="text-zinc-500 hover:text-zinc-200 p-1 rounded-full hover:bg-zinc-800 transition">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 py-2">
                <h3 className="text-lg font-black text-zinc-50">{TOUR_STEPS[tourStep].title}</h3>
                <p className="text-xs font-medium text-zinc-400 leading-relaxed">{TOUR_STEPS[tourStep].desc}</p>
              </div>
              <div className="flex items-center justify-between border-t border-zinc-800 pt-4">
                <div className="flex gap-1.5">
                  {TOUR_STEPS.map((_, idx) => (
                    <span key={idx} className={`h-1.5 rounded-full transition-all duration-300 ${idx === tourStep ? `w-4 ${activeTheme.primary}` : "w-1.5 bg-zinc-700"}`} />
                  ))}
                </div>
                <div className="flex gap-2">
                  {tourStep > 0 && (
                    <button onClick={() => setTourStep((p) => p - 1)} className="px-3.5 py-1.5 text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl transition border border-zinc-700">
                      Back
                    </button>
                  )}
                  {tourStep < TOUR_STEPS.length - 1 ? (
                    <button onClick={() => setTourStep((p) => p + 1)} className={`px-4 py-1.5 text-xs font-bold text-white ${activeTheme.primary} ${activeTheme.hoverBg} rounded-xl transition flex items-center gap-1 shadow-sm`}>
                      Next <ArrowRight className="h-3 w-3" />
                    </button>
                  ) : (
                    <button onClick={() => setIsTourOpen(false)} className={`px-4 py-1.5 text-xs font-bold text-white ${activeTheme.primary} ${activeTheme.hoverBg} rounded-xl transition shadow-sm`}>
                      Finish Tour
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
