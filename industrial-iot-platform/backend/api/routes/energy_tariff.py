from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from backend.agents.energy_tariff_agent.agent import energy_tariff_agent_node
from backend.agents.scada_agent.agent import scada_agent_node
from backend.db.database import EnergyTariffRecord, get_db
from backend.db.redis_client import redis_get, redis_get_list
from backend.models.schemas import AgentGraphState, EnergyTariffReport, TelemetryProcessRequest
from backend.agents.energy_tariff_agent.models import TariffConfig
from backend.mcp_tools.tools import retrieve_tariff_config, save_tariff_config
router = APIRouter(prefix="/energy-tariff", tags=["Energy Tariff Intelligence"])
@router.post("/analyze", response_model=EnergyTariffReport)
async def analyze(request: TelemetryProcessRequest, db: AsyncSession = Depends(get_db)):
    state = await scada_agent_node(AgentGraphState(plant_id=request.payload.plant_id, raw_telemetry=request.payload)); state = await energy_tariff_agent_node(state)
    if not state.energy_tariff_report: raise HTTPException(500, "Energy tariff analysis failed")
    return state.energy_tariff_report
@router.get("/config", response_model=TariffConfig)
async def get_config(plant_id: str):
    return await retrieve_tariff_config(plant_id)
@router.put("/config", response_model=TariffConfig)
async def update_config(plant_id: str, config: TariffConfig):
    return await save_tariff_config(plant_id, config.model_dump())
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
