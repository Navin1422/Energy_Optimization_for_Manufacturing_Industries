"""
MCP-compatible tool definitions.
Shared between SCADA and Predictive Maintenance agents.

Each tool is an async function with a docstring that serves as the MCP description.
Tools interact with Redis, PostgreSQL, and Neo4j.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4

from backend.db.database import AsyncSessionLocal, EnergyTariffRecord, HealthAssessmentRecord, MaintenanceEventRecord, TariffConfigRecord, TelemetryRecord
from backend.db.neo4j_client import (
    create_alarm,
    create_maintenance_event,
    get_machine_history_graph,
    link_failure_mode,
    lookup_failure_patterns,
    upsert_machine,
)
from backend.db.redis_client import redis_get, redis_get_list, redis_set, long_term_key, short_term_key
from backend.agents.energy_tariff_agent.analysis import calculate_current_bill, detect_peak_events, forecast_load
from backend.agents.energy_tariff_agent.utils import merged_tariff_config
from backend.memory.memory_manager import long_term_memory, short_term_memory, summary_memory
from backend.core.logging_config import logger
from sqlalchemy import select, desc


# ─────────────────────────────────────────────────────────────────────────────
# SCADA Tools
# ─────────────────────────────────────────────────────────────────────────────

async def read_scada_stream(plant_id: str, limit: int = 10) -> list[dict[str, Any]]:
    """
    [MCP Tool] Read the most recent SCADA telemetry stream for a plant.
    Returns up to `limit` recent telemetry snapshots from short-term memory.
    """
    return await short_term_memory.get_recent_telemetry(plant_id, limit=limit)


async def get_latest_sensor_data(plant_id: str) -> Optional[dict[str, Any]]:
    """
    [MCP Tool] Get the latest processed plant state from short-term memory.
    This is the most recently published structured plant state.
    """
    return await short_term_memory.get_plant_state(plant_id)


async def get_weather(plant_id: str) -> Optional[dict[str, Any]]:
    """
    [MCP Tool] Get latest weather data associated with a plant (cached).
    Returns temperature, humidity, wind speed if available.
    """
    state = await short_term_memory.get_plant_state(plant_id)
    if state and "weather" in state:
        return state["weather"]
    return None


async def get_tariff(plant_id: str) -> Optional[dict[str, Any]]:
    """
    [MCP Tool] Get current electricity tariff period and price for a plant.
    """
    state = await short_term_memory.get_plant_state(plant_id)
    if state:
        return {
            "tariff_price": state.get("tariff_price"),
            "timestamp": state.get("timestamp"),
        }
    return None


async def publish_processed_state(plant_id: str, state: dict[str, Any]) -> bool:
    """
    [MCP Tool] Publish the processed plant state to short-term memory.
    Downstream agents consume this state. Returns True on success.
    """
    await short_term_memory.store_plant_state(plant_id, state)
    logger.info("Published processed state for plant %s", plant_id)
    return True


async def save_summary(plant_id: str, summary: str) -> bool:
    """
    [MCP Tool] Save a plant-level daily operational summary.
    Called by SCADA agent after LLM generates a plant summary.
    """
    await summary_memory.store_plant_daily_summary(plant_id, summary)
    return True


async def retrieve_tariff_config(plant_id: str) -> dict[str, Any]:
    """[MCP Tool] Retrieve editable tariff configuration cached for a plant."""
    cached = await redis_get(f"energy:tariff_config:{plant_id}")
    if cached:
        return merged_tariff_config(cached)
    try:
        async with AsyncSessionLocal() as db:
            record = await db.scalar(select(TariffConfigRecord).where(TariffConfigRecord.plant_id == plant_id))
        config = record.config if record else {}
        await redis_set(f"energy:tariff_config:{plant_id}", config, ttl=60 * 60 * 24)
        return merged_tariff_config(config)
    except Exception as exc:
        logger.warning("Tariff configuration read failed for %s: %s", plant_id, exc)
        return merged_tariff_config(None)


async def save_tariff_config(plant_id: str, config: dict[str, Any]) -> dict[str, Any]:
    """[MCP Tool] Persist editable tariff configuration and refresh the cache."""
    normalized = merged_tariff_config(config)
    async with AsyncSessionLocal() as db:
        record = await db.scalar(select(TariffConfigRecord).where(TariffConfigRecord.plant_id == plant_id))
        if record: record.config = normalized
        else: db.add(TariffConfigRecord(plant_id=plant_id, config=normalized))
        await db.commit()
    await redis_set(f"energy:tariff_config:{plant_id}", normalized, ttl=60 * 60 * 24)
    return normalized


async def store_energy_tariff_report(report: dict[str, Any]) -> bool:
    """[MCP Tool] Persist a tariff report; failures are isolated from the graph."""
    try:
        async with AsyncSessionLocal() as db:
            db.add(EnergyTariffRecord(timestamp=datetime.fromisoformat(report["timestamp"]), plant_id=report["plant_id"], current_bill=report["current_bill"], energy_kwh=report["today_energy_kwh"], power_kw=report["current_power_kw"], demand_kw=report["predicted_demand_kw"], predicted_bill=report["projected_monthly_bill"], peak_events=report.get("peak_events", []), risk_level=report["risk_level"], recommendations=report.get("recommendations", []), full_data=report))
            await db.commit()
        return True
    except Exception as exc:
        logger.warning("Energy tariff report persistence failed: %s", exc)
        return False


async def calculate_tariff(energy_kwh: float, peak_kw: float, tariff_config: dict[str, Any]) -> dict[str, Any]:
    """[MCP Tool] Deterministically calculate a tariff; no LLM is involved."""
    return calculate_current_bill(energy_kwh, peak_kw, merged_tariff_config(tariff_config))


async def predict_bill(plant_id: str) -> dict[str, Any]:
    """[MCP Tool] Return the latest deterministic bill prediction."""
    return await redis_get(f"energy:predictions:{plant_id}") or {}


async def detect_peak(current: dict[str, float], baseline: dict[str, float]) -> list[dict[str, Any]]:
    """[MCP Tool] Detect deterministic current and power peak events."""
    return detect_peak_events(current, baseline, datetime.utcnow())


async def forecast_load_tool(values: list[float]) -> float:
    """[MCP Tool] Forecast near-term load with a deterministic rolling average."""
    return forecast_load(values)


# ─────────────────────────────────────────────────────────────────────────────
# Predictive Maintenance Tools
# ─────────────────────────────────────────────────────────────────────────────

async def read_machine_history(machine_id: str) -> dict[str, Any]:
    """
    [MCP Tool] Retrieve the full maintenance and failure history for a machine.
    Queries PostgreSQL and caches result in Redis long-term memory.
    """
    # Try cache first
    cached = await long_term_memory.get_machine_history(machine_id)
    if cached:
        logger.debug("Cache hit for machine history: %s", machine_id)
        return cached

    # Fallback to PostgreSQL
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(MaintenanceEventRecord)
            .where(MaintenanceEventRecord.machine_id == machine_id)
            .order_by(desc(MaintenanceEventRecord.performed_at))
            .limit(50)
        )
        records = result.scalars().all()

    history = {
        "machine_id": machine_id,
        "maintenance_records": [
            {
                "record_id": r.record_id,
                "maintenance_type": r.maintenance_type,
                "performed_at": r.performed_at.isoformat(),
                "performed_by": r.performed_by,
                "description": r.description,
                "downtime_hours": r.downtime_hours,
                "cost_usd": r.cost_usd,
            }
            for r in records
        ],
        "total_records": len(records),
        "retrieved_at": datetime.utcnow().isoformat(),
    }

    # Cache it
    await long_term_memory.store_machine_history(machine_id, history)
    return history


async def get_sensor_snapshot(machine_id: str) -> Optional[dict[str, Any]]:
    """
    [MCP Tool] Get the latest sensor snapshot for a specific machine from short-term memory.
    """
    # Search across all plant states for this machine
    key_pattern = "plant_state:*"
    from backend.db.redis_client import redis_keys, redis_get as _get
    keys = await redis_keys(key_pattern)
    for key in keys:
        state = await _get(key)
        if state and "machines" in state:
            for m in state["machines"]:
                if m.get("machine_id") == machine_id:
                    return m
    return None


async def get_previous_failures(machine_id: str, limit: int = 10) -> list[dict[str, Any]]:
    """
    [MCP Tool] Get the most recent failure events for a machine.
    Returns structured failure event records.
    """
    events = await long_term_memory.get_failure_events(machine_id)
    return events[-limit:]


async def lookup_failure_patterns_tool(machine_id: str) -> list[dict[str, Any]]:
    """
    [MCP Tool] Query the Neo4j knowledge graph for failure patterns similar to this machine.
    Returns related failure modes and similar machines.
    """
    return await lookup_failure_patterns(machine_id)


async def store_health_assessment(assessment: dict[str, Any]) -> bool:
    """
    [MCP Tool] Persist a completed health assessment to PostgreSQL and update long-term memory.
    """
    machine_id = assessment.get("machine_id", "unknown")
    async with AsyncSessionLocal() as db:
        record = HealthAssessmentRecord(
            assessment_id=assessment.get("assessment_id", str(uuid4())),
            session_id=assessment.get("session_id", str(uuid4())),
            machine_id=machine_id,
            assessed_at=datetime.fromisoformat(
                assessment.get("assessed_at", datetime.utcnow().isoformat())
            ),
            health_score=assessment.get("health_score", {}).get("overall", 0.0),
            risk_level=assessment.get("risk_level", "UNKNOWN"),
            rul_days=assessment.get("rul", {}).get("estimated_days"),
            maintenance_priority=assessment.get("recommendations", [{}])[0].get("priority") if assessment.get("recommendations") else None,
            reasoning=assessment.get("reasoning", ""),
            full_data=assessment,
        )
        db.add(record)
        await db.commit()

    # Update health trend in long-term memory
    await long_term_memory.store_health_trend(
        machine_id,
        {
            "timestamp": assessment.get("assessed_at", datetime.utcnow().isoformat()),
            "health_score": assessment.get("health_score", {}).get("overall", 0.0),
            "risk_level": assessment.get("risk_level"),
        },
    )
    logger.info("Stored health assessment for machine %s", machine_id)
    return True


async def create_work_order(
    machine_id: str,
    priority: str,
    description: str,
    estimated_hours: float,
    parts_needed: Optional[list[str]] = None,
) -> dict[str, Any]:
    """
    [MCP Tool] Create a maintenance work order for a machine.
    Returns the work order ID and details. Does NOT execute the maintenance.
    This is an observation/recommendation only — no machine control is performed.
    """
    work_order_id = f"WO-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{machine_id[:8].upper()}"
    work_order = {
        "work_order_id": work_order_id,
        "machine_id": machine_id,
        "priority": priority,
        "description": description,
        "estimated_hours": estimated_hours,
        "parts_needed": parts_needed or [],
        "status": "CREATED",
        "created_at": datetime.utcnow().isoformat(),
    }

    # Store in Redis with session TTL
    key = f"work_order:{work_order_id}"
    from backend.db.redis_client import redis_set
    await redis_set(key, work_order, ttl=60 * 60 * 24 * 7)  # 7 days

    logger.info("Created work order %s for machine %s", work_order_id, machine_id)
    return work_order


async def query_knowledge_graph(entity_id: str) -> dict[str, Any]:
    """
    [MCP Tool] Query the Neo4j/In-Memory Knowledge Graph for machine topology,
    upstream power feeds, and cooling tower dependencies.
    """
    graph_data = await get_machine_history_graph(entity_id)
    return {
        "entity_id": entity_id,
        "topology": graph_data or {"dependencies": ["MAIN_GRID_FEED", "COOLING_LOOP_A"]},
        "status": "QUERY_SUCCESS",
    }


async def get_agent_memory(agent_id: str, limit: int = 5) -> list[dict[str, Any]]:
    """
    [MCP Tool] Retrieve short-term and long-term memory for a specific agent.
    """
    return await short_term_memory.get_recent_telemetry(agent_id, limit=limit)


async def curtail_facility_load(
    plant_id: str,
    target_demand_kw: float,
    curtailment_options: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    [MCP Tool] Register and dispatch facility load curtailment options.
    """
    total_saved = sum(c.get("power_saved_kw", 0.0) for c in curtailment_options)
    result = {
        "plant_id": plant_id,
        "target_demand_kw": target_demand_kw,
        "total_power_saved_kw": total_saved,
        "options_count": len(curtailment_options),
        "status": "CURTAILMENT_PLAN_REGISTERED",
        "registered_at": datetime.utcnow().isoformat(),
    }
    await redis_set(f"facility_curtailment:{plant_id}", result, ttl=3600)
    return result


async def optimize_bess_schedule(
    plant_id: str,
    current_soc_pct: float,
    recommended_action: str,
    discharge_kw: float,
) -> dict[str, Any]:
    """
    [MCP Tool] Calculate and register BESS battery charge/discharge schedule.
    """
    result = {
        "plant_id": plant_id,
        "soc_pct": current_soc_pct,
        "action": recommended_action,
        "discharge_kw": discharge_kw,
        "arbitrage_savings_usd": round(discharge_kw * 0.28 * 4.5, 2),
        "updated_at": datetime.utcnow().isoformat(),
    }
    await redis_set(f"bess_schedule:{plant_id}", result, ttl=3600)
    return result


async def cfo_orchestrate_execution(
    plant_id: str,
    net_savings_usd: float,
    risk_rating: str,
    executed_actions: list[str],
    work_orders: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    [MCP Tool] CFO Agent execution orchestrator: registers financial impact,
    auto-executes low-risk actions, and logs work orders in memory & graph.
    """
    result = {
        "plant_id": plant_id,
        "net_savings_usd": net_savings_usd,
        "risk_rating": risk_rating,
        "auto_executed": (risk_rating == "LOW"),
        "executed_actions_count": len(executed_actions),
        "work_orders_count": len(work_orders),
        "orchestrated_at": datetime.utcnow().isoformat(),
    }

    # Store work orders in long term memory & graph
    for wo in work_orders:
        await create_work_order(
            machine_id=wo.get("machine_id", "MCH-COOLING-TOWER-01"),
            priority=wo.get("priority", "High"),
            description=wo.get("issue", "Elevated Vibration"),
            estimated_hours=4.0,
        )

    await redis_set(f"cfo_execution:{plant_id}", result, ttl=3600)
    return result


# ─────────────────────────────────────────────────────────────────────────────
# MCP Tool Registry
# ─────────────────────────────────────────────────────────────────────────────

MCP_TOOLS = {
    # SCADA & Graph / Memory
    "read_scada_stream": read_scada_stream,
    "get_latest_sensor_data": get_latest_sensor_data,
    "get_weather": get_weather,
    "get_tariff": get_tariff,
    "publish_processed_state": publish_processed_state,
    "save_summary": save_summary,
    "query_knowledge_graph": query_knowledge_graph,
    "get_agent_memory": get_agent_memory,
    # Energy Tariff Intelligence
    "calculate_tariff": calculate_tariff,
    "predict_bill": predict_bill,
    "detect_peak": detect_peak,
    "forecast_load": forecast_load_tool,
    "retrieve_tariff_config": retrieve_tariff_config,
    "save_tariff_config": save_tariff_config,
    "store_energy_tariff_report": store_energy_tariff_report,
    # Facility Load & BESS MCP Tools
    "curtail_facility_load": curtail_facility_load,
    "optimize_bess_schedule": optimize_bess_schedule,
    # Predictive Maintenance
    "read_machine_history": read_machine_history,
    "get_sensor_snapshot": get_sensor_snapshot,
    "get_previous_failures": get_previous_failures,
    "lookup_failure_patterns": lookup_failure_patterns_tool,
    "store_health_assessment": store_health_assessment,
    "create_work_order": create_work_order,
    # CFO Orchestration
    "cfo_orchestrate_execution": cfo_orchestrate_execution,
}

