"""Async SQLAlchemy engine and session setup with Neon/Render URL normalization."""

from collections.abc import AsyncGenerator
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.config import get_settings


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM tables."""


def normalize_database_url(raw_url: str) -> tuple[str, dict]:
    """Convert standard postgres:// or Neon sslmode URLs into asyncpg-compatible format."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]

    connect_args: dict = {}
    parsed = urlparse(url)
    if parsed.query:
        query_params = parse_qs(parsed.query, keep_blank_values=True)
        ssl_modes = query_params.pop("sslmode", [])
        query_params.pop("channel_binding", None)
        if ssl_modes and ssl_modes[0] in {"require", "verify-ca", "verify-full"}:
            connect_args["ssl"] = "require"
        clean_query = urlencode(query_params, doseq=True)
        url = urlunparse(parsed._replace(query=clean_query))

    return url, connect_args


def build_engine(database_url: str | None = None) -> AsyncEngine:
    """Create an async database engine."""
    raw_url = database_url or get_settings().database_url
    url, connect_args = normalize_database_url(raw_url)
    return create_async_engine(
        url,
        echo=False,
        pool_pre_ping=True,
        connect_args=connect_args,
    )


engine = build_engine()
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield one async database session per FastAPI request."""
    async with AsyncSessionLocal() as session:
        yield session
