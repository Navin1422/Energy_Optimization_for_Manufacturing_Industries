"""
SCADA & Telemetry Interpretation Agent — LangGraph Node.

Responsibilities:
1. Validate and normalize incoming telemetry (deterministic Python)
2. Detect anomalies and demand spikes (deterministic Python)
3. Compute moving averages and load percentages (deterministic Python)
4. Store context in Redis short-term memory and Neo4j
5. Generate LLM operational summary (offline Qwen3 via MLX)
6. Publish structured PlantState to LangGraph pipeline
"""
from __future__ import annotations

import json
import time
from datetime import datetime
from typing import Any

from backend.agents.scada_agent.prompts import SCADA_SYSTEM_PROMPT, build_scada_user_prompt
from backend.core.analysis_engine import (
    aggregate_plant_power,
    detect_anomalies,
    detect_demand_spike,
    moving_average,
)
from backend.core.llm_client import call_llm, get_llm_client
from backend.core.logging_config import logger
from backend.db.neo4j_client import create_alarm, upsert_machine
from backend.memory.memory_manager import short_term_memory, summary_memory
from backend.models.schemas import (
    AgentGraphState,
    DetectedAnomaly,
    MachineTelemetry,
    PlantState,
    ProcessedMachineTelemetry,
    RiskLevel,
)
from backend.mcp_tools.tools import publish_processed_state, save_summary


def _normalize_machine(machine: MachineTelemetry) -> ProcessedMachineTelemetry:
    """Validate and normalize a single machine's telemetry."""
    # Clamp obviously invalid values
    temp = machine.temperature_c
    if temp is not None and (temp < -50 or temp > 500):
        temp = None

    vib = machine.vibration_mms
    if vib is not None and (vib < 0 or vib > 100):
        vib = None

    pressure = machine.pressure_bar
    if pressure is not None and (pressure < 0 or pressure > 500):
        pressure = None

    # Compute load percentage
    load_pct = None
    if machine.power_kw is not None and machine.current_a is not None and machine.voltage_v is not None:
        rated_power = machine.voltage_v * machine.current_a / 1000.0
        if rated_power > 0:
            load_pct = round(min(150.0, machine.power_kw / rated_power * 100.0), 1)

    # Detect anomalies for this machine
    anomalies = detect_anomalies(machine)

    return ProcessedMachineTelemetry(
        machine_id=machine.machine_id,
        machine_name=machine.machine_name,
        machine_type=machine.machine_type,
        location=machine.location,
        status=machine.status,
        timestamp=machine.timestamp,
        power_kw=machine.power_kw,
        voltage_v=machine.voltage_v,
        current_a=machine.current_a,
        temperature_c=temp,
        vibration_mms=vib,
        pressure_bar=pressure,
        rpm=machine.rpm,
        motor_current_a=machine.motor_current_a,
        bearing_temperature_c=machine.bearing_temperature_c,
        operating_hours=machine.operating_hours,
        load_pct=load_pct,
        is_overloaded=load_pct is not None and load_pct > 110.0,
        is_anomalous=len(anomalies) > 0,
        anomalies=anomalies,
    )


async def _update_neo4j(machines: list[ProcessedMachineTelemetry]) -> None:
    """Update Neo4j knowledge graph with current machine state."""
    for m in machines:
        try:
            await upsert_machine(
                m.machine_id,
                {
                    "machine_name": m.machine_name,
                    "machine_type": m.machine_type,
                    "location": m.location,
                    "status": m.status.value,
                    "last_seen": m.timestamp.isoformat(),
                    "is_anomalous": m.is_anomalous,
                },
            )
            # Create alarms in graph for each anomaly
            for idx, anomaly in enumerate(m.anomalies):
                alarm_id = f"{m.machine_id}_{anomaly.anomaly_type.value}_{int(anomaly.detected_at.timestamp())}"
                await create_alarm(
                    alarm_id,
                    m.machine_id,
                    {
                        "type": anomaly.anomaly_type.value,
                        "severity": anomaly.severity.value,
                        "value": anomaly.value,
                        "description": anomaly.description,
                    },
                )
        except Exception as e:
            logger.warning("Neo4j update failed for machine %s: %s", m.machine_id, e)


async def _generate_llm_summary(plant_state: PlantState) -> tuple[str, str]:
    """
    Call the offline LLM to generate operational summary and operator notes.
    Returns (operational_summary, operator_notes).
    """
    client = get_llm_client()

    # Build a minimal structured payload — DO NOT send raw telemetry to LLM
    summary_data = {
        "plant_id": plant_state.plant_id,
        "timestamp": plant_state.timestamp.isoformat(),
        "total_power_kw": plant_state.total_power_kw,
        "average_load_pct": plant_state.average_load_pct,
        "anomaly_count": len(plant_state.anomalies),
        "demand_spike": plant_state.demand_spike_detected,
        "demand_spike_magnitude_kw": plant_state.demand_spike_magnitude_kw,
        "top_consumers": plant_state.top_load_machines[:5],
        "tariff_price": plant_state.tariff_price,
        "battery_soc_pct": plant_state.battery_soc_pct,
        "anomalies": [
            {
                "machine_id": a.machine_id,
                "type": a.anomaly_type.value,
                "severity": a.severity.value,
                "description": a.description,
            }
            for a in plant_state.anomalies[:10]  # Limit to 10 most severe
        ],
    }

    user_prompt = build_scada_user_prompt(json.dumps(summary_data, indent=2))

    try:
        response_text = await call_llm(
            client,
            SCADA_SYSTEM_PROMPT,
            user_prompt,
            temperature=0.1,
        )
        from backend.core.llm_client import extract_json_from_text
        parsed = extract_json_from_text(response_text)
        return (
            parsed.get("operational_summary", "Plant state processed."),
            parsed.get("operator_notes", ""),
        )
    except Exception as e:
        logger.warning("SCADA LLM JSON parse warning: %s. Using fallback.", e)
        return (
            f"Plant {plant_state.plant_id}: {len(plant_state.anomalies)} anomalies detected. "
            f"Total load {plant_state.total_power_kw:.1f} kW. Demand spike: {plant_state.demand_spike_detected}.",
            "Review anomaly list. Monitor top consumers.",
        )


# ─────────────────────────────────────────────────────────────────────────────
# LangGraph Node
# ─────────────────────────────────────────────────────────────────────────────

async def scada_agent_node(state: AgentGraphState) -> AgentGraphState:
    """
    LangGraph node: SCADA & Telemetry Interpretation Agent.
    First node in the multi-agent pipeline.

    Consumes: state.raw_telemetry
    Produces: state.plant_state, state.scada_llm_summary
    """
    start_time = time.monotonic()
    logger.info(
        "SCADA Agent started | plant=%s | session=%s",
        state.plant_id,
        state.session_id,
    )

    if state.raw_telemetry is None:
        logger.error("SCADA Agent: no raw_telemetry in state")
        state.errors.append("SCADA Agent: missing raw_telemetry")
        return state

    payload = state.raw_telemetry

    # ── Step 1: Validate & Normalize (deterministic) ──────────────────────
    processed_machines: list[ProcessedMachineTelemetry] = []
    all_anomalies: list[DetectedAnomaly] = []

    for machine in payload.machines:
        pm = _normalize_machine(machine)
        processed_machines.append(pm)
        all_anomalies.extend(pm.anomalies)

    # ── Step 2: Plant-level aggregations ─────────────────────────────────
    power_agg = aggregate_plant_power(payload.machines)
    total_power = power_agg["total_kw"]
    top_machines = power_agg["top_consumers"]

    # Demand spike detection (compare against short-term baseline)
    recent_states = await short_term_memory.get_recent_telemetry(payload.plant_id, limit=5)
    baseline_kw = 0.0
    if recent_states:
        baseline_kw = sum(s.get("total_power_kw", 0.0) for s in recent_states) / len(recent_states)
    spike_detected, spike_magnitude = detect_demand_spike(total_power, baseline_kw)

    avg_load = power_agg["average_kw"] / max(total_power, 1.0) * 100 if total_power else 0.0

    # ── Step 3: Build PlantState ──────────────────────────────────────────
    plant_state = PlantState(
        session_id=payload.session_id,
        plant_id=payload.plant_id,
        timestamp=payload.timestamp,
        total_power_kw=total_power,
        peak_demand_kw=max((m.power_kw or 0.0) for m in payload.machines),
        average_load_pct=round(avg_load, 2),
        machines=processed_machines,
        anomalies=all_anomalies,
        demand_spike_detected=spike_detected,
        demand_spike_magnitude_kw=spike_magnitude if spike_detected else None,
        tariff_price=payload.tariff_price,
        battery_soc_pct=payload.battery_soc_pct,
        weather=payload.weather,
        top_load_machines=top_machines,
    )

    # ── Step 4: Store in short-term memory ───────────────────────────────
    await short_term_memory.store_telemetry(
        payload.plant_id,
        {"total_power_kw": total_power, "timestamp": payload.timestamp.isoformat()},
    )
    for anomaly in all_anomalies:
        await short_term_memory.store_alert(
            payload.plant_id,
            {
                "machine_id": anomaly.machine_id,
                "type": anomaly.anomaly_type.value,
                "severity": anomaly.severity.value,
                "description": anomaly.description,
                "timestamp": anomaly.detected_at.isoformat(),
            },
        )

    # ── Step 5: Update Neo4j ──────────────────────────────────────────────
    await _update_neo4j(processed_machines)

    # ── Step 6: LLM Summary ───────────────────────────────────────────────
    operational_summary, operator_notes = await _generate_llm_summary(plant_state)
    plant_state.operational_summary = operational_summary
    plant_state.operator_notes = operator_notes

    # ── Step 7: Publish state via MCP tool ────────────────────────────────
    await publish_processed_state(payload.plant_id, plant_state.model_dump(mode="json"))

    # ── Step 8: Store daily summary ───────────────────────────────────────
    if operational_summary:
        await save_summary(payload.plant_id, operational_summary)

    # ── Update Graph State ────────────────────────────────────────────────
    elapsed_ms = round((time.monotonic() - start_time) * 1000, 1)
    state.plant_state = plant_state
    state.scada_llm_summary = operational_summary
    state.scada_processing_ms = elapsed_ms

    logger.info(
        "SCADA Agent completed | %d machines | %d anomalies | spike=%s | %.0f ms",
        len(processed_machines),
        len(all_anomalies),
        spike_detected,
        elapsed_ms,
    )
    return state
