import importlib.util
import threading
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings


def _normalize_db_url(raw_url: str) -> str:
    url = raw_url.strip().strip("'\"")
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    elif url.startswith("postgres+psycopg://"):
        url = url.replace("postgres+psycopg://", "postgresql+psycopg://", 1)

    has_psycopg3 = importlib.util.find_spec("psycopg") is not None
    has_psycopg2 = importlib.util.find_spec("psycopg2") is not None

    if url.startswith("postgresql+psycopg://") and not has_psycopg3 and has_psycopg2:
        url = url.replace("postgresql+psycopg://", "postgresql+psycopg2://", 1)
    elif url.startswith("postgresql://") and not has_psycopg2 and has_psycopg3:
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)

    # Strip non-libpq Prisma query params (e.g., ?pgbouncer=true) if present
    if "pgbouncer=" in url:
        parsed = urlparse(url)
        filtered_qs = [(k, v) for k, v in parse_qsl(parsed.query) if k.lower() != "pgbouncer"]
        url = urlunparse(parsed._replace(query=urlencode(filtered_qs)))

    return url


db_url = _normalize_db_url(settings.database_url)

if db_url.startswith("sqlite"):
    engine = create_engine(
        db_url,
        connect_args={"check_same_thread": False},
    )
else:
    engine = create_engine(
        db_url,
        pool_pre_ping=True,
        pool_size=3,
        max_overflow=2,
        pool_recycle=300,
        connect_args={"connect_timeout": 5},
    )
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

_tables_lock = threading.Lock()
_tables_initialized = False


def ensure_tables_initialized() -> bool:
    """Ensure SQLAlchemy tables exist without blocking server boot indefinitely."""
    global _tables_initialized
    if _tables_initialized:
        return True
    with _tables_lock:
        if _tables_initialized:
            return True
        Base.metadata.create_all(bind=engine)
        _tables_initialized = True
        return True


def get_db():
    ensure_tables_initialized()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
