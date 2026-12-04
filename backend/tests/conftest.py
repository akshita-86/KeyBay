"""Pytest fixtures providing an isolated async test database and FastAPI client."""

from collections.abc import AsyncGenerator

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.db.seed import seed_database
from app.db.session import Base, get_db
from app.main import create_app


@pytest_asyncio.fixture()
async def test_session_factory(tmp_path):
    """Create a fresh SQLite async database seeded with KeyBay demo records."""
    db_file = tmp_path / "keybay_test.db"
    engine = create_async_engine(f"sqlite+aiosqlite:///{db_file}", echo=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as session:
        await seed_database(session)

    try:
        yield factory
    finally:
        await engine.dispose()


@pytest_asyncio.fixture()
async def client(test_session_factory) -> AsyncGenerator[AsyncClient, None]:
    """Yield an AsyncClient wired to the isolated test database."""
    app = create_app()
    app.state.session_factory = test_session_factory

    async def _override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with test_session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = _override_get_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as async_client:
        yield async_client
