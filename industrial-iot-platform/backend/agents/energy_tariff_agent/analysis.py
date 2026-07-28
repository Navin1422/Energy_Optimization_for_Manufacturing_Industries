"""Pure, deterministic and unit-testable energy tariff calculations."""
from __future__ import annotations
from datetime import datetime
from typing import Any

def calculate_total_tariff(energy_kwh: float, slabs: list[dict[str, Any]], default_rate: float = 0.0) -> tuple[float, str]:
    remaining, total, previous = max(0.0, energy_kwh), 0.0, 0.0
    for index, slab in enumerate(slabs):
        limit, rate = slab.get("up_to_kwh"), float(slab.get("rate", default_rate))
        quantity = remaining if limit is None else min(remaining, max(0.0, float(limit) - previous))
        total += quantity * rate; remaining -= quantity
        if remaining <= 0: return round(total, 4), f"slab_{index + 1}"
        if limit is not None: previous = float(limit)
    return round(total + remaining * default_rate, 4), "overflow"

def calculate_demand_charge(peak_kw: float, charge_per_kw: float, contract_demand_kw: float = 0.0) -> float:
    return round(max(0.0, peak_kw - max(0.0, contract_demand_kw)) * max(0.0, charge_per_kw), 4)

def calculate_power_factor_penalty(energy_kwh: float, power_factor: float | None, threshold: float, penalty_per_kwh: float) -> float:
    if power_factor is None or power_factor >= threshold: return 0.0
    return round(energy_kwh * (threshold - max(0.0, power_factor)) * penalty_per_kwh, 4)

def calculate_current_bill(energy_kwh: float, peak_kw: float, config: dict[str, Any], power_factor: float | None = None) -> dict[str, Any]:
    energy_cost, slab = calculate_total_tariff(energy_kwh, config.get("slabs", []), config.get("default_rate", 0.0))
    pf = calculate_power_factor_penalty(energy_kwh, power_factor, config.get("pf_threshold", .9), config.get("pf_penalty_per_kwh", 0.0))
    demand = calculate_demand_charge(peak_kw, config.get("demand_charge_per_kw", 0.0), config.get("contract_demand_kw", 0.0))
    subtotal = energy_cost + demand + pf + config.get("fixed_charge", 0.0) + config.get("custom_charges", 0.0)
    return {"total": round(subtotal * (1 + config.get("tax_rate", 0.0)), 4), "energy_cost": energy_cost, "demand_charge": demand, "pf_penalty": pf, "slab": slab}

def calculate_today_cost(energy_kwh: float, timestamp: datetime, config: dict[str, Any]) -> float:
    rate = config.get("tod_rates", {}).get(str(timestamp.hour), config.get("default_rate", 0.0))
    multiplier = config.get("weekend_multiplier", 1.0) if timestamp.weekday() >= 5 else 1.0
    return round(max(0.0, energy_kwh) * rate * multiplier, 4)

def calculate_monthly_projection(cost_to_date: float, day_of_month: int, days_in_month: int = 30) -> float:
    return round(cost_to_date * days_in_month / max(day_of_month, 1), 4)

def predict_bill_projection(cost_to_date: float, timestamp: datetime) -> float: return calculate_monthly_projection(cost_to_date, timestamp.day)
def estimate_remaining_bill(projected_bill: float, current_bill: float) -> float: return round(max(0.0, projected_bill-current_bill), 4)
def calculate_peak_demand(values: list[float]) -> float: return max(values, default=0.0)
def forecast_energy_usage(power_kw: float, hours_remaining: float) -> float: return round(max(0.0, power_kw) * max(0.0, hours_remaining), 4)
def forecast_load(values: list[float]) -> float: return round(sum(values[-5:]) / max(1, len(values[-5:])), 4)
def predict_overload(predicted_demand_kw: float, contract_demand_kw: float) -> bool: return predicted_demand_kw > contract_demand_kw > 0

def _event(kind: str, value: float, baseline: float, timestamp: datetime) -> dict[str, Any] | None:
    if baseline <= 0 or value < baseline * 1.5: return None
    ratio = value / baseline; severity = "CRITICAL" if ratio >= 2 else "HIGH"
    return {"event_type": kind, "start_time": timestamp.isoformat(), "end_time": timestamp.isoformat(), "duration_seconds": 0.0, "peak_value": round(value, 3), "severity": severity, "impact": f"{ratio:.1f}x baseline", "likely_cause": "rapid load change or sensor transient"}
def detect_peak_events(current: dict[str, float], baseline: dict[str, float], timestamp: datetime) -> list[dict[str, Any]]:
    return [x for x in (_event("power_spike", current.get("power_kw", 0), baseline.get("power_kw", 0), timestamp), _event("current_spike", current.get("current_a", 0), baseline.get("current_a", 0), timestamp)) if x]
def detect_current_anomaly(value: float | None, baseline: float) -> bool: return value is not None and baseline > 0 and value > baseline * 1.5
def detect_voltage_anomaly(value: float | None, nominal: float = 230.0) -> bool: return value is not None and (value < nominal*.9 or value > nominal*1.1)
