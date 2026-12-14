import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]

SETTINGS = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "TIME_ZONE")
ENV_FILE = "ACCOUNTABLE_ENV_FILE"


def load_env_file() -> None:
    """Read .env into the environment. Only the entry points call this."""
    path = os.environ.get(ENV_FILE) or ROOT / ".env"
    if path != "none":
        load_dotenv(path)


def setting(name: str) -> str | None:
    return os.environ.get(name) or None


def database_url() -> str | None:
    url = setting("DATABASE_URL")
    if url is None:
        return None
    # Supabase's connection strings name no driver
    scheme, _, rest = url.partition("://")
    return f"postgresql+psycopg://{rest}" if scheme in ("postgres", "postgresql") else url


def time_zone() -> str:
    return setting("TIME_ZONE") or "UTC"
