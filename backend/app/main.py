import os
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["NUMEXPR_NUM_THREADS"] = "1"

import logging
from contextlib import asynccontextmanager
from datetime import date, timedelta

import numpy as np
from fastapi import FastAPI, HTTPException, Query, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db, ensure_tables_initialized
from app.auth import get_password_hash, verify_password, create_access_token, get_current_user_required
from app.models_db import User, Watchlist, PredictionDrift
from app.data_service import df_to_records, get_stock_info, latest_quote, fetch_ohlcv
from app.indian_stocks import normalize_symbol, search_stocks
from app.models import (
    HealthResponse,
    PredictionResponse,
    StockDataResponse,
    StockSearchResult,
    UserRegister,
    UserLogin,
    Token,
    UserResponse,
    WatchlistAdd,
    WatchlistResponse,
    Quote,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)

LOG_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "croked_debug.log")
_log_handlers: list[logging.Handler] = [logging.StreamHandler()]
if not os.environ.get("RENDER"):
    try:
        _log_handlers.append(logging.FileHandler(LOG_FILE, encoding="utf-8"))
    except Exception:
        pass
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=_log_handlers,
)
logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address, default_limits=[settings.rate_limit])


def get_next_business_day(d: date) -> date:
    nxt = d + timedelta(days=1)
    while nxt.weekday() >= 5:  # Saturday or Sunday
        nxt += timedelta(days=1)
    return nxt


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("CROOKED Indian Stock Prediction API starting")
    import asyncio
    db_retries = 2
    for attempt in range(1, db_retries + 1):
        try:
            logger.info(f"Connecting to database and initializing tables (attempt {attempt}/{db_retries})...")
            await asyncio.to_thread(ensure_tables_initialized)
            logger.info("Database tables initialized successfully")
            break
        except Exception as e:
            logger.warning(f"Database initialization failed on attempt {attempt}/{db_retries}: {e}")
            if attempt < db_retries:
                await asyncio.sleep(1)
            else:
                logger.warning("Deferring database table initialization to first database request")
    yield
    logger.info("API shutting down")



app = FastAPI(
    title="CROOKED — Indian Stock Prediction API",
    description="Educational ML-powered stock analysis for NSE/BSE. Not financial advice.",
    version="0.1.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Cache-Control"] = "no-store"
    return response


# Added AFTER security_headers so CORSMiddleware is outermost and error responses keep CORS headers
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
@limiter.limit(settings.rate_limit)
async def health(request: Request):
    return HealthResponse(status="ok", market="NSE/BSE India", version="0.1.0")


@app.get("/api/debug/logs")
async def get_debug_logs(current_user: User = Depends(get_current_user_required)):
    try:
        if os.path.exists(LOG_FILE):
            with open(LOG_FILE, "r", encoding="utf-8") as f:
                lines = f.readlines()
            return {"logs": "".join(lines[-200:])}
        else:
            return {"error": "Log file not found"}
    except Exception as e:
        return {"error": str(e)}


@app.get("/api/stocks/search", response_model=list[StockSearchResult])
@limiter.limit(settings.rate_limit)
async def stock_search(
    request: Request,
    q: str = Query("", max_length=50),
    current_user: User = Depends(get_current_user_required),
):
    import asyncio
    loop = asyncio.get_event_loop()
    results = await loop.run_in_executor(None, search_stocks, q)
    return [StockSearchResult(**s) for s in results]


# Global in-memory cache for stock quotes to prevent hitting yfinance too hard
# Schema: { symbol: (quote_dict, fetch_timestamp) }
_QUOTES_CACHE: dict[str, tuple[dict, float]] = {}
_QUOTES_CACHE_TTL = 120.0  # Cache quotes for 2 minutes to avoid Yahoo 429 rate limits
_YAHOO_RATE_LIMITED_UNTIL = 0.0


@app.get("/api/stocks/quotes", response_model=dict[str, Quote])
@limiter.limit(settings.rate_limit)
async def stock_quotes(
    request: Request,
    symbols: str = Query(..., description="Comma-separated list of symbols"),
    current_user: User = Depends(get_current_user_required),
):
    global _YAHOO_RATE_LIMITED_UNTIL
    try:
        import asyncio
        import time
        import pandas as pd
        import yfinance as yf
        from datetime import datetime, timezone
        from app.data_service import latest_quote
        from app.features_pipeline import cache
        from app.angelone_client import angelone_client

        symbol_list = []
        for s in symbols.split(","):
            s_clean = s.strip()
            if s_clean:
                try:
                    symbol_list.append(normalize_symbol(s_clean))
                except Exception:
                    pass
        symbol_list = list(dict.fromkeys(symbol_list))

        # Try to resolve quotes using Angel One bulk market data first
        ao_quotes = {}
        if angelone_client.is_configured():
            try:
                ao_quotes = await asyncio.to_thread(angelone_client.get_quotes, symbol_list)
            except Exception as ao_err:
                logger.warning("Failed to fetch quotes from Angel One: %s. Falling back to yfinance.", ao_err)

        final_quotes: dict[str, Quote] = {}
        missing_symbols: list[str] = []
        now = time.time()

        for sym in symbol_list:
            if sym in ao_quotes and ao_quotes[sym]["price"] > 0:
                final_quotes[sym] = Quote(**ao_quotes[sym])
            elif sym in _QUOTES_CACHE and (now - _QUOTES_CACHE[sym][1] < _QUOTES_CACHE_TTL):
                final_quotes[sym] = Quote(**_QUOTES_CACHE[sym][0])
            else:
                missing_symbols.append(sym)

        # Batch fetch missing symbols in ONE Yahoo Finance request instead of N separate calls
        if missing_symbols and now >= _YAHOO_RATE_LIMITED_UNTIL:
            def fetch_batch(syms: list[str]) -> dict[str, dict]:
                global _YAHOO_RATE_LIMITED_UNTIL
                fetched: dict[str, dict] = {}
                try:
                    batch_df = yf.download(
                        tickers=syms,
                        period="5d",
                        interval="1d",
                        group_by="ticker",
                        auto_adjust=True,
                        progress=False,
                        threads=False,
                    )
                    if batch_df is not None and not batch_df.empty:
                        is_multi = isinstance(batch_df.columns, pd.MultiIndex)
                        for sym in syms:
                            try:
                                sym_df = batch_df[sym] if (is_multi and sym in batch_df.columns.get_level_values(0)) else (batch_df if not is_multi and len(syms) == 1 else None)
                                if sym_df is None or sym_df.empty:
                                    continue
                                sym_df = sym_df[["Open", "High", "Low", "Close", "Volume"]].dropna()
                                if sym_df.empty:
                                    continue
                                q = latest_quote(sym_df)
                                fetched[sym] = q
                            except Exception:
                                continue
                except Exception as batch_err:
                    err_str = str(batch_err).lower()
                    if "rate" in err_str or "429" in err_str or "too many" in err_str:
                        _YAHOO_RATE_LIMITED_UNTIL = time.time() + 60.0
                    logger.warning("Batch yfinance download failed (%s): %s", len(syms), batch_err)
                return fetched

            batch_quotes = await asyncio.to_thread(fetch_batch, missing_symbols)
            if len(_QUOTES_CACHE) > 200:
                _QUOTES_CACHE.clear()
            now_after = time.time()
            for sym, q in batch_quotes.items():
                _QUOTES_CACHE[sym] = (q, now_after)
                final_quotes[sym] = Quote(**q)

        # Fallback for any still-missing symbols (expired memory/SQLite cache or zero placeholder)
        for sym in missing_symbols:
            if sym in final_quotes:
                continue
            if sym in _QUOTES_CACHE:
                final_quotes[sym] = Quote(**_QUOTES_CACHE[sym][0])
                continue
            try:
                cached_data = cache.get(f"ohlcv_{sym}_5d_1d", max_age_seconds=9999999999)
                if cached_data:
                    df_cached = pd.DataFrame(cached_data)
                    if not df_cached.empty:
                        final_quotes[sym] = Quote(**latest_quote(df_cached))
                        continue
            except Exception as cache_err:
                logger.warning("Failed to load expired SQLite cache for %s: %s", sym, cache_err)

            final_quotes[sym] = Quote(
                price=0.0,
                change=0.0,
                change_percent=0.0,
                volume=0,
                as_of=datetime.now(timezone.utc).isoformat(),
            )

        return final_quotes
    except Exception as exc:
        logger.exception("Failed to fetch stock quotes")
        raise HTTPException(status_code=500, detail=f"Failed to fetch stock quotes: {exc}")



@app.get("/api/stocks/{symbol}/data", response_model=StockDataResponse)
@limiter.limit(settings.rate_limit)
async def stock_data(
    request: Request,
    symbol: str,
    period: str = Query("1y", pattern="^(1d|5d|1mo|3mo|6mo|1y|2y|5y)$"),
    interval: str = Query("1d", pattern="^(1m|2m|5m|15m|30m|60m|90m|1h|1d|1wk|1mo)$"),
    current_user: User = Depends(get_current_user_required),
):
    try:
        import asyncio
        from app.features_pipeline import build_multi_layer_dataset

        normalized = normalize_symbol(symbol)
        df, news_feed = await asyncio.to_thread(build_multi_layer_dataset, normalized, period, interval)
        info = await asyncio.to_thread(get_stock_info, normalized)
        quote = latest_quote(df)

        return StockDataResponse(
            symbol=normalized,
            name=info["name"],
            currency=info.get("currency", "INR"),
            exchange=info.get("exchange", "NSE"),
            sector=info.get("sector", "Unknown"),
            period=period,
            quote=quote,
            data=await asyncio.to_thread(df_to_records, df),
            news=news_feed,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Failed to fetch data for %s", symbol)
        raise HTTPException(status_code=502, detail="Market data provider unavailable. Try again later.") from exc


@app.get("/api/stocks/{symbol}/predict", response_model=PredictionResponse)
@limiter.limit("10/minute")
async def stock_predict(
    request: Request,
    symbol: str,
    period: str = Query("2y", pattern="^(1d|5d|6mo|1y|2y|5y)$"),
    interval: str = Query("1d", pattern="^(1m|2m|5m|15m|30m|60m|90m|1h|1d|1wk|1mo)$"),
    days: int = Query(5, ge=1, le=7),
    model: str = Query("Ensemble", pattern="^(XGBoost|LSTM|Ensemble)$"),
    current_user: User = Depends(get_current_user_required),
    db: Session = Depends(get_db),
):
    try:
        import asyncio
        from app.features_pipeline import build_multi_layer_dataset
        from app.ml_predictor import generate_prediction

        normalized = normalize_symbol(symbol)
        df, _ = await asyncio.to_thread(build_multi_layer_dataset, normalized, period, interval)
        result = await asyncio.to_thread(generate_prediction, df, days, model, normalized)
        
        # Save drift log (tomorrow's prediction) to database only for daily intervals
        if interval == "1d" and result.get("forecasts"):
            try:
                # Target date: next trading day (approximated by last date + 1 day)
                last_date_in_df = df.iloc[-1]["Date"].tz_convert("Asia/Kolkata").date()
                tomorrow_date = get_next_business_day(last_date_in_df)
                
                tomorrow_forecast = result["forecasts"][0]
                
                drift_entry = PredictionDrift(
                    symbol=normalized,
                    model_name=model,
                    prediction_date=tomorrow_date,
                    predicted_price=tomorrow_forecast["predicted_price"],
                    predicted_direction=tomorrow_forecast["direction"],
                    predicted_return_pct=tomorrow_forecast["predicted_return_pct"] / 100.0,
                )
                db.add(drift_entry)
                db.commit()
            except Exception as drift_err:
                logger.warning("Could not log prediction for drift monitoring: %s", drift_err)
                db.rollback()

        return PredictionResponse(**result)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Prediction failed for %s", symbol)
        raise HTTPException(status_code=500, detail="Prediction service error. Try again later.") from exc


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _is_valid_email(email: str) -> bool:
    if "@" not in email or email.startswith("@") or email.endswith("@"):
        return False
    _, domain = email.rsplit("@", 1)
    return "." in domain and not domain.startswith(".") and not domain.endswith(".")


@app.post("/api/auth/register", response_model=UserResponse)
@limiter.limit(settings.rate_limit)
async def register(request: Request, user_in: UserRegister, db: Session = Depends(get_db)):
    email = _normalize_email(user_in.email)
    if not _is_valid_email(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address")
    if len(user_in.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")

    existing = db.query(User).filter(func.lower(User.email) == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    try:
        hashed_password = get_password_hash(user_in.password)
        user = User(email=email, hashed_password=hashed_password)
        db.add(user)
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        logger.exception("Registration failed for %s", email)
        raise HTTPException(status_code=500, detail="Registration failed. Please try again.")

    # Send welcome email in background thread so SMTP never blocks registration response
    try:
        import threading
        from app.email_service import send_welcome_email
        threading.Thread(target=send_welcome_email, args=(user.email,), daemon=True).start()
    except Exception as e:
        logger.warning(f"Could not queue welcome email to {user.email}: {e}")

    return UserResponse(id=user.id, email=user.email)


@app.post("/api/auth/login", response_model=Token)
@limiter.limit(settings.rate_limit)
async def login(request: Request, user_in: UserLogin, db: Session = Depends(get_db)):
    email = _normalize_email(user_in.email)
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
        
    access_token = create_access_token(data={"sub": user.email})
    return Token(access_token=access_token, token_type="bearer")


_VERIFICATION_CODES: dict[str, tuple[str, float]] = {}
_VERIFICATION_CODE_TTL_SECONDS = 600


@app.post("/api/auth/forgot-password", response_model=dict)
@limiter.limit(settings.rate_limit)
async def forgot_password_endpoint(request: Request, forgot_in: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = _normalize_email(forgot_in.email)
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Email address is not registered")
        
    import random
    import time
    from app.email_service import send_verification_code
    code = f"{random.randint(100000, 999999)}"
    _VERIFICATION_CODES[email] = (code, time.time())
    
    # Attempt SMTP delivery; falls back to console log if SMTP is not configured
    sent_via_email = send_verification_code(user.email, code)
    
    return {
        "status": "success",
        "message": (
            "Verification code sent to your email address."
            if sent_via_email
            else "Verification code logged to server console (email not configured)."
        )
        # SECURITY: 'code' is intentionally NOT included in the response.
    }


@app.post("/api/auth/reset-password", response_model=dict)
@limiter.limit(settings.rate_limit)
async def reset_password_endpoint(request: Request, reset_in: ResetPasswordRequest, db: Session = Depends(get_db)):
    import time
    email = _normalize_email(reset_in.email)
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Email address not found")
        
    entry = _VERIFICATION_CODES.get(email)
    if not entry:
        raise HTTPException(status_code=400, detail="Incorrect or expired verification code")
    saved_code, created_at = entry
    if time.time() - created_at > _VERIFICATION_CODE_TTL_SECONDS or saved_code != reset_in.code.strip():
        if time.time() - created_at > _VERIFICATION_CODE_TTL_SECONDS:
            _VERIFICATION_CODES.pop(email, None)
        raise HTTPException(status_code=400, detail="Incorrect or expired verification code")
        
    if len(reset_in.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
        
    user.hashed_password = get_password_hash(reset_in.new_password)
    db.add(user)
    db.commit()
    
    # Remove code after successful verification
    _VERIFICATION_CODES.pop(email, None)
    
    return {"status": "success", "message": "Password updated successfully"}


@app.get("/api/auth/me", response_model=UserResponse)
@limiter.limit(settings.rate_limit)
async def get_me(request: Request, current_user: User = Depends(get_current_user_required)):
    return current_user


@app.get("/api/watchlist", response_model=list[WatchlistResponse])
@limiter.limit(settings.rate_limit)
async def get_watchlist(request: Request, current_user: User = Depends(get_current_user_required), db: Session = Depends(get_db)):
    items = db.query(Watchlist).filter(Watchlist.user_id == current_user.id).all()
    response = []
    for item in items:
        try:
            normalized = normalize_symbol(item.symbol)
            df = fetch_ohlcv(normalized, period="1mo")
            info = get_stock_info(normalized)
            quote = latest_quote(df)
            response.append(
                WatchlistResponse(
                    symbol=item.symbol,
                    name=info["name"],
                    price=quote["price"],
                    change=quote["change"],
                    change_percent=quote["change_percent"]
                )
            )
        except Exception:
            response.append(
                WatchlistResponse(
                    symbol=item.symbol,
                    name=item.symbol,
                    price=0.0,
                    change=0.0,
                    change_percent=0.0
                )
            )
    return response


@app.post("/api/watchlist", response_model=dict)
@limiter.limit(settings.rate_limit)
async def add_watchlist(request: Request, watch_in: WatchlistAdd, current_user: User = Depends(get_current_user_required), db: Session = Depends(get_db)):
    try:
        normalized = normalize_symbol(watch_in.symbol)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
        
    existing = db.query(Watchlist).filter(
        Watchlist.user_id == current_user.id,
        Watchlist.symbol == normalized
    ).first()
    if existing:
        return {"status": "already_added", "symbol": normalized}
        
    watchlist_item = Watchlist(user_id=current_user.id, symbol=normalized)
    db.add(watchlist_item)
    db.commit()
    return {"status": "success", "symbol": normalized}


@app.delete("/api/watchlist/{symbol}", response_model=dict)
@limiter.limit(settings.rate_limit)
async def remove_watchlist(request: Request, symbol: str, current_user: User = Depends(get_current_user_required), db: Session = Depends(get_db)):
    try:
        normalized = normalize_symbol(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
        
    existing = db.query(Watchlist).filter(
        Watchlist.user_id == current_user.id,
        Watchlist.symbol == normalized
    ).first()
    
    # Fallback to match legacy or unnormalized entries in db
    if not existing:
        existing = db.query(Watchlist).filter(
            Watchlist.user_id == current_user.id,
            Watchlist.symbol == symbol
        ).first()
        
    if not existing:
        raise HTTPException(status_code=404, detail="Symbol not found in watchlist")
        
    db.delete(existing)
    db.commit()
    return {"status": "success", "symbol": normalized}


@app.post("/api/monitoring/update", response_model=dict)
@limiter.limit(settings.rate_limit)
async def update_drift(request: Request, db: Session = Depends(get_db)):
    today = date.today()
    pending = db.query(PredictionDrift).filter(
        PredictionDrift.actual_price == None,
        PredictionDrift.prediction_date <= today
    ).all()
    
    if not pending:
        return {"updated": 0, "message": "No pending predictions to update"}
        
    symbol_groups = {}
    for p in pending:
        symbol_groups.setdefault(p.symbol, []).append(p)
        
    updated_count = 0
    for sym, predictions in symbol_groups.items():
        try:
            df = fetch_ohlcv(sym, period="1mo")
            price_map = {}
            return_map = {}
            for i in range(1, len(df)):
                row_date = df.iloc[i]["Date"].tz_convert("Asia/Kolkata").date()
                prev_close = df.iloc[i-1]["Close"]
                curr_close = df.iloc[i]["Close"]
                price_map[row_date] = curr_close
                return_map[row_date] = (curr_close - prev_close) / prev_close
                
            for p in predictions:
                pred_date = p.prediction_date
                if pred_date in price_map:
                    p.actual_price = float(price_map[pred_date])
                    p.actual_return_pct = float(return_map[pred_date])
                    p.actual_direction = "up" if p.actual_return_pct > 0 else "down"
                    p.error_abs = float(abs(p.actual_price - p.predicted_price))
                    p.is_correct = (p.predicted_direction == p.actual_direction)
                    db.add(p)
                    updated_count += 1
                else:
                    sorted_dates = sorted([d for d in price_map.keys() if d >= pred_date])
                    if sorted_dates:
                        closest_date = sorted_dates[0]
                        if (closest_date - pred_date).days <= 3:
                            p.actual_price = float(price_map[closest_date])
                            p.actual_return_pct = float(return_map[closest_date])
                            p.actual_direction = "up" if p.actual_return_pct > 0 else "down"
                            p.error_abs = float(abs(p.actual_price - p.predicted_price))
                            p.is_correct = (p.predicted_direction == p.actual_direction)
                            db.add(p)
                            updated_count += 1
        except Exception as e:
            logger.exception("Failed to update drift for symbol %s: %s", sym, e)
            
    db.commit()
    return {"updated": updated_count, "message": f"Successfully updated {updated_count} prediction records"}


@app.get("/api/monitoring/drift", response_model=dict)
@limiter.limit(settings.rate_limit)
async def get_drift_stats(
    request: Request,
    current_user: User = Depends(get_current_user_required),
    db: Session = Depends(get_db),
):
    completed = db.query(PredictionDrift).filter(PredictionDrift.actual_price != None).order_by(PredictionDrift.prediction_date.desc()).all()
    
    if not completed:
        return {
            "total_predictions": 0,
            "overall_accuracy": None,
            "models": {},
            "recent_predictions": []
        }
        
    total = len(completed)
    correct = sum(1 for p in completed if p.is_correct)
    overall_accuracy = round((correct / total) * 100, 2)
    
    models_stats = {}
    for p in completed:
        m = p.model_name
        models_stats.setdefault(m, []).append(p)
        
    models_summary = {}
    for model_name, preds in models_stats.items():
        m_total = len(preds)
        m_correct = sum(1 for p in preds if p.is_correct)
        m_mae = np.mean([p.error_abs for p in preds]) if preds else 0.0
        models_summary[model_name] = {
            "total": m_total,
            "accuracy": round((m_correct / m_total) * 100, 2),
            "mae": round(float(m_mae), 4)
        }
        
    recent_history = []
    for p in reversed(completed[:50]):
        recent_history.append({
            "id": p.id,
            "symbol": p.symbol,
            "model_name": p.model_name,
            "prediction_date": p.prediction_date.isoformat(),
            "predicted_price": p.predicted_price,
            "actual_price": p.actual_price,
            "is_correct": p.is_correct,
            "error_pct": round((p.error_abs / p.actual_price) * 100, 2) if p.actual_price else 0.0
        })
        
    return {
        "total_predictions": total,
        "overall_accuracy": overall_accuracy,
        "models": models_summary,
        "recent_predictions": recent_history
    }


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error: %s", exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})
