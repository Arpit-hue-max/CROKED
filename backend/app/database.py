import threading
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

db_url = settings.database_url.strip().strip("'\"")
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql://", 1)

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
