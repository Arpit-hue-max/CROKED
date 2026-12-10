import Dashboard from "@/components/Dashboard";
import Link from "next/link";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#09090b] text-zinc-100">
      {/* Luxury Obsidian & Gold ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #f59e0b 1px, transparent 1px), linear-gradient(to bottom, #f59e0b 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        <div className="absolute top-[-14%] left-[-8%] h-[520px] w-[520px] rounded-full bg-amber-500/12 blur-[140px] animate-pulse" style={{ animationDuration: "8s" }} />
        <div className="absolute top-[35%] right-[-10%] h-[580px] w-[580px] rounded-full bg-yellow-500/8 blur-[150px] animate-pulse" style={{ animationDuration: "12s" }} />
        <div className="absolute bottom-[-8%] left-[12%] h-[420px] w-[420px] rounded-full bg-amber-700/10 blur-[120px] animate-pulse" style={{ animationDuration: "10s" }} />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Dashboard />
        <footer className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 mt-12 border-t border-zinc-800/80 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-amber-400 tracking-wider">CROOKED</span>
              <span>·</span>
              <span>Indian Stock Market ML Analytics Platform</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
              <span>© 2025 CROOKED</span>
              <span>·</span>
              <Link href="/about" className="text-zinc-400 hover:text-amber-300 transition underline underline-offset-2">Methodology &amp; Disclaimer</Link>
              <span>·</span>
              <span className="text-amber-400 font-semibold">For educational purposes only</span>
              <span>·</span>
              <span>Not SEBI-registered investment advice</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
