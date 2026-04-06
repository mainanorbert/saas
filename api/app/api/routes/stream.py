"""Streaming text routes for the Next.js client."""

import json
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from fastapi_clerk_auth import HTTPAuthorizationCredentials  # type: ignore
from openai import OpenAI

from app.core.config import Settings
from app.deps import clerk_bearer, get_openai_client, get_settings
from app.services import llm_service

router = APIRouter(tags=["stream"])


@router.get("/api")
def stream_business_idea(
    _credentials: Annotated[HTTPAuthorizationCredentials, Depends(clerk_bearer)],
    client: Annotated[OpenAI, Depends(get_openai_client)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> StreamingResponse:
    """Stream a generated business idea as Server-Sent Events for fetchEventSource."""

    def generate():
        """Yield SSE frames with JSON-encoded text chunks."""
        for chunk in llm_service.iter_business_idea_stream(client, settings):
            if chunk:
                yield f"data: {json.dumps(chunk)}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )