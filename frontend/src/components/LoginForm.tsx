"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import Loading3DScene from "./Loading3DScene";
import {
  ApiError,
  clearStoredToken,
  forgotPassword,
  getMe,
  getStoredToken,
  getTokenEmailHint,
  loginUser,
  registerUser,
  resetPassword,
  setStoredToken,
} from "@/lib/api";

type AuthMode = "login" | "register" | "forgot" | "reset";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeUserEmail, setActiveUserEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function verifyExistingSession() {
      const token = getStoredToken();
      if (!token) {
        if (mounted) setCheckingSession(false);
        return;
      }
      try {
        const user = await getMe();
        if (mounted) {
          setActiveUserEmail(user.email);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearStoredToken();
        } else if (mounted) {
          const hint = getTokenEmailHint();
          if (hint) setActiveUserEmail(hint);
        }
      } finally {
        if (mounted) setCheckingSession(false);
      }
    }
    verifyExistingSession();
    return () => {
      mounted = false;
    };
  }, []);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccessMsg(null);
    setPassword("");
    setConfirmPassword("");
    if (nextMode !== "reset") {
      setResetCode("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (mode === "login") {
      if (!password) {
        setError("Please enter your password.");
        return;
      }
      setLoading(true);
      try {
        const tokenRes = await loginUser(trimmedEmail, password);
        setStoredToken(tokenRes.access_token);
        router.replace(nextPath);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to sign in.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "register") {
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setLoading(true);
      try {
        await registerUser(trimmedEmail, password);
        const tokenRes = await loginUser(trimmedEmail, password);
        setStoredToken(tokenRes.access_token);
        router.replace(nextPath);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Registration failed.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "forgot") {
      setLoading(true);
      try {
        const res = await forgotPassword(trimmedEmail);
        setSuccessMsg(res.message);
        setMode("reset");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send reset code.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "reset") {
      if (!resetCode.trim()) {
        setError("Please enter the 6-digit verification code.");
        return;
      }
      if (password.length < 8) {
        setError("New password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setLoading(true);
      try {
        const res = await resetPassword(trimmedEmail, resetCode.trim(), password);
        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setResetCode("");
        setSuccessMsg(res.message || "Password updated. You can now sign in.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Password reset failed.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSignOutExisting = () => {
    clearStoredToken();
    setActiveUserEmail(null);
    setSuccessMsg("Signed out. Sign in with another account below.");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#09090b] text-zinc-100 flex flex-col justify-between">
      {/* Animated Obsidian & Gold Fintech Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(245,158,11,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse at center, black 35%, transparent 80%)",
          }}
        />
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.16, 0.28, 0.16] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-15%] left-[15%] h-[480px] w-[480px] rounded-full bg-amber-500/20 blur-[140px]"
        />
        <motion.div
          animate={{ scale: [1.1, 0.95, 1.1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-15%] right-[12%] h-[520px] w-[520px] rounded-full bg-yellow-600/15 blur-[150px]"
        />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-4 sm:pt-6 flex items-center justify-between gap-2">
        <Link href={activeUserEmail ? "/" : "/login"} className="group">
          <BrandLogo size="md" />
        </Link>

        {activeUserEmail ? (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900/80 border border-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:text-amber-300 hover:border-amber-500/40 backdrop-blur-md transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        ) : (
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900/80 border border-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-400 hover:text-amber-300 hover:border-amber-500/40 backdrop-blur-md transition"
          >
            Methodology
          </Link>
        )}
      </header>

      {/* Centered Minimalist Glass Card */}
      <main className="relative z-10 mx-auto w-full max-w-md px-4 py-6 sm:py-10 my-auto">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="relative"
        >
          {/* Subtle gold edge aura */}
          <div className="pointer-events-none absolute -inset-0.5 rounded-[26px] bg-gradient-to-b from-amber-500/30 via-amber-500/5 to-zinc-800/40 blur-[1px]" />

          <div className="relative rounded-3xl border border-zinc-800/90 bg-zinc-950/80 backdrop-blur-2xl p-5 sm:p-8 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] space-y-5 sm:space-y-6">
            {/* Emblem badge */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
                <Sparkles className="h-3 w-3 text-amber-400" />
                Private Terminal
              </span>
              <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider">
                NSE · BSE · F&amp;O
              </span>
            </div>

            {checkingSession ? (
              <Loading3DScene
                variant="panel"
                title="Verifying Session"
                subtitle="Authenticating stored token…"
              />
            ) : activeUserEmail ? (
              <div className="space-y-5 py-2 text-center">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h1 className="text-xl font-black text-zinc-100">Session Active</h1>
                  <p className="text-xs text-zinc-400">
                    Signed in as <span className="font-bold text-amber-300">{activeUserEmail}</span>
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 pt-2">
                  <Link
                    href={nextPath}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:brightness-110 text-zinc-950 py-3 text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 transition"
                  >
                    Enter Terminal
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOutExisting}
                    className="w-full rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 py-2.5 text-xs font-bold transition cursor-pointer"
                  >
                    Sign out &amp; switch account
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Mode Switcher Tabs */}
                {(mode === "login" || mode === "register") && (
                  <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-900/90 p-1 border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className={`rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                        mode === "login"
                          ? "bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 border border-amber-500/30 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-200 border border-transparent"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className={`rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                        mode === "register"
                          ? "bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 border border-amber-500/30 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-200 border border-transparent"
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                )}

                {/* Heading */}
                <div className="space-y-1">
                  <h1 className="text-2xl font-black tracking-tight text-zinc-50">
                    {mode === "login" && "Welcome back"}
                    {mode === "register" && "Open your workspace"}
                    {mode === "forgot" && "Recover access"}
                    {mode === "reset" && "Verify & reset"}
                  </h1>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {mode === "login" && "Sign in to sync your personal watchlist and ML market presets."}
                    {mode === "register" && "Create an account to save tickers across NSE, BSE, F&O & commodities."}
                    {mode === "forgot" && "We will send a 6-digit verification code to your email."}
                    {mode === "reset" && "Enter the 6-digit code and set a new password."}
                  </p>
                </div>

                {/* Feedback Banners */}
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      key="auth-error"
                      role="alert"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs font-semibold text-rose-300"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                      <span>{error}</span>
                    </motion.div>
                  )}

                  {successMsg && (
                    <motion.div
                      key="auth-success"
                      role="status"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-xs font-semibold text-emerald-300"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
                      <span>{successMsg}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="auth-email" className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Email Address
                    </label>
                    <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/75 px-3.5 py-2.5 focus-within:border-amber-500/70 focus-within:ring-2 focus-within:ring-amber-500/15 transition">
                      <Mail className="h-4 w-4 text-zinc-500 shrink-0" />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-transparent text-sm font-medium text-zinc-100 placeholder:text-zinc-600 outline-none"
                      />
                    </div>
                  </div>

                  {mode === "reset" && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-code" className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                        6-Digit Verification Code
                      </label>
                      <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/75 px-3.5 py-2.5 focus-within:border-amber-500/70 focus-within:ring-2 focus-within:ring-amber-500/15 transition">
                        <KeyRound className="h-4 w-4 text-zinc-500 shrink-0" />
                        <input
                          id="auth-code"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="123456"
                          className="w-full bg-transparent text-sm font-mono font-bold tracking-[0.25em] text-amber-300 placeholder:text-zinc-600 outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {mode !== "forgot" && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="auth-password" className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                          {mode === "reset" ? "New Password" : "Password"}
                        </label>
                        {mode === "login" && (
                          <button
                            type="button"
                            onClick={() => switchMode("forgot")}
                            className="text-[11px] font-bold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/75 px-3.5 py-2.5 focus-within:border-amber-500/70 focus-within:ring-2 focus-within:ring-amber-500/15 transition">
                        <Lock className="h-4 w-4 text-zinc-500 shrink-0" />
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          required
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === "login" ? "Enter your password" : "Minimum 8 characters"}
                          className="w-full bg-transparent text-sm font-medium text-zinc-100 placeholder:text-zinc-600 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="text-zinc-500 hover:text-zinc-300 transition shrink-0 cursor-pointer"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {(mode === "register" || mode === "reset") && (
                    <div className="space-y-1.5">
                      <label htmlFor="auth-confirm-password" className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                        Confirm Password
                      </label>
                      <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/75 px-3.5 py-2.5 focus-within:border-amber-500/70 focus-within:ring-2 focus-within:ring-amber-500/15 transition">
                        <Lock className="h-4 w-4 text-zinc-500 shrink-0" />
                        <input
                          id="auth-confirm-password"
                          type={showPassword ? "text" : "password"}
                          required
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter your password"
                          className="w-full bg-transparent text-sm font-medium text-zinc-100 placeholder:text-zinc-600 outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:brightness-110 disabled:opacity-60 text-zinc-950 py-3 text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 transition cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {mode === "login" && "Sign In"}
                          {mode === "register" && "Create Account"}
                          {mode === "forgot" && "Send Reset Code"}
                          {mode === "reset" && "Update Password"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Footer links */}
                <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                  {mode === "forgot" || mode === "reset" ? (
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="inline-flex items-center gap-1 font-bold text-zinc-300 hover:text-amber-300 transition cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Sign In
                    </button>
                  ) : (
                    <span className="text-zinc-500">
                      {mode === "login" ? "New to CROOKED?" : "Already registered?"}{" "}
                      <button
                        type="button"
                        onClick={() => switchMode(mode === "login" ? "register" : "login")}
                        className="font-bold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                      >
                        {mode === "login" ? "Create account" : "Sign in"}
                      </button>
                    </span>
                  )}

                  <Link href="/about" className="font-semibold text-zinc-500 hover:text-zinc-200 transition">
                    Methodology
                  </Link>
                </div>
              </>
            )}
          </div>
        </motion.div>

        <p className="mt-5 text-center text-[11px] text-zinc-500">
          Educational Indian stock analytics · Not SEBI-registered advice
        </p>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-6 py-5 border-t border-zinc-800/60">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>© 2025 CROOKED · Luxury Fintech ML Workspace</span>
          <Link href="/about" className="text-zinc-400 hover:text-amber-300 underline underline-offset-2 transition">
            Methodology &amp; Disclaimer
          </Link>
        </div>
      </footer>
    </div>
  );
}
