from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.agents.energy_tariff_agent.agent import energy_tariff_agent_node
from backend.agents.scada_agent.agent import scada_agent_node
from backend.db.database import EnergyTariffRecord, get_db
from backend.db.redis_client import redis_get, redis_get_list
from backend.models.schemas import AgentGraphState, EnergyTariffReport, TelemetryProcessRequest
router = APIRouter(prefix="/energy-tariff", tags=["Energy Tariff Intelligence"])
@router.post("/analyze", response_model=EnergyTariffReport)
async def analyze(request: TelemetryProcessRequest, db: AsyncSession = Depends(get_db)):
    state = await scada_agent_node(AgentGraphState(plant_id=request.payload.plant_id, raw_telemetry=request.payload)); state = await energy_tariff_agent_node(state)
    if not state.energy_tariff_report: raise HTTPException(500, "Energy tariff analysis failed")
    report = state.energy_tariff_report; db.add(EnergyTariffRecord(timestamp=report.timestamp, plant_id=report.plant_id, current_bill=report.current_bill, energy_kwh=report.today_energy_kwh, power_kw=report.current_power_kw, demand_kw=report.predicted_demand_kw, predicted_bill=report.projected_monthly_bill, peak_events=report.peak_events, risk_level=report.risk_level.value, recommendations=report.recommendations, full_data=report.model_dump(mode="json"))); return report
@router.get("/live")
async def live(plant_id: str):
    report = await redis_get(f"energy:live:{plant_id}")
    if not report: raise HTTPException(404, "No live energy tariff data found")
    return report
@router.get("/history")
async def history(plant_id: str, limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(EnergyTariffRecord).where(EnergyTariffRecord.plant_id == plant_id).order_by(desc(EnergyTariffRecord.timestamp)).limit(limit)); return [r.full_data for r in result.scalars()]
@router.get("/predictions")
async def predictions(plant_id: str):
    return await redis_get(f"energy:predictions:{plant_id}") or {"plant_id": plant_id, "predictions": None}
