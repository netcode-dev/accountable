import os
import sys
from pathlib import Path

import uvicorn

from .config import load_env_file

load_env_file()

# A started app, unlike a development one, does not watch its source
reload = os.environ.get("API_RELOAD", "1") == "1" and "--no-reload" not in sys.argv

uvicorn.run(
    "app.main:app",
    host=os.environ.get("API_HOST", "127.0.0.1"),
    port=int(os.environ.get("API_PORT") or os.environ.get("PORT") or "8000"),
    reload=reload,
    reload_dirs=[str(Path(__file__).parent)] if reload else None,
)
