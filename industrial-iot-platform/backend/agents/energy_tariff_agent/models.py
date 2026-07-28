from __future__ import annotations
from typing import Any
from pydantic import BaseModel, Field
from backend.models.schemas import EnergyTariffReport

class TariffConfig(BaseModel):
    slabs: list[dict[str, float | None]] = Field(default_factory=list)
    tod_rates: dict[str, float] = Field(default_factory=dict)
    weekend_multiplier: float = 1.0
    holiday_multiplier: float = 1.0
    demand_charge_per_kw: float = 0.0
    fixed_charge: float = 0.0
    tax_rate: float = 0.0
    custom_charges: float = 0.0
    pf_threshold: float = 0.9
    pf_penalty_per_kwh: float = 0.0
    contract_demand_kw: float = 0.0

class PeakEvent(BaseModel):
    event_type: str
    start_time: str
    end_time: str
    duration_seconds: float
    peak_value: float
    severity: str
    impact: str
    likely_cause: str

__all__ = ["EnergyTariffReport", "TariffConfig", "PeakEvent"]
