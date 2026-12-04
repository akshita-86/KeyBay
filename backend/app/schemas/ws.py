"""WebSocket event envelope schema."""

from datetime import datetime, timezone

from pydantic import BaseModel, Field


class WsEventEnvelope(BaseModel):
    """Standard JSON message pushed to all connected KeyBay screens."""

    event: str
    payload: dict
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
