from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from threading import Thread

from fastapi import FastAPI, Request
from fastapi import HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .api.routes import router
from .config import get_settings
from .db import models as _models  # noqa: F401  (registers the tables)
from .db.database import init_database
from .services.metadata import metadata_service
from .services.model_registry import model_registry
from .services.reference import get_reference
from .services.session import ensure_session_id

logger = logging.getLogger(__name__)
DEFAULT_FORMAT = "IPL"


def warm_default_format() -> None:
    """Load what the first page needs, so the first visitor does not wait for it."""
    try:
        model_registry.get_model(DEFAULT_FORMAT)
        get_reference(DEFAULT_FORMAT)
    except Exception:
        logger.exception("Could not preload the %s model; it will load on first use.", DEFAULT_FORMAT)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database()
    metadata_service.load()
    Thread(target=warm_default_format, daemon=True).start()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Cricket Score Predictor API",
        version="1.0.0",
        lifespan=lifespan,
    )
    app.state.settings = settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.allowed_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def session_cookie_middleware(request: Request, call_next):
        session_id, needs_cookie = ensure_session_id(request)
        request.state.session_id = session_id
        response = await call_next(request)
        if needs_cookie:
            response.set_cookie(
                key=settings.session_cookie_name,
                value=session_id,
                httponly=True,
                samesite="lax",
                secure=settings.session_cookie_secure,
                max_age=60 * 60 * 24 * 365,
            )
        return response

    app.include_router(router)

    if settings.frontend_assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=settings.frontend_assets_dir), name="frontend-assets")

    index_file = settings.frontend_dist / "index.html"

    @app.get("/", include_in_schema=False)
    async def serve_root():
        if index_file.exists():
            return FileResponse(index_file)
        return {"message": "Frontend build not found. Run `npm run build` inside frontend/."}

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
        candidate = (settings.frontend_dist / full_path).resolve()
        # Encoded "../" reaches this handler, so never serve anything outside the build.
        if candidate.is_relative_to(settings.frontend_dist) and candidate.is_file():
            return FileResponse(candidate)
        if index_file.exists():
            return FileResponse(index_file)
        return {"message": "Frontend build not found. Run `npm run build` inside frontend/."}

    return app


app = create_app()
