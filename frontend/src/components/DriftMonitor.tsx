"use client";

import React, { useEffect, useState } from "react";
import { 
  fetchDriftStats, 
  triggerDriftUpdate, 
  type DriftStatsResponse 
} from "@/lib/api";
import { 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  LineChart, 
  TrendingUp, 
  AlertCircle,
  Gauge
} from "lucide-react";
import ThreeDCard from "./ThreeDCard";
import Loading3DScene from "./Loading3DScene";
import { motion, AnimatePresence } from "framer-motion";

export default function DriftMonitor() {
  const [stats, setStats] = useState<DriftStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDriftStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load drift stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      // Execute asynchronously outside the synchronous render/effect execution phase
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (active) {
        await loadStats();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleUpdate = async () => {
    setUpdating(true);
    setError(null);
    setMsg(null);
    try {
      const res = await triggerDriftUpdate();
      setMsg(res.message);
      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update drift records");
    } finally {
      setUpdating(false);
    }
  };

  if (loading && !stats) {
    return (
      <Loading3DScene
        variant="stage"
        title="Loading Drift Telemetry"
        subtitle="Evaluating historical directional accuracy & MAE across active ML models…"
      />
    );
  }

  const overallAcc = stats?.overall_accuracy;
  const showWarning = overallAcc !== null && overallAcc !== undefined && overallAcc < 53.0;

  return (
    <div className="space-y-8 animate-fade-in text-zinc-200">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-50">
            Model Drift & Performance Monitor
          </h2>
          <p className="mt-1 text-zinc-400 text-sm">
            Tracks real-world prediction accuracy by matching historical forecasts with actual closing prices.
          </p>
        </div>
        <button
          onClick={handleUpdate}
          disabled={updating}
          className="flex items-center justify-center gap-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-amber-500/40 text-zinc-200 px-4 py-2.5 text-xs font-bold transition shadow-sm disabled:opacity-50 w-full sm:w-auto shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-amber-400 ${updating ? "animate-spin" : ""}`} />
          Update Actual Prices
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-xs font-bold flex gap-2 items-center">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
          {error}
        </div>
      )}

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300 text-xs font-bold flex gap-2 items-center">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          {msg}
        </div>
      )}

      {showWarning && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-200 text-xs font-medium flex gap-3 shadow-inner">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <h4 className="font-bold text-amber-300">Model Performance Alert</h4>
            <p className="mt-1 leading-relaxed text-amber-200/80">
              The overall directional accuracy has dropped below 53% ({overallAcc}%). This indicates potential market regime changes or model drift. Retraining model parameters is recommended.
            </p>
          </div>
        </div>
      )}

      {!stats || stats.total_predictions === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-[#111115] p-12 text-center text-zinc-400 shadow-sm">
          <Gauge className="h-12 w-12 mx-auto text-amber-400/70 mb-4" />
          <h3 className="text-lg font-bold text-zinc-100 mb-1">No Drift Logs Yet</h3>
          <p className="text-xs max-w-sm mx-auto leading-relaxed">
            Once you perform forecasting predictions on stock tickers, those forecasts will log here. As days pass, click &quot;Update Actual Prices&quot; to evaluate them.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Cards with 3D spring tilt */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <ThreeDCard className="shadow-sm">
              <div className="rounded-2xl border border-zinc-800 bg-[#111115] p-6 h-full flex flex-col justify-between">
                <div className="flex justify-between items-start text-zinc-400">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Directional Accuracy</span>
                  <TrendingUp className="h-5 w-5 text-amber-400" />
                </div>
                <div className="mt-4">
                  <p className="text-4xl font-black text-zinc-50 tracking-tight font-mono">
                    {overallAcc !== null ? `${overallAcc}%` : "N/A"}
                  </p>
                  <p className="mt-1 text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                    Across all models and symbols
                  </p>
                </div>
              </div>
            </ThreeDCard>

            <ThreeDCard className="shadow-sm">
              <div className="rounded-2xl border border-zinc-800 bg-[#111115] p-6 h-full flex flex-col justify-between">
                <div className="flex justify-between items-start text-zinc-400">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Logged Forecasts</span>
                  <LineChart className="h-5 w-5 text-amber-400" />
                </div>
                <div className="mt-4">
                  <p className="text-4xl font-black text-zinc-50 tracking-tight font-mono">
                    {stats.total_predictions}
                  </p>
                  <p className="mt-1 text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                    Evaluated historical points
                  </p>
                </div>
              </div>
            </ThreeDCard>

            <ThreeDCard className="shadow-sm">
              <div className="rounded-2xl border border-zinc-800 bg-[#111115] p-6 h-full flex flex-col justify-between">
                <div className="flex justify-between items-start text-zinc-400">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Model Coverage</span>
                  <Gauge className="h-5 w-5 text-amber-400" />
                </div>
                <div className="mt-4">
                  <p className="text-lg font-black text-zinc-100 uppercase tracking-tight mb-2">
                    {Object.keys(stats.models).length} Active Models
                  </p>
                  <div className="text-[10px] text-zinc-400 font-medium space-y-1.5 border-t border-zinc-800 pt-2">
                    {Object.entries(stats.models).map(([m, data]) => (
                      <div key={m} className="flex justify-between items-center">
                        <span className="font-bold text-zinc-400">{m}:</span>
                        <span>
                          <strong className="text-zinc-100 font-mono">{data.accuracy}%</strong> Acc (MAE: <span className="font-mono">{data.mae}</span>)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ThreeDCard>
          </div>

          {/* Historical Data Table */}
          <div className="rounded-2xl border border-zinc-800 bg-[#111115] overflow-hidden shadow-sm">
            <div className="border-b border-zinc-800 bg-zinc-950/60 px-4 sm:px-6 py-4">
              <h3 className="font-bold text-zinc-100 text-sm uppercase tracking-wider">Recent Evaluations</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-bold bg-zinc-950/40 uppercase tracking-wider whitespace-nowrap">
                    <th className="px-4 sm:px-6 py-3.5">Date</th>
                    <th className="px-4 sm:px-6 py-3.5">Ticker</th>
                    <th className="px-4 sm:px-6 py-3.5">Model</th>
                    <th className="px-4 sm:px-6 py-3.5">Predicted Price</th>
                    <th className="px-4 sm:px-6 py-3.5">Actual Close</th>
                    <th className="px-4 sm:px-6 py-3.5">Error %</th>
                    <th className="px-4 sm:px-6 py-3.5 text-center">Direction Correct?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-zinc-300 font-semibold">
                  <AnimatePresence>
                    {stats.recent_predictions.map((p, index) => (
                      <motion.tr 
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.5) }}
                        whileHover={{ scale: 1.002, x: 2, backgroundColor: "rgba(39, 39, 42, 0.45)" }}
                        key={p.id} 
                        className="hover:bg-zinc-900/70 transition duration-150 cursor-default whitespace-nowrap"
                      >
                        <td className="px-4 sm:px-6 py-3.5 font-mono text-zinc-400">{p.prediction_date}</td>
                        <td className="px-4 sm:px-6 py-3.5 font-bold text-zinc-100">{p.symbol}</td>
                        <td className="px-4 sm:px-6 py-3.5">
                          <span className="rounded bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 border border-zinc-800 uppercase">
                            {p.model_name}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 font-mono text-zinc-200">₹{p.predicted_price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 sm:px-6 py-3.5 font-mono text-zinc-100">₹{p.actual_price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 sm:px-6 py-3.5 font-mono text-rose-400 font-bold">
                          {p.error_pct.toFixed(2)}%
                        </td>
                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="flex justify-center">
                            {p.is_correct ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                            ) : (
                              <XCircle className="h-5 w-5 text-rose-400" />
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
