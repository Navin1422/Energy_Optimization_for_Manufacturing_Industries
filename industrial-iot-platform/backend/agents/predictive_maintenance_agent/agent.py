"""
Predictive Maintenance Agent — LangGraph Node.

Responsibilities:
1. Consume structured PlantState from SCADA Agent
2. Retrieve historical context from memory and Neo4j (MCP tools)
3. Run deterministic analysis: health score, RUL, failure predictions
4. Query Neo4j for similar failure patterns
5. Call offline LLM for reasoning and maintenance report generation
6. Persist health assessments to PostgreSQL
7. Update long-term memory with health trend data
"""
from __future__ import annotations

import json
import time
from datetime import datetime

from backend.agents.predictive_maintenance_agent.prompts import (
    PM_SYSTEM_PROMPT,
    build_pm_user_prompt,
)
from backend.core.analysis_engine import (
    calculate_health_score,
    classify_vibration,
    estimate_rul,
    generate_recommendations,
    health_to_risk_level,
    predict_failures,
)
from backend.core.llm_client import call_llm, get_llm_client
from backend.core.logging_config import logger
from backend.memory.memory_manager import long_term_memory, summary_memory
from backend.models.schemas import (
    AgentGraphState,
    MachineHealthAssessment,
    MachineTelemetry,
    ProcessedMachineTelemetry,
)
from backend.mcp_tools.tools import (
    lookup_failure_patterns_tool,
    read_machine_history,
    store_health_assessment,
)
from datetime import timezone


def _pm_to_machine_telemetry(pm: ProcessedMachineTelemetry) -> MachineTelemetry:
    """Convert ProcessedMachineTelemetry back to MachineTelemetry for the analysis engine."""
    return MachineTelemetry(
        machine_id=pm.machine_id,
        machine_name=pm.machine_name,
        machine_type=pm.machine_type,
        location=pm.location,
        status=pm.status,
        timestamp=pm.timestamp,
        power_kw=pm.power_kw,
        voltage_v=pm.voltage_v,
        current_a=pm.current_a,
        temperature_c=pm.temperature_c,
        vibration_mms=pm.vibration_mms,
        pressure_bar=pm.pressure_bar,
        rpm=pm.rpm,
        motor_current_a=pm.motor_current_a,
        bearing_temperature_c=pm.bearing_temperature_c,
        operating_hours=pm.operating_hours,
    )


async def _analyze_single_machine(
    pm: ProcessedMachineTelemetry,
    session_id: str,
) -> MachineHealthAssessment:
    """Full health analysis pipeline for a single machine."""

    telemetry = _pm_to_machine_telemetry(pm)

    # ── Step A: Retrieve history from MCP tools ───────────────────────────
    history_data = await read_machine_history(pm.machine_id)
    graph_insights = await lookup_failure_patterns_tool(pm.machine_id)

    # Compute historical degradation rate if available
    trend = await long_term_memory.get_health_trend(pm.machine_id, limit=50)
    hist_deg_rate = None
    if len(trend) >= 2:
        first = trend[0]["health_score"]
        last = trend[-1]["health_score"]
        # Estimate time span (assuming roughly hourly entries)
        time_span_days = len(trend) / 24.0
        if time_span_days > 0 and first > last:
            hist_deg_rate = (first - last) / time_span_days

    # ── Step B: Deterministic analysis (Python, no LLM) ──────────────────
    health_score = calculate_health_score(telemetry)
    risk_level = health_to_risk_level(health_score.overall)
    rul = estimate_rul(health_score, telemetry.operating_hours, hist_deg_rate)
    failure_predictions = predict_failures(telemetry, health_score, rul)
    recommendations = generate_recommendations(health_score, rul, risk_level, failure_predictions)
    vibration_severity = (
        classify_vibration(telemetry.vibration_mms)
        if telemetry.vibration_mms is not None
        else None
    )

    # ── Step C: Build LLM context (structured, not raw telemetry) ────────
    llm_context = {
        "machine_id": pm.machine_id,
        "machine_name": pm.machine_name,
        "machine_type": pm.machine_type,
        "location": pm.location,
        "health_scores": {
            "overall": health_score.overall,
            "vibration": health_score.vibration_score,
            "temperature": health_score.temperature_score,
            "pressure": health_score.pressure_score,
            "electrical": health_score.electrical_score,
            "operating_hours": health_score.operating_hours_score,
            "trend_penalty": health_score.trend_penalty,
        },
        "risk_level": risk_level.value,
        "rul": {
            "estimated_days": rul.estimated_days,
            "confidence_pct": rul.confidence_pct,
            "lower_bound_days": rul.lower_bound_days,
            "upper_bound_days": rul.upper_bound_days,
            "degradation_rate_per_day": rul.degradation_rate_per_day,
        },
        "anomalies": [
            {
                "type": a.anomaly_type.value,
                "severity": a.severity.value,
                "value": a.value,
                "threshold": a.threshold,
                "deviation_pct": a.deviation_pct,
            }
            for a in pm.anomalies
        ],
        "vibration_iso_classification": {
            "zone": vibration_severity.zone,
            "class": vibration_severity.severity_class,
            "rms_mms": vibration_severity.rms_value,
        } if vibration_severity else None,
        "failure_predictions": [
            {
                "mode": fp.failure_mode,
                "probability_pct": fp.probability_pct,
                "estimated_days": fp.estimated_time_to_failure_days,
                "factors": fp.contributing_factors,
            }
            for fp in failure_predictions
        ],
        "recommendations": [
            {
                "priority": r.priority.value,
                "action": r.action,
                "rationale": r.rationale,
                "deadline_days": r.deadline_days,
            }
            for r in recommendations[:3]  # Top 3 only to save tokens
        ],
        "historical_maintenance_count": len(
            history_data.get("maintenance_records", [])
        ),
        "last_maintenance": history_data.get("maintenance_records", [{}])[0].get(
            "performed_at", "unknown"
        ) if history_data.get("maintenance_records") else "unknown",
        "knowledge_graph_patterns": [
            f"Similar failure mode '{p.get('failure_mode')}' found in {len(p.get('similar_machines', []))} other machines"
            for p in graph_insights[:3]
        ],
    }

    # ── Step D: LLM reasoning and report ──────────────────────────────────
    client = get_llm_client()
    user_prompt = build_pm_user_prompt(json.dumps(llm_context, indent=2))

    reasoning = "Analysis completed via deterministic engine."
    degradation_summary = ""
    maintenance_report = ""

    try:
        response_text = await call_llm(
            client,
            PM_SYSTEM_PROMPT,
            user_prompt,
            temperature=0.1,
            max_tokens=1024,
        )
        from backend.core.llm_client import extract_json_from_text
        parsed = extract_json_from_text(response_text)
        reasoning = parsed.get("reasoning", reasoning)
        degradation_summary = parsed.get("degradation_summary", "")
        maintenance_report = parsed.get("maintenance_report", "")

    except Exception as e:
        logger.warning("PM Agent LLM JSON parse warning for %s: %s", pm.machine_id, e)
        reasoning = f"Machine {pm.machine_id}: Health score {health_score.overall:.0f}/100. Risk: {risk_level.value}. RUL: {rul.estimated_days:.0f} days."

    # ── Step E: Build final assessment ────────────────────────────────────
    assessment = MachineHealthAssessment(
        machine_id=pm.machine_id,
        machine_name=pm.machine_name,
        assessed_at=datetime.utcnow(),
        health_score=health_score,
        risk_level=risk_level,
        rul=rul,
        failure_predictions=failure_predictions,
        recommendations=recommendations,
        reasoning=reasoning,
        degradation_summary=degradation_summary,
        maintenance_report=maintenance_report,
        vibration_severity=vibration_severity,
        current_alerts=[a.description for a in pm.anomalies],
        knowledge_graph_insights=[
            f"Similar failure mode '{p.get('failure_mode')}' in {len(p.get('similar_machines', []))} machines"
            for p in graph_insights
        ],
    )

    # ── Step F: Persist and store in memory ───────────────────────────────
    assessment_dict = assessment.model_dump(mode="json")
    assessment_dict["session_id"] = session_id
    await store_health_assessment(assessment_dict)

    # Store session summary
    if degradation_summary:
        await summary_memory.store_session_summary(
            pm.machine_id, degradation_summary, session_id
        )

    return assessment


# ─────────────────────────────────────────────────────────────────────────────
# LangGraph Node
# ─────────────────────────────────────────────────────────────────────────────

async def predictive_maintenance_agent_node(state: AgentGraphState) -> AgentGraphState:
    """
    LangGraph node: Predictive Maintenance Agent.
    Second node in the multi-agent pipeline — consumes SCADA output.

    Consumes: state.plant_state
    Produces: state.health_assessments
    """
    start_time = time.monotonic()
    logger.info(
        "PM Agent started | plant=%s | session=%s",
        state.plant_id,
        state.session_id,
    )

    if state.plant_state is None:
        logger.error("PM Agent: no plant_state in state")
        state.errors.append("PM Agent: missing plant_state from SCADA Agent")
        return state

    plant_state = state.plant_state
    assessments: dict[str, MachineHealthAssessment] = {}

    for machine in plant_state.machines:
        try:
            logger.info("Analyzing machine: %s (%s)", machine.machine_id, machine.machine_name)
            assessment = await _analyze_single_machine(machine, str(state.session_id))
            assessments[machine.machine_id] = assessment
        except Exception as e:
            error_msg = f"PM Agent: failed to analyze machine {machine.machine_id}: {e}"
            logger.error(error_msg)
            state.errors.append(error_msg)

    elapsed_ms = round((time.monotonic() - start_time) * 1000, 1)
    state.health_assessments = assessments
    state.pm_processing_ms = elapsed_ms
    state.completed = True
    state.completed_at = datetime.utcnow()

    logger.info(
        "PM Agent completed | %d machines analyzed | %.0f ms",
        len(assessments),
        elapsed_ms,
    )
    return state
