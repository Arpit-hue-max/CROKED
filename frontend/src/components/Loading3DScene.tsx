"use client";

import React from "react";
import { motion } from "framer-motion";
import BrandLogo from "./BrandLogo";

interface Loading3DSceneProps {
  title?: string;
  subtitle?: string;
  variant?: "stage" | "panel" | "fullscreen";
  symbol?: string;
}

const TELEMETRY_PILLS = [
  "NSE / BSE Feed",
  "40+ Alpha Signals",
  "XGBoost + LSTM",
];

export default function Loading3DScene({
  title = "Synchronizing Market Telemetry",
  subtitle = "Buffering OHLCV candles, institutional flows, and ML signals…",
  variant = "stage",
  symbol,
}: Loading3DSceneProps) {
  const isFullscreen = variant === "fullscreen";
  const isPanel = variant === "panel";

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center ${
        isFullscreen
          ? "min-h-screen w-full bg-[#09090b] px-4"
          : isPanel
          ? "rounded-2xl border border-zinc-800/90 bg-[#0d0d11] p-6 sm:p-8 min-h-[290px]"
          : "rounded-3xl border border-zinc-800/90 bg-[#0d0d11]/95 backdrop-blur-xl px-6 py-12 sm:py-16 min-h-[340px]"
      }`}
      style={{ perspective: "1200px" }}
    >
      {/* 3D Perspective Floor Grid */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[-45%] h-[220px] opacity-25"
        style={{
          transform: "rotateX(72deg)",
          transformOrigin: "center top",
          backgroundImage:
            "linear-gradient(to right, rgba(245,158,11,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.35) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage: "radial-gradient(ellipse at center, black 15%, transparent 75%)",
        }}
      />

      {/* Ambient Gold Core Glow */}
      <motion.div
        animate={{ scale: [0.95, 1.15, 0.95], opacity: [0.18, 0.34, 0.18] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute h-56 w-56 rounded-full bg-amber-500/20 blur-[70px]"
      />

      {/* 3D Floating Telemetry Cards (hidden on compact panel) */}
      {!isPanel && (
        <div className="pointer-events-none hidden md:flex items-center justify-between w-full max-w-2xl absolute inset-x-auto px-6">
          <motion.div
            animate={{ y: [-6, 6, -6], rotateY: [18, 12, 18] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformStyle: "preserve-3d" }}
            className="w-36 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 backdrop-blur-md p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[8px] font-bold uppercase tracking-widest text-amber-400">Price Matrix</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="flex items-end gap-1 h-10">
              {[45, 70, 55, 85, 65, 95, 78].map((h, i) => (
                <motion.div
                  key={i}
                  animate={{ height: [`${Math.max(25, h - 20)}%`, `${h}%`, `${Math.max(25, h - 20)}%`] }}
                  transition={{ duration: 1.6, delay: i * 0.12, repeat: Infinity, ease: "easeInOut" }}
                  className="flex-1 rounded-sm bg-gradient-to-t from-amber-600/40 to-amber-400"
                />
              ))}
            </div>
          </motion.div>

          <motion.div
            animate={{ y: [6, -6, 6], rotateY: [-18, -12, -18] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformStyle: "preserve-3d" }}
            className="w-36 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 backdrop-blur-md p-3 shadow-2xl space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-400">Ensemble</span>
              <span className="text-[9px] font-mono font-bold text-amber-300">LIVE</span>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <motion.div
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent"
                />
              </div>
              <div className="h-1.5 w-4/5 rounded-full bg-zinc-800 overflow-hidden">
                <motion.div
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 2.1, delay: 0.3, repeat: Infinity, ease: "easeInOut" }}
                  className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
                />
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Centerpiece 3D Gyroscope + Isometric Cube */}
      <div
        className={`relative flex items-center justify-center ${
          isPanel ? "h-28 w-28 mb-4" : "h-36 w-36 mb-6"
        }`}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Outer 3D Orbital Ring 1 */}
        <motion.div
          animate={{ rotateZ: 360, rotateX: [58, 66, 58], rotateY: [-18, 18, -18] }}
          transition={{
            rotateZ: { duration: 7, repeat: Infinity, ease: "linear" },
            rotateX: { duration: 4, repeat: Infinity, ease: "easeInOut" },
            rotateY: { duration: 5, repeat: Infinity, ease: "easeInOut" },
          }}
          style={{ transformStyle: "preserve-3d" }}
          className="absolute inset-0 rounded-full border border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
        />

        {/* Middle 3D Orbital Ring 2 */}
        <motion.div
          animate={{ rotateZ: -360, rotateX: [-52, -62, -52], rotateY: [25, -25, 25] }}
          transition={{
            rotateZ: { duration: 5.5, repeat: Infinity, ease: "linear" },
            rotateX: { duration: 3.5, repeat: Infinity, ease: "easeInOut" },
            rotateY: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
          }}
          style={{ transformStyle: "preserve-3d" }}
          className="absolute inset-3 rounded-full border border-yellow-300/40 border-dashed"
        />

        {/* Inner 3D Rotating Obsidian-Gold Cube */}
        <motion.div
          animate={{ rotateX: [18, 378], rotateY: [25, 385] }}
          transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
          style={{ transformStyle: "preserve-3d" }}
          className={`relative ${isPanel ? "h-12 w-12" : "h-14 w-14"}`}
        >
          {[
            "translateZ(26px)",
            "rotateY(180deg) translateZ(26px)",
            "rotateY(90deg) translateZ(26px)",
            "rotateY(-90deg) translateZ(26px)",
            "rotateX(90deg) translateZ(26px)",
            "rotateX(-90deg) translateZ(26px)",
          ].map((transform, idx) => (
            <div
              key={idx}
              style={{ transform }}
              className="absolute inset-0 rounded-xl border border-amber-400/60 bg-gradient-to-br from-zinc-900/85 via-zinc-950/90 to-amber-500/15 backdrop-blur-sm shadow-[inset_0_0_12px_rgba(245,158,11,0.25)] flex items-center justify-center"
            >
              <div className="h-2 w-2 rounded-full bg-amber-400/80 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            </div>
          ))}
        </motion.div>
      </div>

      {/* Brand + Status Text */}
      <div className="relative z-10 text-center space-y-2.5 max-w-md">
        {isFullscreen && (
          <div className="flex justify-center mb-2">
            <BrandLogo size="md" subtitle="Initializing Terminal" />
          </div>
        )}

        <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 border border-amber-500/25 px-3 py-1">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
          </span>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
            {symbol ? `Buffering ${symbol}` : "3D Compute Engine"}
          </span>
        </div>

        <h3 className={`font-display font-bold text-zinc-100 ${isPanel ? "text-base" : "text-lg sm:text-xl"}`}>
          {title}
        </h3>
        <p className="text-xs text-zinc-400 leading-relaxed">{subtitle}</p>

        {/* Smooth Gold Shimmer Progress Track */}
        <div className="mx-auto w-56 h-1.5 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden mt-2">
          <motion.div
            animate={{ x: ["-60%", "140%"] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-500"
          />
        </div>

        {!isPanel && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {TELEMETRY_PILLS.map((pill) => (
              <span
                key={pill}
                className="rounded-lg bg-zinc-900/90 border border-zinc-800 px-2.5 py-1 text-[10px] font-semibold text-zinc-400"
              >
                {pill}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
