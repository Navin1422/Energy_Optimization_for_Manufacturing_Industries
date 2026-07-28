from __future__ import annotations
from typing import Any
from backend.agents.energy_tariff_agent.constants import DEFAULT_TARIFF
def merged_tariff_config(config: dict[str, Any] | None) -> dict[str, Any]:
    result = dict(DEFAULT_TARIFF); result.update(config or {}); return result
def risk_from_events(events: list[dict[str, Any]], overload: bool) -> str:
    if overload or any(e["severity"] == "CRITICAL" for e in events): return "CRITICAL"
    if events: return "HIGH"
    return "LOW"
