"""
Safety Guard Agent REST API + WebSocket endpoints.

Routes:
  GET  /safety/pending           — list all pending HITL approval requests
  GET  /safety/decisions         — list all safety decisions from the latest run
  POST /safety/approve/{id}      — approve a HITL request
  POST /safety/reject/{id}       — reject a HITL request
  WS   /safety/ws                — real-time WebSocket feed for HITL popups
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from backend.agents.safety_guard_agent.agent import hitl_store, ws_connections
from backend.core.logging_config import logger
from backend.models.schemas import HITLApprovalRequest, HITLRequest

router = APIRouter(prefix="/safety", tags=["Safety Guard"])


# ─────────────────────────────────────────────────────────────────────────────
# REST Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@router.get("/pending", response_model=list[HITLRequest])
async def get_pending_hitl() -> list[HITLRequest]:
    """Return all HITL requests that are still PENDING."""
    return [r for r in hitl_store.values() if r.status == "PENDING"]


@router.get("/history", response_model=list[HITLRequest])
async def get_hitl_history() -> list[HITLRequest]:
    """Return all HITL requests (all statuses) sorted by creation time desc."""
    return sorted(hitl_store.values(), key=lambda r: r.created_at, reverse=True)


@router.post("/approve/{request_id}", response_model=HITLRequest)
async def approve_hitl(
    request_id: str,
    body: HITLApprovalRequest = HITLApprovalRequest(),
) -> HITLRequest:
    """Human operator approves a high-risk action."""
    req = hitl_store.get(request_id)
    if not req:
        raise HTTPException(status_code=404, detail=f"HITL request '{request_id}' not found.")
    if req.status != "PENDING":
        raise HTTPException(
            status_code=409,
            detail=f"HITL request already resolved with status '{req.status}'.",
        )
    req.status = "APPROVED"
    req.resolved_at = datetime.utcnow()
    req.resolved_by = body.approved_by
    logger.info(
        "HITL APPROVED | request_id=%s | machine=%s | by=%s",
        request_id, req.machine_id, body.approved_by,
    )
    await _broadcast_resolution(req)
    return req


@router.post("/reject/{request_id}", response_model=HITLRequest)
async def reject_hitl(
    request_id: str,
    body: HITLApprovalRequest = HITLApprovalRequest(),
) -> HITLRequest:
    """Human operator rejects a high-risk action."""
    req = hitl_store.get(request_id)
    if not req:
        raise HTTPException(status_code=404, detail=f"HITL request '{request_id}' not found.")
    if req.status != "PENDING":
        raise HTTPException(
            status_code=409,
            detail=f"HITL request already resolved with status '{req.status}'.",
        )
    req.status = "REJECTED"
    req.resolved_at = datetime.utcnow()
    req.resolved_by = body.approved_by
    logger.info(
        "HITL REJECTED | request_id=%s | machine=%s | by=%s",
        request_id, req.machine_id, body.approved_by,
    )
    await _broadcast_resolution(req)
    return req


@router.get("/stats", response_model=dict[str, Any])
async def get_safety_stats() -> dict[str, Any]:
    """Aggregate safety statistics."""
    all_reqs = list(hitl_store.values())
    return {
        "total_hitl_requests": len(all_reqs),
        "pending": sum(1 for r in all_reqs if r.status == "PENDING"),
        "approved": sum(1 for r in all_reqs if r.status == "APPROVED"),
        "rejected": sum(1 for r in all_reqs if r.status == "REJECTED"),
        "timed_out": sum(1 for r in all_reqs if r.status == "TIMED_OUT"),
        "active_ws_connections": len(ws_connections),
    }


# ─────────────────────────────────────────────────────────────────────────────
# WebSocket
# ─────────────────────────────────────────────────────────────────────────────

@router.websocket("/ws")
async def safety_websocket(websocket: WebSocket) -> None:
    """
    WebSocket endpoint for real-time HITL popup delivery.
    When the Safety Guard Agent creates a new HITL_REQUIRED verdict,
    a JSON message is pushed to all connected clients.

    Message schema:
      { "event": "hitl_request",   "data": HITLRequest }
      { "event": "hitl_resolved",  "data": HITLRequest }
    """
    await websocket.accept()
    ws_connections.add(websocket)
    logger.info("Safety WS | Client connected. Total=%d", len(ws_connections))
    try:
        # Send any currently pending HITL requests immediately on connect
        import json
        for req in hitl_store.values():
            if req.status == "PENDING":
                await websocket.send_text(json.dumps({
                    "event": "hitl_request",
                    "data": req.model_dump(mode="json"),
                }))
        # Keep alive — wait for disconnect
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_connections.discard(websocket)
        logger.info("Safety WS | Client disconnected. Total=%d", len(ws_connections))


# ─────────────────────────────────────────────────────────────────────────────
# Internal helpers
# ─────────────────────────────────────────────────────────────────────────────

async def _broadcast_resolution(req: HITLRequest) -> None:
    """Notify all WebSocket clients that a HITL request was resolved."""
    import json
    payload = json.dumps({
        "event": "hitl_resolved",
        "data": req.model_dump(mode="json"),
    })
    dead = set()
    for ws in ws_connections:
        try:
            await ws.send_text(payload)
        except Exception:
            dead.add(ws)
    ws_connections.difference_update(dead)
