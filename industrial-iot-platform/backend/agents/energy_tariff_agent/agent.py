"""Energy Tariff Intelligence Agent LangGraph node.

All electrical and financial values are calculated before the optional LLM
summary is requested. The node is safe to run when infrastructure is degraded.
"""
from __future__ import annotations

import time
from typing import Any

from backend.agents.energy_tariff_agent.analysis import (calculate_current_bill, calculate_today_cost, detect_electrical_events, estimate_interval_energy, forecast_load, predict_bill_projection, predict_overload)
from backend.agents.energy_tariff_agent.prompts import ENERGY_TARIFF_SYSTEM_PROMPT, build_energy_tariff_user_prompt
from backend.agents.energy_tariff_agent.utils import energy_for_period, merged_tariff_config, risk_from_events
from backend.core.llm_client import call_llm, extract_json_from_text, get_llm_client
from backend.core.logging_config import logger
from backend.db.redis_client import redis_append_list, redis_get, redis_get_list, redis_set
from backend.models.schemas import AgentGraphState, EnergyTariffReport, RiskLevel
from backend.mcp_tools.tools import retrieve_tariff_config, store_energy_tariff_report


def _average(values: list[float | None], default: float = 0.0) -> float:
    known = [value for value in values if value is not None]
    return sum(known) / len(known) if known else default


async def _summary(facts: dict[str, Any], fallback: str) -> tuple[str, list[str]]:
    """Generate language only; numeric facts never come from the LLM."""
    try:
        parsed = extract_json_from_text(await call_llm(get_llm_client(), ENERGY_TARIFF_SYSTEM_PROMPT, build_energy_tariff_user_prompt(facts), temperature=0.1, max_tokens=300))
        actions = [item for item in parsed.get("recommended_actions", []) if isinstance(item, str)]
        return str(parsed.get("executive_summary", fallback)), actions
    except Exception as exc:
        logger.warning("Energy tariff LLM summary unavailable: %s", exc)
        return fallback, []


async def energy_tariff_agent_node(state: AgentGraphState) -> AgentGraphState:
    """Consume SCADA output and publish a persisted tariff intelligence report."""
    started = time.monotonic()
    if state.plant_state is None or state.raw_telemetry is None:
        state.errors.append("Energy Tariff Agent: missing plant state or telemetry")
        return state

    try:
        plant, payload = state.plant_state, state.raw_telemetry
        stored_config = await retrieve_tariff_config(plant.plant_id)
        inline_config = payload.weather.get("tariff_config") if payload.weather else None
        config = merged_tariff_config({**stored_config, **(inline_config or {})})
        samples = await redis_get_list(f"energy:telemetry:{plant.plant_id}")
        previous = samples[-1] if samples else None
        current = {
            "timestamp": plant.timestamp.isoformat(), "power_kw": plant.total_power_kw,
            "current_a": sum(machine.current_a or 0.0 for machine in payload.machines),
            "voltage_v": _average([machine.voltage_v for machine in payload.machines], 230.0),
            "frequency_hz": _average([machine.frequency_hz for machine in payload.machines], 50.0),
            "power_factor": _average([machine.power_factor for machine in payload.machines], 1.0),
        }
        previous_timestamp = None
        if previous and previous.get("timestamp"):
            from datetime import datetime
            previous_timestamp = datetime.fromisoformat(previous["timestamp"])
        current["interval_energy_kwh"] = estimate_interval_energy(current["power_kw"], previous.get("power_kw") if previous else None, previous_timestamp, plant.timestamp)
        month_energy = energy_for_period(samples, plant.timestamp, "month") + current["interval_energy_kwh"]
        today_energy = energy_for_period(samples, plant.timestamp, "day") + current["interval_energy_kwh"]
        week_energy = energy_for_period(samples, plant.timestamp, "week") + current["interval_energy_kwh"]
        peak_kw = max([plant.peak_demand_kw] + [float(item.get("power_kw", 0.0)) for item in samples if item.get("timestamp", "")[:7] == plant.timestamp.isoformat()[:7]])
        baseline = {key: _average([item.get(key) for item in samples[-20:]], current[key]) for key in ("power_kw", "current_a", "voltage_v", "frequency_hz", "power_factor")}
        events = detect_electrical_events(current, baseline, plant.timestamp)
        bill = calculate_current_bill(month_energy, peak_kw, config, current["power_factor"])
        today_cost = calculate_today_cost(today_energy, plant.timestamp, config)
        weekly_cost = calculate_today_cost(week_energy, plant.timestamp, config)
        predicted_demand = forecast_load([item.get("power_kw", 0.0) for item in samples] + [plant.total_power_kw])
        overload = predict_overload(predicted_demand, config["contract_demand_kw"])
        risk = risk_from_events(events, overload)
        alerts = [f"{event['event_type']}: {event['impact']}" for event in events]
        if overload: alerts.append("Forecast demand exceeds configured contract demand")
        recommendations = (["Reschedule discretionary loads outside the current high-demand period"] if events else ["Maintain the current load schedule and monitor electrical quality"])
        costs = {machine.machine_id: round(current["interval_energy_kwh"] * (machine.power_kw or 0.0) / max(plant.total_power_kw, 1.0) * config.get("default_rate", 0.0), 4) for machine in payload.machines}
        projected = predict_bill_projection(bill["total"], plant.timestamp)
        fallback = f"Deterministic month-to-date bill is {bill['total']:.2f}; projected monthly bill is {projected:.2f}."
        summary, llm_actions = await _summary({"bill": bill["total"], "projected_bill": projected, "risk_level": risk, "alerts": alerts, "recommendations": recommendations}, fallback)
        report = EnergyTariffReport(plant_id=plant.plant_id, timestamp=plant.timestamp, current_bill=bill["total"], today_cost=today_cost, weekly_cost=weekly_cost, monthly_cost=bill["total"], projected_monthly_bill=projected, tariff_slab=bill["slab"], current_tariff=config.get("default_rate", 0.0), current_power_kw=plant.total_power_kw, today_energy_kwh=today_energy, interval_energy_kwh=current["interval_energy_kwh"], peak_detected=bool(events), peak_value_kw=peak_kw, severity=RiskLevel(risk), predicted_overload=overload, risk_level=RiskLevel(risk), predicted_demand_kw=predicted_demand, remaining_cost=max(0.0, projected - bill["total"]), power_factor_penalty=bill["pf_penalty"], recommendations=recommendations + llm_actions, alerts=alerts, executive_summary=summary, peak_events=events, cost_per_machine=costs)
        report.processing_time_ms = round((time.monotonic() - started) * 1000, 1)
        await redis_append_list(f"energy:telemetry:{plant.plant_id}", current, max_len=5000, ttl=60 * 60 * 24 * 35)
        await redis_append_list(f"energy:bills:{plant.plant_id}", report.model_dump(mode="json"), max_len=1000, ttl=60 * 60 * 24 * 35)
        await redis_set(f"energy:live:{plant.plant_id}", report.model_dump(mode="json"))
        await redis_set(f"energy:predictions:{plant.plant_id}", {"predicted_bill": projected, "predicted_demand_kw": predicted_demand, "risk_level": risk})
        await store_energy_tariff_report(report.model_dump(mode="json"))
        state.energy_tariff_report, state.energy_tariff_processing_ms = report, report.processing_time_ms
    except Exception as exc:
        logger.exception("Energy Tariff Agent failed: %s", exc)
        state.errors.append(f"Energy Tariff Agent: {exc}")
    return state
