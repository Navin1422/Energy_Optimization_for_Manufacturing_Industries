from __future__ import annotations
from typing import Any
from backend.agents.energy_tariff_agent.constants import DEFAULT_TARIFF
def merged_tariff_config(config: dict[str, Any] | None) -> dict[str, Any]:
    result = dict(DEFAULT_TARIFF); result.update(config or {}); return result
def risk_from_events(events: list[dict[str, Any]], overload: bool) -> str:
    if overload or any(e["severity"] == "CRITICAL" for e in events): return "CRITICAL"
    if events: return "HIGH"
    return "LOW"

def energy_for_period(samples: list[dict[str, Any]], timestamp, period: str) -> float:
    """Sum stored interval energy for the same UTC day, week, or month."""
    total = 0.0
    for sample in samples:
        try:
            when = __import__("datetime").datetime.fromisoformat(sample["timestamp"])
            same = ((period == "day" and when.date() == timestamp.date()) or (period == "week" and when.isocalendar()[:2] == timestamp.isocalendar()[:2]) or (period == "month" and (when.year, when.month) == (timestamp.year, timestamp.month)))
            if same: total += float(sample.get("interval_energy_kwh", 0.0))
        except (KeyError, TypeError, ValueError): continue
    return round(total, 6)
