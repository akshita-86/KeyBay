"""FastAPI entrypoint for the KeyBay backend."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.db.seed import seed_database
from app.db.session import AsyncSessionLocal, Base, engine
from app.routers import mpi, ros, sor
from app.ws.manager import ws_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database schema and seed initial data on startup."""
    app.state.session_factory = AsyncSessionLocal
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as session:
        await seed_database(session)
    yield


def _mount_frontend(application: FastAPI) -> None:
    """Serve built React assets from frontend/dist when available (single-URL deploy)."""
    dist_dir = (Path(__file__).resolve().parents[2] / "frontend" / "dist").resolve()
    if not dist_dir.is_dir():
        return

    assets_dir = dist_dir / "assets"
    if assets_dir.is_dir():
        application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    index_file = dist_dir / "index.html"

    @application.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path.startswith(("api/", "ws/")) or full_path in {"api", "ws"}:
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (dist_dir / full_path).resolve()
        if full_path and candidate.is_relative_to(dist_dir) and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(index_file)


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application."""
    settings = get_settings()
    application = FastAPI(
        title="KeyBay — Tekion ARC Parts Safety Net",
        version="0.1.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(ros.router)
    application.include_router(mpi.router)
    application.include_router(sor.router)

    @application.websocket("/ws/sync")
    async def websocket_sync(
        websocket: WebSocket,
        role: str = Query(default="split"),
    ) -> None:
        """Keep all connected role screens synced in real time."""
        await ws_manager.connect(websocket, role=role)
        try:
            while True:
                # Keep socket alive; client pings or messages are echoed/ignored safely.
                await websocket.receive_text()
        except WebSocketDisconnect:
            ws_manager.disconnect(websocket)

    _mount_frontend(application)
    return application


app = create_app()
