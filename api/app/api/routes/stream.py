"""Streaming text routes for the Next.js client."""

import json
from typing import Annotated

from clerk_backend_api import Clerk

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from fastapi_clerk_auth import HTTPAuthorizationCredentials  # type: ignore
from openai import OpenAI
from dotenv import load_dotenv
import os

from sqlalchemy.orm import Session
from app.db.session import get_db_session
from app.db.usage import consume_daily_request

load_dotenv(override=True)




from app.core.config import Settings
from app.deps import clerk_bearer, get_openai_client, get_settings
from app.services import llm_service

router = APIRouter(tags=["stream"])



def get_user_plan(subscription):
    """Safely extract plan information from Clerk subscription"""
    if not subscription or not subscription.subscription_items:
        return {
            "plan_slug": "free",
            "plan_name": "Free",
            "is_active": False,
            "is_trialing": False,
            "status": "none"
        }

    # Get the first (and usually only) subscription item
    item = subscription.subscription_items[0]
    plan_obj = getattr(item, 'plan', None)

    if not plan_obj:
        return {
            "plan_slug": "free",
            "plan_name": "Free",
            "is_active": False,
            "is_trialing": False,
            "status": "none"
        }

    status = getattr(subscription, 'status', 'inactive').lower()

    return {
        "plan_slug": getattr(plan_obj, 'slug', 'free'),          # e.g. "gold_subscription"
        "plan_name": getattr(plan_obj, 'name', 'Free'),          # e.g. "Gold"
        "is_active": status in ["active", "trialing"],
        "is_trialing": status == "trialing",
        "status": status,
        "period_end": getattr(subscription, 'period_end', None),
    }


@router.get("/api")
def stream_business_idea(
    _credentials: Annotated[HTTPAuthorizationCredentials, Depends(clerk_bearer)],
    db: Annotated[Session, Depends(get_db_session)],
    client: Annotated[OpenAI, Depends(get_openai_client)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> StreamingResponse:
    """Stream a generated business idea as Server-Sent Events for fetchEventSource."""
    user_id = _credentials.decoded.get("sub")
    clerk = Clerk(bearer_auth=os.getenv("CLERK_SECRET_KEY"))
    subscription = clerk.users.get_billing_subscription(user_id=user_id)
    plan = get_user_plan(subscription)
    subscription_plan = plan.get("plan_slug")
    if subscription_plan != "gold_subscription":
        if not consume_daily_request(db, user_id, daily_limit=1):
            raise HTTPException(
                status_code=429,
                detail={
                    "code": "daily_limit_exceeded",
                    "title": "You've reached today's limit",
                    "message": (
                        "Your current plan includes a limited number of idea generations "
                        "per day. You've used them all for today."
                    ),
                    "upgrade_prompt": (
                        "Upgrade to Gold (or another paid plan) for higher or unlimited "
                        "daily access and full features. Use Manage account in your profile "
                        "to change your plan, or open Pricing from the app home."
                    ),
                },
            )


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