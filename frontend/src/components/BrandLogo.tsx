import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  subtitle?: string;
  className?: string;
}

export default function BrandLogo({
  size = "md",
  showSubtitle = true,
  subtitle = "ML Analytics",
  className = "",
}: BrandLogoProps) {
  const iconBoxSize =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const titleSize =
    size === "lg" ? "text-xl" : size === "sm" ? "text-sm" : "text-base";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Faceted Obsidian & Gold Emblem */}
      <div
        className={`relative ${iconBoxSize} rounded-xl bg-gradient-to-br from-zinc-900 via-[#121216] to-zinc-950 border border-amber-500/40 flex items-center justify-center shadow-[0_0_24px_-6px_rgba(245,158,11,0.45)] overflow-hidden group-hover:border-amber-400/70 transition-all duration-300`}
      >
        {/* Subtle diagonal metallic gold sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-amber-500/10 via-transparent to-yellow-300/15" />

        <svg
          viewBox="0 0 32 32"
          className="relative h-[68%] w-[68%]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="crooked-gold" x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>

          {/* Outer geometric broken-C frame */}
          <path
            d="M23 8.5L18.5 5H10.5L5.5 10V22L10.5 27H19L24.5 21.5"
            stroke="url(#crooked-gold)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Crooked upward market impulse vector breaking through */}
          <path
            d="M10.5 18.5L15 14L18 17L26 9"
            stroke="url(#crooked-gold)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Arrowhead apex */}
          <path
            d="M21.5 9H26V13.5"
            stroke="#fde68a"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Wordmark */}
      <div className="flex flex-col">
        <span className={`font-display ${titleSize} font-bold tracking-[0.06em] text-zinc-50 leading-none`}>
          CR<span className="text-amber-400">OO</span>KED
        </span>
        {showSubtitle && (
          <span className="text-[8px] font-bold text-amber-400/75 uppercase tracking-[0.24em] mt-1">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
