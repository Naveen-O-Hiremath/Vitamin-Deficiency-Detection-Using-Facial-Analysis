from fastapi import APIRouter

from app.api.v1 import analysis, auth, reports, sessions, websocket

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(sessions.router)
api_router.include_router(analysis.router)
api_router.include_router(reports.router)
api_router.include_router(websocket.router)
