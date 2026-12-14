import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, HTTPException
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import FileResponse
from sqlalchemy import inspect

from .auth import TokenCheck
from .config import ROOT, setting
from .db import database_target, make_engine, organizations, upgrade
from .routes import activities, contacts, dashboard, deals, me, search
from .routes import organizations as organization_routes
from .routes.common import current_person
from .seed import seed

FRONTEND = ROOT / "frontend" / "dist"


def configured_token_check() -> TokenCheck | None:
    url = setting("SUPABASE_URL")
    return TokenCheck(url) if url else None


def allowed_hosts() -> list[str]:
    # Render names the service's own onrender.com address
    render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
    return ["127.0.0.1", "localhost", *([render_host] if render_host else [])]


def create_app(
    database: str | Path | None = None,
    token_check: TokenCheck | None = None,
    frontend: Path = FRONTEND,
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.token_check = token_check or configured_token_check()
        app.state.engine = make_engine(database or database_target())
        # Sample data goes into a new database only, never an emptied one
        is_new = not inspect(app.state.engine).has_table(organizations.name)
        upgrade(app.state.engine)
        if is_new:
            seed(app.state.engine)
        yield
        app.state.engine.dispose()

    app = FastAPI(
        title="Accountable", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None
    )
    # Refuses other host names, so a website cannot reach the data by rebinding its domain
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts())
    add_api(app)
    if frontend.is_dir():
        add_frontend(app, frontend.resolve())
    return app


def add_api(app: FastAPI) -> None:
    api = APIRouter(prefix="/api")

    @api.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    signed_in = [Depends(current_person)]
    for module in (organization_routes, contacts, deals, activities, dashboard, search, me):
        api.include_router(module.router, dependencies=signed_in)
    app.include_router(api)


def add_frontend(app: FastAPI, folder: Path) -> None:
    """Serve the built app, returning its page for any address that is not a file."""

    @app.get("/{path:path}", include_in_schema=False)
    def frontend_file(path: str):
        if path == "api" or path.startswith("api/"):
            raise HTTPException(404, "Not Found")
        file = (folder / path).resolve()
        inside = file.is_relative_to(folder) and file.is_file()
        return FileResponse(file if inside else folder / "index.html")


app = create_app()
