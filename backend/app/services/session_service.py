import secrets
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import AnalysisSession


def generate_join_token() -> str:
    return secrets.token_urlsafe(32)


async def create_session(
    db: AsyncSession,
    user_id: uuid.UUID,
    mode: str = "photo",
) -> AnalysisSession:
    settings = get_settings()
    session = AnalysisSession(
        user_id=user_id,
        status="pending",
        join_token=generate_join_token(),
        mode=mode,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=settings.session_expire_minutes),
    )
    db.add(session)
    await db.flush()
    await db.refresh(session)
    return session


def build_qr_payload(session_id: uuid.UUID, join_token: str) -> dict:
    settings = get_settings()
    api_host = settings.api_public_url.rstrip("/")
    web_host = settings.web_public_url.rstrip("/")
    return {
        "session_id": str(session_id),
        "join_token": join_token,
        "deep_link": f"vdd://join?session={session_id}&token={join_token}&host={api_host.replace('http://', '').replace('https://', '')}",
        "web_url": f"{web_host}/mobile-join?session={session_id}&token={join_token}",
        "api_url": api_host,
        "ws_url": f"{api_host.replace('http', 'ws')}/api/v1/ws/sessions/{session_id}",
    }


async def join_session(
    db: AsyncSession,
    session: AnalysisSession,
    device_id: str,
) -> AnalysisSession:
    if session.expires_at < datetime.now(timezone.utc):
        session.status = "expired"
        await db.flush()
        raise ValueError("Session expired")
    session.status = "paired"
    session.mobile_device_id = device_id
    await db.flush()
    await db.refresh(session)
    return session
