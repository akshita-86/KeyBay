"""App settings loaded from backend/.env."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration for database, Gemini API, NHTSA vPIC, and CORS."""

    database_url: str = (
        "postgresql+asyncpg://keybay:keybay_dev_password@localhost:5432/keybay"
    )
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    nhtsa_base_url: str = "https://vpic.nhtsa.dot.gov/api/vehicles"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        """Split comma-separated CORS origins into a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return a single cached Settings instance."""
    return Settings()
