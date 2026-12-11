from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from .db import database_path, make_engine, upgrade
from .routes import activities, contacts, dashboard, deals, organizations
from .seed import seed


def create_app(path: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        database = path or database_path()
        # Sample data goes into a new database only, never an emptied one
        is_new = not database.exists()
        app.state.engine = make_engine(database)
        upgrade(app.state.engine)
        if is_new:
            seed(app.state.engine)
        yield
        app.state.engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    # Refuses other host names, so a website cannot reach the data by rebinding its domain
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
    api = APIRouter(prefix="/api")

    @api.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    for module in (organizations, contacts, deals, activities, dashboard):
        api.include_router(module.router)
    app.include_router(api)
    return app


app = create_app()
