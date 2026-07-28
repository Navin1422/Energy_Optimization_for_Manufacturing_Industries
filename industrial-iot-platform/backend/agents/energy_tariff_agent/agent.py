"""LangGraph node for deterministic energy tariff intelligence."""
from __future__ import annotations
import time
from backend.agents.energy_tariff_agent.analysis import calculate_current_bill, calculate_today_cost, detect_peak_events, forecast_load, predict_bill_projection, predict_overload
from backend.agents.energy_tariff_agent.utils import merged_tariff_config, risk_from_events
from backend.core.logging_config import logger
from backend.core.llm_client import call_llm, extract_json_from_text, get_llm_client
from backend.agents.energy_tariff_agent.prompts import ENERGY_TARIFF_SYSTEM_PROMPT, build_energy_tariff_user_prompt
from backend.db.redis_client import redis_append_list, redis_get_list, redis_set
from backend.models.schemas import AgentGraphState, EnergyTariffReport, RiskLevel

async def energy_tariff_agent_node(state: AgentGraphState) -> AgentGraphState:
    start = time.monotonic()
    if state.plant_state is None or state.raw_telemetry is None:
        state.errors.append("Energy Tariff Agent: missing plant state or telemetry")
        return state
    try:
        plant, payload = state.plant_state, state.raw_telemetry
        config = merged_tariff_config(payload.weather.get("tariff_config") if payload.weather else None)
        history = await redis_get_list(f"energy:consumption:{plant.plant_id}")
        current = {"power_kw": plant.total_power_kw, "current_a": sum(m.current_a or 0.0 for m in payload.machines)}
        base = {"power_kw": sum(x.get("power_kw", 0.0) for x in history[-10:]) / max(1, len(history[-10:])), "current_a": sum(x.get("current_a", 0.0) for x in history[-10:]) / max(1, len(history[-10:]))}
        events = detect_peak_events(current, base, plant.timestamp)
        energy = sum(max(0.0, m.power_kw or 0.0) for m in payload.machines) # one-hour reporting interval
        pf_values = [m.power_factor for m in payload.machines if m.power_factor is not None]
        pf = sum(pf_values) / len(pf_values) if pf_values else None
        bill = calculate_current_bill(energy, plant.peak_demand_kw, config, pf)
        today = calculate_today_cost(energy, plant.timestamp, config)
        projected = predict_bill_projection(bill["total"], plant.timestamp)
        demand = forecast_load([x.get("power_kw", 0.0) for x in history] + [plant.total_power_kw])
        overload = predict_overload(demand, config["contract_demand_kw"])
        risk = risk_from_events(events, overload)
        alerts = [f"{e['event_type']} detected: {e['peak_value']}" for e in events]
        if overload: alerts.append("Forecast demand exceeds contract demand")
        recommendations = ["Shift flexible loads outside peak periods"] if events or overload else ["Continue monitoring demand and power factor"]
        machine_cost = {m.machine_id: round((m.power_kw or 0.0) * config.get("default_rate", 0.0), 4) for m in payload.machines}
        summary = f"Current deterministic energy cost is {bill['total']:.2f}; projected monthly cost is {projected:.2f}."
        # The LLM receives completed facts only; all numeric results remain Python-owned.
        try:
            facts = {"current_bill": bill["total"], "projected_monthly_bill": projected, "risk_level": risk, "alerts": alerts, "recommendations": recommendations}
            llm_data = extract_json_from_text(await call_llm(get_llm_client(), ENERGY_TARIFF_SYSTEM_PROMPT, build_energy_tariff_user_prompt(facts), temperature=0.1, max_tokens=300))
            summary = str(llm_data.get("executive_summary", summary))
            recommendations.extend(str(x) for x in llm_data.get("recommended_actions", []) if isinstance(x, str))
        except Exception as exc:
            logger.warning("Energy tariff LLM summary unavailable: %s", exc)
        report = EnergyTariffReport(plant_id=plant.plant_id, timestamp=plant.timestamp, current_bill=bill["total"], today_cost=today, weekly_cost=today, monthly_cost=bill["total"], projected_monthly_bill=projected, tariff_slab=bill["slab"], current_tariff=config.get("default_rate", 0.0), current_power_kw=plant.total_power_kw, today_energy_kwh=energy, peak_detected=bool(events), peak_value_kw=plant.peak_demand_kw, severity=RiskLevel(risk), predicted_overload=overload, risk_level=RiskLevel(risk), predicted_demand_kw=demand, remaining_cost=max(0.0, projected-bill["total"]), power_factor_penalty=bill["pf_penalty"], recommendations=recommendations, alerts=alerts, executive_summary=summary, peak_events=events, cost_per_machine=machine_cost)
        report.processing_time_ms = round((time.monotonic()-start)*1000, 1)
        await redis_append_list(f"energy:consumption:{plant.plant_id}", current, max_len=5000)
        await redis_append_list(f"energy:bills:{plant.plant_id}", report.model_dump(mode="json"), max_len=500)
        await redis_set(f"energy:live:{plant.plant_id}", report.model_dump(mode="json"))
        await redis_set(f"energy:predictions:{plant.plant_id}", {"predicted_bill": projected, "predicted_demand_kw": demand, "risk_level": risk})
        state.energy_tariff_report, state.energy_tariff_processing_ms = report, report.processing_time_ms
    except Exception as exc:
        logger.exception("Energy Tariff Agent failed: %s", exc); state.errors.append(f"Energy Tariff Agent: {exc}")
    return state
