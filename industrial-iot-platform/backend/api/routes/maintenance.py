"""
FastAPI routes for the Predictive Maintenance agent.
"""
from __future__ import annotations

import time
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.agents.predictive_maintenance_agent.agent import _analyze_single_machine
from backend.core.logging_config import logger
from backend.db.database import HealthAssessmentRecord, get_db
from backend.graph.pipeline import run_pipeline
from backend.memory.memory_manager import long_term_memory
from backend.models.schemas import (
    AgentGraphState,
    AnalysisRequest,
    AnalysisResponse,
    FullPipelineRequest,
    FullPipelineResponse,
)

router = APIRouter(prefix="/predictive-maintenance", tags=["Predictive Maintenance"])


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_machine(request: AnalysisRequest):
    """
    Analyze a single machine's health using the Predictive Maintenance agent.
    Does not require SCADA pre-processing — accepts telemetry directly.
    """
    start = time.monotonic()

    # Create a processed telemetry mock
    from backend.agents.scada_agent.agent import _normalize_machine
    processed = _normalize_machine(request.telemetry)

    assessment = await _analyze_single_machine(processed, session_id=str(datetime.utcnow().timestamp()))

    elapsed = round((time.monotonic() - start) * 1000, 1)
    return AnalysisResponse(assessment=assessment, processing_ms=elapsed)


@router.post("/report", response_model=FullPipelineResponse)
async def run_full_analysis(request: FullPipelineRequest):
    """
    Run the full SCADA + Predictive Maintenance pipeline.
    Returns plant state and health assessments for all machines.
    """
    start = time.monotonic()

    initial_state = AgentGraphState(
        plant_id=request.payload.plant_id,
        raw_telemetry=request.payload,
    )

    result = await run_pipeline(initial_state)

    if result.plant_state is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Pipeline failed: no plant state produced",
        )

    elapsed = round((time.monotonic() - start) * 1000, 1)
    return FullPipelineResponse(
        session_id=result.session_id,
        plant_state=result.plant_state,
        assessments=result.health_assessments,
        safety_decisions=result.safety_decisions,
        hitl_requests=result.hitl_requests,
        facility_load_plan=result.facility_load_plan,
        bess_schedule=result.bess_schedule,
        cfo_result=result.cfo_result,
        total_processing_ms=elapsed,
        errors=result.errors,
    )



@router.get("/history")
async def get_assessment_history(
    machine_id: str,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
):
    """Get historical health assessments for a machine from PostgreSQL."""
    result = await db.execute(
        select(HealthAssessmentRecord)
        .where(HealthAssessmentRecord.machine_id == machine_id)
        .order_by(desc(HealthAssessmentRecord.assessed_at))
        .limit(limit)
    )
    records = result.scalars().all()
    return [
        {
            "assessment_id": r.assessment_id,
            "assessed_at": r.assessed_at.isoformat(),
            "health_score": r.health_score,
            "risk_level": r.risk_level,
            "rul_days": r.rul_days,
            "maintenance_priority": r.maintenance_priority,
        }
        for r in records
    ]


@router.get("/health-trend")
async def get_health_trend(machine_id: str, limit: int = 100):
    """Get health score trend from Redis long-term memory."""
    trend = await long_term_memory.get_health_trend(machine_id, limit=limit)
    return {"machine_id": machine_id, "trend": trend}
