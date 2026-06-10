import json
import logging
from typing import Any

import redis.asyncio as aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis: aioredis.Redis | None = None


async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        settings = get_settings()
        _redis = aioredis.from_url(settings.redis_url, decode_responses=True)
    return _redis


class SessionConnectionManager:
    """Manages WebSocket connections per analysis session."""

    def __init__(self) -> None:
        self.active: dict[str, list[Any]] = {}

    async def connect(self, session_id: str, websocket: Any, client_type: str = "web") -> None:
        await websocket.accept()
        key = f"{session_id}:{client_type}"
        if session_id not in self.active:
            self.active[session_id] = []
        self.active[session_id].append({"ws": websocket, "type": client_type})
        logger.info("WS connected session=%s type=%s", session_id, client_type)

    def disconnect(self, session_id: str, websocket: Any) -> None:
        if session_id in self.active:
            self.active[session_id] = [c for c in self.active[session_id] if c["ws"] != websocket]
            if not self.active[session_id]:
                del self.active[session_id]

    async def broadcast(self, session_id: str, message: dict) -> None:
        if session_id not in self.active:
            return
        dead = []
        for conn in self.active[session_id]:
            try:
                await conn["ws"].send_json(message)
            except Exception:
                dead.append(conn["ws"])
        for ws in dead:
            self.disconnect(session_id, ws)

        try:
            redis = await get_redis()
            await redis.publish(f"session:{session_id}", json.dumps(message))
        except Exception as e:
            logger.warning("Redis publish failed: %s", e)


ws_manager = SessionConnectionManager()
