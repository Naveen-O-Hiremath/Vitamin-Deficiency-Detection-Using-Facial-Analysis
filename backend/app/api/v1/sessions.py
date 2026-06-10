import uuid

import qrcode
from fastapi import APIRouter, Depends, HTTPException, status
from io import BytesIO
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import AnalysisSession, User
from app.schemas import SessionCreate, SessionJoin, SessionJoinOut, SessionOut
from app.services.session_service import build_qr_payload, create_session, join_session
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.post("", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
async def create_analysis_session(
    payload: SessionCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await create_session(db, user.id, mode=payload.mode)
    qr = build_qr_payload(session.id, session.join_token)
    return SessionOut(
        id=session.id,
        status=session.status,
        mode=session.mode,
        expires_at=session.expires_at,
        created_at=session.created_at,
        qr_url=qr["web_url"],
        join_token=session.join_token,
    )


@router.get("/{session_id}", response_model=SessionOut)
async def get_session(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AnalysisSession).where(AnalysisSession.id == session_id, AnalysisSession.user_id == user.id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    qr = build_qr_payload(session.id, session.join_token)
    return SessionOut(
        id=session.id,
        status=session.status,
        mode=session.mode,
        expires_at=session.expires_at,
        created_at=session.created_at,
        qr_url=qr["web_url"],
        join_token=session.join_token,
    )


@router.get("/{session_id}/qr")
async def get_session_qr(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AnalysisSession).where(AnalysisSession.id == session_id, AnalysisSession.user_id == user.id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    payload = build_qr_payload(session.id, session.join_token)
    qr_data = payload["deep_link"]
    img = qrcode.make(qr_data)
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png")


@router.get("/{session_id}/qr-data")
async def get_qr_data(
    session_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AnalysisSession).where(AnalysisSession.id == session_id, AnalysisSession.user_id == user.id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return build_qr_payload(session.id, session.join_token)


@router.post("/{session_id}/join", response_model=SessionJoinOut)
async def join_analysis_session(
    session_id: uuid.UUID,
    payload: SessionJoin,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(AnalysisSession).where(AnalysisSession.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.join_token != payload.join_token:
        raise HTTPException(status_code=403, detail="Invalid join token")
    try:
        session = await join_session(db, session, payload.device_id)
    except ValueError as e:
        raise HTTPException(status_code=410, detail=str(e))
    settings = get_settings()
    ws_url = f"{settings.api_public_url.replace('http', 'ws')}/api/v1/ws/sessions/{session_id}"
    await ws_manager.broadcast(str(session_id), {"type": "device_joined", "data": {"device_id": payload.device_id}})
    return SessionJoinOut(session_id=session.id, ws_url=ws_url, status=session.status)
