"""API entrypoint: run with `uvicorn main:app` from the `saas/api` directory."""

import os

from dotenv import load_dotenv

_api_dir = os.path.dirname(os.path.abspath(__file__))
_env_path = os.path.join(_api_dir, "..", ".env")
load_dotenv(_env_path, override=True)

from app.main import create_app

app = create_app()

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)