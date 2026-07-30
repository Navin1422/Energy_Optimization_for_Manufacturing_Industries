"""
LangGraph Multi-Agent Pipeline.

Graph topology:
  START → scada_agent → energy_tariff_agent → facility_load_agent → bess_agent → predictive_maintenance_agent → safety_guard_agent → cfo_agent → END
"""
from __future__ import annotations

from langgraph.graph import END, START, StateGraph
from langsmith import traceable

from backend.agents.scada_agent.agent import scada_agent_node
from backend.agents.energy_tariff_agent.agent import energy_tariff_agent_node
from backend.agents.facility_load_agent.agent import facility_load_agent_node
from backend.agents.bess_agent.agent import bess_agent_node
from backend.agents.predictive_maintenance_agent.agent import predictive_maintenance_agent_node
from backend.agents.safety_guard_agent.agent import safety_guard_agent
from backend.agents.cfo_agent.agent import cfo_agent_node

from backend.core.logging_config import logger
from backend.models.schemas import AgentGraphState


def build_graph() -> StateGraph:
    """Build and compile the 7-agent LangGraph pipeline."""

    graph = StateGraph(AgentGraphState)

    # ── Add nodes ──────────────────────────────────────────────────────────
    graph.add_node("scada_agent", scada_agent_node)
    graph.add_node("energy_tariff_agent", energy_tariff_agent_node)
    graph.add_node("facility_load_agent", facility_load_agent_node)
    graph.add_node("bess_agent", bess_agent_node)
    graph.add_node("predictive_maintenance_agent", predictive_maintenance_agent_node)
    graph.add_node("safety_guard_agent", safety_guard_agent)
    graph.add_node("cfo_agent", cfo_agent_node)

    # ── Define edges ───────────────────────────────────────────────────────
    graph.add_edge(START, "scada_agent")
    graph.add_edge("scada_agent", "energy_tariff_agent")
    graph.add_edge("energy_tariff_agent", "facility_load_agent")
    graph.add_edge("facility_load_agent", "bess_agent")
    graph.add_edge("bess_agent", "predictive_maintenance_agent")
    graph.add_edge("predictive_maintenance_agent", "safety_guard_agent")
    graph.add_edge("safety_guard_agent", "cfo_agent")
    graph.add_edge("cfo_agent", END)

    logger.info(
        "LangGraph pipeline compiled: START → SCADA → Tariff → FacilityLoad → BESS → PM → SafetyGuard → CFO → END"
    )
    return graph.compile()


# Compile once at import time (singleton)
_compiled_graph = None


def get_compiled_graph():
    global _compiled_graph
    if _compiled_graph is None:
        _compiled_graph = build_graph()
    return _compiled_graph


@traceable(name="industrial_iot_pipeline", tags=["pipeline", "production"])
async def run_pipeline(initial_state: AgentGraphState) -> AgentGraphState:
    """Execute the full 7-agent multi-agent pipeline."""
    graph = get_compiled_graph()
    logger.info(
        "Pipeline invoked | plant=%s | session=%s",
        initial_state.plant_id,
        initial_state.session_id,
    )
    result = await graph.ainvoke(initial_state)
    if isinstance(result, dict):
        return AgentGraphState.model_validate(result)
    return result
