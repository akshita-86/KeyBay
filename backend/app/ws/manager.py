"""WebSocket ConnectionManager broadcasting live events to all 3 dealership roles."""

from fastapi import WebSocket

from app.schemas.ws import WsEventEnvelope


class ConnectionManager:
    """Tracks connected WebSocket clients and broadcasts JSON events safely."""

    def __init__(self) -> None:
        self._connections: list[tuple[WebSocket, str]] = []

    async def connect(self, websocket: WebSocket, role: str = "split") -> None:
        """Accept a WebSocket connection and register its screen role."""
        await websocket.accept()
        self._connections.append((websocket, role))

    def disconnect(self, websocket: WebSocket) -> None:
        """Remove a WebSocket connection when closed."""
        self._connections = [
            (ws, role) for ws, role in self._connections if ws is not websocket
        ]

    async def broadcast(self, event: str, payload: dict) -> None:
        """Broadcast a typed event envelope to every connected client."""
        message = WsEventEnvelope(event=event, payload=payload).model_dump(mode="json")
        dead_sockets: list[WebSocket] = []

        for ws, _role in list(self._connections):
            try:
                await ws.send_json(message)
            except Exception:
                dead_sockets.append(ws)

        for ws in dead_sockets:
            self.disconnect(ws)


ws_manager = ConnectionManager()
