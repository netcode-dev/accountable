import os
from pathlib import Path

import uvicorn

reload = os.environ.get("API_RELOAD", "1") == "1"

uvicorn.run(
    "app.main:app",
    host="127.0.0.1",
    port=int(os.environ.get("API_PORT", "8000")),
    reload=reload,
    reload_dirs=[str(Path(__file__).parent)] if reload else None,
)
