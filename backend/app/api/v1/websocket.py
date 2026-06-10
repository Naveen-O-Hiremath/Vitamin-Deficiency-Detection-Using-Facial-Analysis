import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.ws_manager import ws_manager

logger = logging.getLogger(__name__)
router = APIRouter(tags=["websocket"])


@router.websocket("/ws/sessions/{session_id}")
async def session_websocket(websocket: WebSocket, session_id: str):
    client_type = websocket.query_params.get("client", "web")
    await ws_manager.connect(session_id, websocket, client_type)
    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type", "message")
            if msg_type == "ping":
                await websocket.send_json({"type": "pong", "data": {}})
            elif msg_type == "broadcast":
                await ws_manager.broadcast(session_id, data)
            else:
                await ws_manager.broadcast(session_id, data)
    except WebSocketDisconnect:
        ws_manager.disconnect(session_id, websocket)
    except Exception as e:
        logger.warning("WS error session=%s: %s", session_id, e)
        ws_manager.disconnect(session_id, websocket)
