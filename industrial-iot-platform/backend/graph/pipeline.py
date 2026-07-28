"""
LangGraph Multi-Agent Pipeline.

Graph topology:
  START → scada_agent_node → energy_tariff_agent → predictive_maintenance_agent_node → safety_guard_agent → END

The SCADA Agent preprocesses telemetry and publishes PlantState.
The PM Agent generates health assessments and maintenance recommendations.
The Safety Guard Agent (Gemini 2.5 Flash / OpenRouter) evaluates each recommendation
and classifies it as APPROVED / VETOED / HITL_REQUIRED.

Both nodes share the AgentGraphState object.
"""
from __future__ import annotations

from langgraph.graph import END, START, StateGraph
from langsmith import traceable

from backend.agents.predictive_maintenance_agent.agent import predictive_maintenance_agent_node
from backend.agents.scada_agent.agent import scada_agent_node
from backend.agents.energy_tariff_agent.agent import energy_tariff_agent_node
from backend.agents.safety_guard_agent.agent import safety_guard_agent
from backend.core.logging_config import logger
from backend.models.schemas import AgentGraphState


def build_graph() -> StateGraph:
    """Build and compile the multi-agent LangGraph pipeline."""

    # Use Pydantic model as state schema
    graph = StateGraph(AgentGraphState)

    # ── Add nodes ──────────────────────────────────────────────────────────
    graph.add_node("scada_agent", scada_agent_node)
    graph.add_node("energy_tariff_agent", energy_tariff_agent_node)
    graph.add_node("predictive_maintenance_agent", predictive_maintenance_agent_node)
    graph.add_node("safety_guard_agent", safety_guard_agent)

    # ── Define edges ───────────────────────────────────────────────────────
    graph.add_edge(START, "scada_agent")
    graph.add_edge("scada_agent", "energy_tariff_agent")
    graph.add_edge("energy_tariff_agent", "predictive_maintenance_agent")
    graph.add_edge("predictive_maintenance_agent", "safety_guard_agent")
    graph.add_edge("safety_guard_agent", END)

    logger.info(
        "LangGraph pipeline compiled: START → SCADA → EnergyTariff → PM → SafetyGuard → END"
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
    """
    Execute the full multi-agent pipeline.
    LangSmith will trace this entire invocation including both agent nodes.
    """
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

