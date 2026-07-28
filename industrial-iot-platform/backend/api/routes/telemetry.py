"""
FastAPI routes for the SCADA & Telemetry endpoints.
"""
from __future__ import annotations

import time
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db.database import get_db, TelemetryRecord, PlantStateRecord
from backend.memory.memory_manager import short_term_memory
from backend.models.schemas import (
    TelemetryProcessRequest,
    TelemetryProcessResponse,
)
from backend.agents.scada_agent.agent import scada_agent_node
from backend.models.schemas import AgentGraphState, RawTelemetryPayload
from backend.core.logging_config import logger
from sqlalchemy import select, desc

router = APIRouter(prefix="/telemetry", tags=["SCADA Telemetry"])


@router.post("/process", response_model=TelemetryProcessResponse)
async def process_telemetry(
    request: TelemetryProcessRequest,
    db: AsyncSession = Depends(get_db),
):
    """Process raw telemetry through the SCADA agent only (no PM analysis)."""
    start = time.monotonic()

    # Build minimal graph state for SCADA-only run
    state = AgentGraphState(
        plant_id=request.payload.plant_id,
        raw_telemetry=request.payload,
    )

    result_state = await scada_agent_node(state)

    if result_state.plant_state is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="SCADA agent failed to produce plant state",
        )

    # Persist to PostgreSQL
    ps = result_state.plant_state
    record = PlantStateRecord(
        session_id=str(ps.session_id),
        plant_id=ps.plant_id,
        timestamp=ps.timestamp,
        total_power_kw=ps.total_power_kw,
        demand_spike=1 if ps.demand_spike_detected else 0,
        anomaly_count=len(ps.anomalies),
        operational_summary=ps.operational_summary,
        full_data=ps.model_dump(mode="json"),
    )
    db.add(record)

    elapsed = round((time.monotonic() - start) * 1000, 1)
    return TelemetryProcessResponse(
        session_id=ps.session_id,
        plant_state=ps,
        processing_ms=elapsed,
    )


@router.post("/summarize")
async def summarize_telemetry(
    request: TelemetryProcessRequest,
):
    """Generate an LLM summary of the current plant state."""
    state = AgentGraphState(
        plant_id=request.payload.plant_id,
        raw_telemetry=request.payload,
    )
    result = await scada_agent_node(state)
    return {
        "summary": result.scada_llm_summary,
        "plant_id": request.payload.plant_id,
        "timestamp": datetime.utcnow().isoformat(),
    }


@router.get("/latest")
async def get_latest_telemetry(plant_id: str):
    """Get the latest processed plant state from short-term memory."""
    state = await short_term_memory.get_plant_state(plant_id)
    if not state:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No telemetry data found for plant {plant_id}",
        )
    return state


@router.get("/history")
async def get_telemetry_history(
    plant_id: str,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
):
    """Get historical plant states from PostgreSQL."""
    result = await db.execute(
        select(PlantStateRecord)
        .where(PlantStateRecord.plant_id == plant_id)
        .order_by(desc(PlantStateRecord.timestamp))
        .limit(limit)
    )
    records = result.scalars().all()
    return [r.full_data for r in records if r.full_data]
