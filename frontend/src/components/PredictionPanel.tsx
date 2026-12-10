import type { PredictionResponse } from "@/lib/api";
import { AlertTriangle, BarChart3, Target, TrendingDown, TrendingUp } from "lucide-react";
import ThreeDCard from "./ThreeDCard";
import Loading3DScene from "./Loading3DScene";
import { motion } from "framer-motion";

interface PredictionPanelProps {
  prediction: PredictionResponse | null;
  loading: boolean;
  error: string | null;
  disabled3D?: boolean;
}

export default function PredictionPanel({
  prediction,
  loading,
  error,
  disabled3D = false,
}: PredictionPanelProps) {
  if (loading) {
    return (
      <Loading3DScene
        variant="panel"
        title="Running ML Forecast Engine"
        subtitle="Computing walk-forward validation & multi-step XGBoost + LSTM predictions…"
      />
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-300 shadow-sm">
        <p className="font-bold">Prediction unavailable</p>
        <p className="mt-1 text-xs text-rose-400">{error}</p>
      </div>
    );
  }

  if (!prediction) return null;

  const isUp = prediction.predicted_direction === "up";
  const backtest = prediction.backtest;

  return (
    <div className="space-y-4">
      <ThreeDCard disabled={disabled3D} className="shadow-sm">
        <div className="rounded-2xl border border-zinc-800 bg-[#111115] p-4 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-amber-400 shrink-0" />
              <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">ML Forecast Metrics</h2>
            </div>
            <span className="rounded-full bg-zinc-900 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 border border-zinc-800">
              {prediction.model}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className={`rounded-xl p-4 border transition-all ${
                isUp 
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200" 
                  : "bg-rose-500/10 border-rose-500/30 text-rose-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isUp ? "bg-emerald-500/20" : "bg-rose-500/20"}`}>
                  {isUp ? (
                    <TrendingUp className="h-6 w-6 text-emerald-400" />
                  ) : (
                    <TrendingDown className="h-6 w-6 text-rose-400" />
                  )}
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Next-day direction</p>
                  <p className={`text-2xl font-black capitalize ${isUp ? "text-emerald-400" : "text-rose-400"}`}>
                    {prediction.predicted_direction}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-1 text-xs">
                <p className="text-zinc-400 font-medium">
                  Confidence: <span className="text-zinc-100 font-bold font-mono">{prediction.direction_confidence}%</span>
                </p>
                <p className="text-zinc-400 font-medium">
                  Expected return:{" "}
                  <span className={`font-bold font-mono ${prediction.predicted_return_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {prediction.predicted_return_pct >= 0 ? "+" : ""}{prediction.predicted_return_pct}%
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-zinc-950/70 p-4 border border-zinc-800 text-zinc-300 shadow-inner">
              <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 mb-2">
                <BarChart3 className="h-4 w-4 text-amber-400" />
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Walk-forward backtest</p>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Directional accuracy</span>
                  <span className="font-mono text-zinc-100 font-bold">
                    {backtest.directional_accuracy != null ? `${backtest.directional_accuracy}%` : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Baseline accuracy</span>
                  <span className="font-mono text-zinc-100 font-bold">
                    {backtest.baseline_directional_accuracy != null
                      ? `${backtest.baseline_directional_accuracy}%`
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">RMSE (returns)</span>
                  <span className="font-mono text-zinc-100 font-bold">
                    {backtest.rmse != null ? backtest.rmse.toFixed(6) : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Validation folds</span>
                  <span className="font-mono text-zinc-100 font-bold">{backtest.folds}</span>
                </div>
              </div>
              {backtest.message && (
                <p className="mt-2 text-[10px] text-amber-400 font-semibold">{backtest.message}</p>
              )}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 font-bold uppercase tracking-wider">
                  <th className="pb-2 pr-3 whitespace-nowrap">Day</th>
                  <th className="pb-2 pr-3 whitespace-nowrap">Price (₹)</th>
                  <th className="pb-2 pr-3 whitespace-nowrap">Return %</th>
                  <th className="pb-2 pr-3 whitespace-nowrap">Lower Bound</th>
                  <th className="pb-2 whitespace-nowrap">Upper Bound</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-zinc-300 font-medium">
                {prediction.forecasts.map((f) => (
                  <motion.tr 
                    whileHover={{ scale: 1.005, x: 2, backgroundColor: "rgba(39, 39, 42, 0.45)" }}
                    key={f.day} 
                    className="hover:bg-zinc-900/70 transition duration-150 cursor-default"
                  >
                    <td className="py-2.5 pr-3 font-semibold text-zinc-400 whitespace-nowrap">+{f.day} Day</td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-zinc-100 whitespace-nowrap">
                      ₹{f.predicted_price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className={`py-2.5 pr-3 font-mono font-bold whitespace-nowrap ${f.predicted_return_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {f.predicted_return_pct >= 0 ? "+" : ""}{f.predicted_return_pct}%
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-zinc-400 whitespace-nowrap">
                      ₹{f.lower_bound.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 font-mono text-zinc-400 whitespace-nowrap">
                      ₹{f.upper_bound.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ThreeDCard>

      <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200 shadow-inner">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <p className="text-xs leading-relaxed font-medium">{prediction.disclaimer}</p>
      </div>
    </div>
  );
}
