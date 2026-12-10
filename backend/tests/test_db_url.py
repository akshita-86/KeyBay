"""Unit tests for Neon/Render database URL normalization."""

from app.db.session import normalize_database_url


def test_normalizes_neon_url_with_sslmode_and_channel_binding() -> None:
    raw = (
        "postgresql://user:pass@ep-cool.us-east-2.aws.neon.tech/neondb"
        "?sslmode=require&channel_binding=require"
    )
    url, connect_args = normalize_database_url(raw)

    assert url == "postgresql+asyncpg://user:pass@ep-cool.us-east-2.aws.neon.tech/neondb"
    assert connect_args == {"ssl": "require"}


def test_normalizes_render_postgres_scheme() -> None:
    raw = "postgres://keybay:secret@dpg-12345.oregon-postgres.render.com/keybay"
    url, connect_args = normalize_database_url(raw)

    assert url == "postgresql+asyncpg://keybay:secret@dpg-12345.oregon-postgres.render.com/keybay"
    assert connect_args == {}
