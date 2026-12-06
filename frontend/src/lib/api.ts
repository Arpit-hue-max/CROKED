const rawApiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").trim();
export const API_BASE = rawApiBase.replace(/\/+$/, "") || "http://localhost:8000";

export interface StockSearchResult {
  symbol: string;
  name: string;
  exchange: string;
  sector: string;
}

export interface Quote {
  price: number;
  change: number;
  change_percent: number;
  volume: number;
  as_of: string;
}

export interface OHLCVPoint {
  date: string;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  sma_20?: number;
  sma_50?: number;
  rsi?: number;
  macd?: number;
  macd_signal?: number;
  macd_hist?: number;
  bb_upper?: number;
  bb_mid?: number;
  bb_lower?: number;
}

export interface NewsStory {
  date: string;
  headline: string;
  publisher: string;
  link: string;
  sentiment: "positive" | "negative" | "neutral";
  score: number;
}

export interface StockDataResponse {
  symbol: string;
  name: string;
  currency: string;
  exchange: string;
  sector: string;
  period: string;
  quote: Quote;
  data: OHLCVPoint[];
  news?: NewsStory[];
}

export interface ForecastPoint {
  day: number;
  predicted_price: number;
  predicted_return_pct: number;
  direction: string;
  confidence: number;
  lower_bound: number;
  upper_bound: number;
}

export interface BacktestMetrics {
  directional_accuracy: number | null;
  rmse: number | null;
  baseline_directional_accuracy: number | null;
  folds: number;
  message: string | null;
}

export interface PredictionResponse {
  model: string;
  target: string;
  last_close: number;
  predicted_direction: string;
  direction_confidence: number;
  predicted_return_pct: number;
  forecast_days: number;
  forecasts: ForecastPoint[];
  backtest: BacktestMetrics;
  disclaimer: string;
}

export const TOKEN_STORAGE_KEY = "token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function clearStoredToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getTokenEmailHint(): string | null {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    const payload = JSON.parse(json) as { sub?: string; exp?: number };
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      clearStoredToken();
      return null;
    }
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const method = (options.method || "GET").toUpperCase();
  const maxAttempts = method === "GET" ? 2 : 1;
  let res: Response | null = null;
  let lastNetworkErr: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await fetch(`${API_BASE}${path}`, {
        cache: "no-store",
        ...options,
        headers,
      });
      lastNetworkErr = null;
      break;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      lastNetworkErr = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
    }
  }

  if (!res) {
    if (
      typeof window !== "undefined" &&
      window.location.protocol === "https:" &&
      API_BASE.startsWith("http://localhost")
    ) {
      throw new ApiError(
        "Frontend API URL points to localhost. Set NEXT_PUBLIC_API_URL to your Render URL in Vercel and redeploy.",
        0,
      );
    }
    const detail =
      lastNetworkErr instanceof Error && lastNetworkErr.message !== "Failed to fetch"
        ? lastNetworkErr.message
        : `Unable to reach backend (${API_BASE}). If Render free tier is waking up or timed out, wait a moment and click retry.`;
    throw new ApiError(detail, 0);
  }

  if (!res.ok) {
    if (res.status === 401 && path !== "/api/auth/login") {
      clearStoredToken();
    }
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(body.detail ?? "Request failed", res.status);
  }
  return res.json();
}

export function searchStocks(query: string) {
  return apiFetch<StockSearchResult[]>(
    `/api/stocks/search?q=${encodeURIComponent(query)}`,
  );
}

export function fetchStockData(symbol: string, period: string, interval: string = "1d") {
  return apiFetch<StockDataResponse>(
    `/api/stocks/${encodeURIComponent(symbol)}/data?period=${period}&interval=${interval}`,
  );
}

export function fetchPrediction(symbol: string, period: string, days: number, model: string = "Ensemble", interval: string = "1d") {
  return apiFetch<PredictionResponse>(
    `/api/stocks/${encodeURIComponent(symbol)}/predict?period=${period}&days=${days}&model=${model}&interval=${interval}`,
  );
}

export interface WatchlistStock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  change_percent: number;
}



export interface UserProfile {
  id: number;
  email: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export function registerUser(email: string, password: string) {
  return apiFetch<UserProfile>("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export function loginUser(email: string, password: string) {
  return apiFetch<TokenResponse>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export function forgotPassword(email: string) {
  return apiFetch<{ status: string; message: string }>("/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(email: string, code: string, newPassword: string) {
  return apiFetch<{ status: string; message: string }>("/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code, new_password: newPassword }),
  });
}

export function getMe() {
  return apiFetch<UserProfile>("/api/auth/me");
}

export function fetchWatchlist() {
  return apiFetch<WatchlistStock[]>("/api/watchlist");
}

export function addToWatchlist(symbol: string) {
  return apiFetch<{ status: string; symbol: string }>("/api/watchlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol }),
  });
}

export function removeFromWatchlist(symbol: string) {
  return apiFetch<{ status: string; symbol: string }>(`/api/watchlist/${encodeURIComponent(symbol)}`, {
    method: "DELETE",
  });
}

export interface DriftStatsResponse {
  total_predictions: number;
  overall_accuracy: number | null;
  models: {
    [key: string]: {
      total: number;
      accuracy: number;
      mae: number;
    };
  };
  recent_predictions: Array<{
    id: number;
    symbol: string;
    model_name: string;
    prediction_date: string;
    predicted_price: number;
    actual_price: number;
    is_correct: boolean;
    error_pct: number;
  }>;
}

export function fetchDriftStats() {
  return apiFetch<DriftStatsResponse>("/api/monitoring/drift");
}

export function triggerDriftUpdate() {
  return apiFetch<{ updated: number; message: string }>("/api/monitoring/update", {
    method: "POST",
  });
}

export interface QuoteMap {
  [symbol: string]: Quote;
}

export function fetchStockQuotes(symbols: string[]): Promise<QuoteMap> {
  return apiFetch<QuoteMap>(
    `/api/stocks/quotes?symbols=${encodeURIComponent(symbols.join(","))}`
  );
}

