"""
All Pydantic models (request / response / internal state).
These models are the single source of truth shared between
FastAPI endpoints, LangGraph state, and MCP tools.
"""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from random import randint
from typing import Any, Optional
from uuid import UUID, uuid4


from pydantic import BaseModel, Field


# ─────────────────────────────────────────────────────────────────────────────
# Enumerations
# ─────────────────────────────────────────────────────────────────────────────

class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class MaintenancePriority(str, Enum):
    ROUTINE = "ROUTINE"
    SCHEDULED = "SCHEDULED"
    URGENT = "URGENT"
    EMERGENCY = "EMERGENCY"


class MachineStatus(str, Enum):
    RUNNING = "RUNNING"
    IDLE = "IDLE"
    FAULT = "FAULT"
    MAINTENANCE = "MAINTENANCE"
    OFFLINE = "OFFLINE"


class AnomalyType(str, Enum):
    VIBRATION_SPIKE = "VIBRATION_SPIKE"
    TEMPERATURE_HIGH = "TEMPERATURE_HIGH"
    PRESSURE_ABNORMAL = "PRESSURE_ABNORMAL"
    CURRENT_OVERLOAD = "CURRENT_OVERLOAD"
    RPM_DEVIATION = "RPM_DEVIATION"
    MISSING_DATA = "MISSING_DATA"
    DEMAND_SPIKE = "DEMAND_SPIKE"
    LOAD_IMBALANCE = "LOAD_IMBALANCE"


class SafetyVerdict(str, Enum):
    APPROVED = "APPROVED"            # Low-risk: auto-routed to action queue
    VETOED = "VETOED"                # Unsafe: blocked by Safety Guard Agent
    HITL_REQUIRED = "HITL_REQUIRED"  # High-risk: requires human approval


# ─────────────────────────────────────────────────────────────────────────────
# Telemetry Models (SCADA Input)
# ─────────────────────────────────────────────────────────────────────────────

class SensorReading(BaseModel):
    sensor_id: str
    sensor_type: str
    value: float
    unit: str
    timestamp: datetime
    quality: float = Field(default=1.0, ge=0.0, le=1.0, description="Data quality 0-1")
    raw_value: Optional[float] = None


class MachineTelemetry(BaseModel):
    machine_id: str
    machine_name: str
    machine_type: str
    location: str
    status: MachineStatus
    timestamp: datetime

    # Power metrics
    power_kw: Optional[float] = None
    voltage_v: Optional[float] = None
    current_a: Optional[float] = None
    frequency_hz: Optional[float] = None
    power_factor: Optional[float] = None

    # Mechanical metrics
    vibration_mms: Optional[float] = None    # mm/s RMS
    temperature_c: Optional[float] = None
    pressure_bar: Optional[float] = None
    rpm: Optional[float] = None
    flow_rate_lpm: Optional[float] = None

    # Operating metrics
    operating_hours: Optional[float] = None
    motor_current_a: Optional[float] = None
    bearing_temperature_c: Optional[float] = None
    efficiency_pct: Optional[float] = None

    # Environmental
    ambient_temperature_c: Optional[float] = None
    humidity_pct: Optional[float] = None

    # Additional sensors
    sensor_readings: list[SensorReading] = Field(default_factory=list)


class RawTelemetryPayload(BaseModel):
    """Incoming raw telemetry from SCADA/PLC/MQTT/OPC-UA"""
    session_id: UUID = Field(default_factory=uuid4)
    plant_id: str
    timestamp: datetime
    source: str = Field(description="SCADA | PLC | OPC-UA | MQTT | Kafka | IoT")
    machines: list[MachineTelemetry]
    weather: Optional[dict[str, Any]] = None
    tariff_price: Optional[float] = None
    battery_soc_pct: Optional[float] = None
    grid_frequency_hz: Optional[float] = None


# ─────────────────────────────────────────────────────────────────────────────
# SCADA Agent Output Models
# ─────────────────────────────────────────────────────────────────────────────

class DetectedAnomaly(BaseModel):
    machine_id: str
    anomaly_type: AnomalyType
    severity: RiskLevel
    value: float
    threshold: float
    deviation_pct: float
    detected_at: datetime
    description: str


class ProcessedMachineTelemetry(BaseModel):
    """Cleaned, validated, normalised machine telemetry"""
    machine_id: str
    machine_name: str
    machine_type: str
    location: str
    status: MachineStatus
    timestamp: datetime

    # Validated metrics
    power_kw: Optional[float] = None
    voltage_v: Optional[float] = None
    current_a: Optional[float] = None
    temperature_c: Optional[float] = None
    vibration_mms: Optional[float] = None
    pressure_bar: Optional[float] = None
    rpm: Optional[float] = None
    motor_current_a: Optional[float] = None
    bearing_temperature_c: Optional[float] = None
    operating_hours: Optional[float] = None

    # Computed
    load_pct: Optional[float] = None
    is_overloaded: bool = False
    is_anomalous: bool = False
    anomalies: list[DetectedAnomaly] = Field(default_factory=list)

    # Moving averages (computed by deterministic layer)
    temperature_ma_5min: Optional[float] = None
    vibration_ma_5min: Optional[float] = None
    power_ma_5min: Optional[float] = None


class PlantState(BaseModel):
    """Structured plant state emitted by the SCADA Agent"""
    session_id: UUID
    plant_id: str
    timestamp: datetime
    total_power_kw: float
    peak_demand_kw: float
    average_load_pct: float
    machines: list[ProcessedMachineTelemetry]
    anomalies: list[DetectedAnomaly]
    demand_spike_detected: bool
    demand_spike_magnitude_kw: Optional[float] = None
    tariff_price: Optional[float] = None
    battery_soc_pct: Optional[float] = None
    weather: Optional[dict[str, Any]] = None
    operational_summary: str = ""   # LLM-generated
    operator_notes: str = ""         # LLM-generated
    top_load_machines: list[str] = Field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Historical / Maintenance Models
# ─────────────────────────────────────────────────────────────────────────────

class MaintenanceRecord(BaseModel):
    record_id: str
    machine_id: str
    maintenance_type: str
    performed_at: datetime
    performed_by: str
    description: str
    parts_replaced: list[str] = Field(default_factory=list)
    downtime_hours: float = 0.0
    cost_usd: float = 0.0


class FailureEvent(BaseModel):
    failure_id: str
    machine_id: str
    failure_mode: str
    occurred_at: datetime
    resolved_at: Optional[datetime] = None
    root_cause: Optional[str] = None
    impact_hours: float = 0.0
    severity: RiskLevel


class HistoricalContext(BaseModel):
    machine_id: str
    maintenance_records: list[MaintenanceRecord] = Field(default_factory=list)
    failure_events: list[FailureEvent] = Field(default_factory=list)
    last_maintenance_date: Optional[datetime] = None
    days_since_maintenance: Optional[int] = None
    total_failure_count: int = 0
    recurring_failure_modes: list[str] = Field(default_factory=list)
    average_mtbf_days: Optional[float] = None    # Mean Time Between Failures


# ─────────────────────────────────────────────────────────────────────────────
# Predictive Maintenance Agent Output Models
# ─────────────────────────────────────────────────────────────────────────────

class VibrationSeverity(BaseModel):
    rms_value: float
    severity_class: str   # ISO 10816 class
    zone: str             # A | B | C | D
    recommendation: str


class HealthScore(BaseModel):
    overall: float = Field(ge=0.0, le=100.0, description="0=failed, 100=perfect")
    vibration_score: float = Field(ge=0.0, le=100.0)
    temperature_score: float = Field(ge=0.0, le=100.0)
    pressure_score: float = Field(ge=0.0, le=100.0)
    electrical_score: float = Field(ge=0.0, le=100.0)
    operating_hours_score: float = Field(ge=0.0, le=100.0)
    trend_penalty: float = Field(default=0.0, description="Penalty for degradation trend")


class RemainingUsefulLife(BaseModel):
    estimated_days: float
    confidence_pct: float = Field(ge=0.0, le=100.0)
    lower_bound_days: float
    upper_bound_days: float
    degradation_rate_per_day: float
    prediction_basis: str


class FailurePrediction(BaseModel):
    failure_mode: str
    probability_pct: float = Field(ge=0.0, le=100.0)
    estimated_time_to_failure_days: Optional[float] = None
    contributing_factors: list[str]
    historical_precedence: bool = False


class MaintenanceRecommendation(BaseModel):
    priority: MaintenancePriority
    action: str
    rationale: str
    estimated_duration_hours: float
    estimated_cost_usd: Optional[float] = None
    parts_needed: list[str] = Field(default_factory=list)
    deadline_days: Optional[int] = None


class MachineHealthAssessment(BaseModel):
    """Complete output from the Predictive Maintenance Agent for one machine"""
    assessment_id: UUID = Field(default_factory=uuid4)
    machine_id: str
    machine_name: str
    assessed_at: datetime

    health_score: HealthScore
    risk_level: RiskLevel
    rul: RemainingUsefulLife
    failure_predictions: list[FailurePrediction]
    recommendations: list[MaintenanceRecommendation]

    # LLM-generated reasoning
    reasoning: str
    degradation_summary: str
    maintenance_report: str

    # Supporting data
    vibration_severity: Optional[VibrationSeverity] = None
    current_alerts: list[str] = Field(default_factory=list)
    knowledge_graph_insights: list[str] = Field(default_factory=list)


# ─────────────────────────────────────────────────────────────────────────────
# Facility Load & BESS Agent Models
# ─────────────────────────────────────────────────────────────────────────────

class CurtailmentOption(BaseModel):
    machine_id: str
    machine_name: str
    action: str                       # e.g., "THROTTLE_20_PCT" | "PAUSE_CYCLE" | "SHED_AUXILIARY"
    power_saved_kw: float
    impact_assessment: str


class FacilityLoadPlan(BaseModel):
    curtailment_options: list[CurtailmentOption] = Field(default_factory=list)
    total_power_saved_kw: float = 0.0
    target_demand_kw: float = 1000.0
    plan_summary: str = ""
    processing_ms: float = 0.0


class BessSchedule(BaseModel):
    current_soc_pct: float = 82.0
    recommended_action: str = "DISCHARGE"  # "DISCHARGE" | "CHARGE" | "STANDBY"
    discharge_power_kw: float = 180.0
    charge_power_kw: float = 0.0
    reasoning: str = ""
    estimated_arbitrage_savings_usd: float = 350.0
    processing_ms: float = 0.0


# ─────────────────────────────────────────────────────────────────────────────
# CFO Orchestration Agent Models
# ─────────────────────────────────────────────────────────────────────────────

class AutoWorkOrder(BaseModel):
    order_id: str = Field(default_factory=lambda: f"WO-{randint(100, 999)}")
    machine_id: str
    machine_name: str
    issue: str
    priority: str = "High"              # High | Medium | Low
    assigned_to: str = "Sarah Jenkins (Senior Reliability Eng)"
    status: str = "In Progress"         # Pending | In Progress | Resolved
    date: str = Field(default_factory=lambda: datetime.utcnow().strftime("%Y-%m-%d"))
    notes: str = ""


class CfoExecutionResult(BaseModel):
    net_estimated_savings_usd: float = 4850.0
    risk_rating: str = "LOW"            # LOW | MEDIUM | HIGH
    auto_executed: bool = True
    executed_actions: list[str] = Field(default_factory=list)
    generated_work_orders: list[AutoWorkOrder] = Field(default_factory=list)
    summary: str = ""
    processing_ms: float = 0.0


# ─────────────────────────────────────────────────────────────────────────────
# LangGraph State
# ─────────────────────────────────────────────────────────────────────────────

class AgentGraphState(BaseModel):
    """Shared state flowing through the LangGraph multi-agent pipeline"""
    session_id: UUID = Field(default_factory=uuid4)
    plant_id: str
    started_at: datetime = Field(default_factory=datetime.utcnow)

    # Input
    raw_telemetry: Optional[RawTelemetryPayload] = None

    # SCADA Agent outputs
    plant_state: Optional[PlantState] = None
    scada_processing_ms: Optional[float] = None
    scada_llm_summary: Optional[str] = None

    energy_tariff_report: Optional["EnergyTariffReport"] = None
    energy_tariff_processing_ms: Optional[float] = None

    # Facility Load Agent outputs
    facility_load_plan: Optional[FacilityLoadPlan] = None
    facility_load_processing_ms: Optional[float] = None

    # BESS Agent outputs
    bess_schedule: Optional[BessSchedule] = None
    bess_processing_ms: Optional[float] = None

    # Predictive Maintenance Agent inputs
    historical_contexts: dict[str, HistoricalContext] = Field(default_factory=dict)
    previous_alerts: list[str] = Field(default_factory=list)

    # Predictive Maintenance Agent outputs
    health_assessments: dict[str, MachineHealthAssessment] = Field(default_factory=dict)
    pm_processing_ms: Optional[float] = None

    # Safety Guard Agent outputs
    safety_decisions: dict[str, "SafetyDecision"] = Field(default_factory=dict)
    hitl_requests: list["HITLRequest"] = Field(default_factory=list)
    safety_processing_ms: Optional[float] = None

    # CFO Orchestration Agent outputs
    cfo_result: Optional[CfoExecutionResult] = None
    cfo_processing_ms: Optional[float] = None

    # Pipeline metadata
    errors: list[str] = Field(default_factory=list)
    completed: bool = False
    completed_at: Optional[datetime] = None


# ─────────────────────────────────────────────────────────────────────────────
# API Request / Response Models
# ─────────────────────────────────────────────────────────────────────────────

class TelemetryProcessRequest(BaseModel):
    payload: RawTelemetryPayload


class TelemetryProcessResponse(BaseModel):
    session_id: UUID
    plant_state: PlantState
    processing_ms: float


class AnalysisRequest(BaseModel):
    machine_id: str
    telemetry: MachineTelemetry
    include_history: bool = True
    include_graph: bool = True


class AnalysisResponse(BaseModel):
    assessment: MachineHealthAssessment
    processing_ms: float


class FullPipelineRequest(BaseModel):
    payload: RawTelemetryPayload
    machine_ids: Optional[list[str]] = None  # None = all machines


class FullPipelineResponse(BaseModel):
    session_id: UUID
    plant_state: PlantState
    assessments: dict[str, MachineHealthAssessment]
    safety_decisions: dict[str, "SafetyDecision"] = Field(default_factory=dict)
    hitl_requests: list["HITLRequest"] = Field(default_factory=list)
    facility_load_plan: Optional[FacilityLoadPlan] = None
    bess_schedule: Optional[BessSchedule] = None
    cfo_result: Optional[CfoExecutionResult] = None
    total_processing_ms: float
    errors: list[str] = Field(default_factory=list)



class HealthResponse(BaseModel):
    status: str
    version: str
    services: dict[str, str]


class EnergyTariffReport(BaseModel):
    """Deterministic tariff and electrical-risk report for a plant."""
    plant_id: str
    timestamp: datetime
    current_bill: float = 0.0
    today_cost: float = 0.0
    weekly_cost: float = 0.0
    monthly_cost: float = 0.0
    projected_monthly_bill: float = 0.0
    tariff_slab: str = "default"
    current_tariff: float = 0.0
    current_power_kw: float = 0.0
    today_energy_kwh: float = 0.0
    peak_detected: bool = False
    peak_value_kw: float = 0.0
    severity: RiskLevel = RiskLevel.LOW
    predicted_overload: bool = False
    risk_level: RiskLevel = RiskLevel.LOW
    predicted_demand_kw: float = 0.0
    remaining_cost: float = 0.0
    power_factor_penalty: float = 0.0
    recommendations: list[str] = Field(default_factory=list)
    alerts: list[str] = Field(default_factory=list)
    executive_summary: str = ""
    processing_time_ms: float = 0.0
    peak_events: list[dict[str, Any]] = Field(default_factory=list)
    cost_per_machine: dict[str, float] = Field(default_factory=dict)
    cost_per_department: dict[str, float] = Field(default_factory=dict)
    interval_energy_kwh: float = 0.0


# ─────────────────────────────────────────────────────────────────────────────
# Safety Guard Agent Models
# ─────────────────────────────────────────────────────────────────────────────

class SafetyDecision(BaseModel):
    """Result of the Safety Guard Agent's evaluation of a PM recommendation."""
    decision_id: str = Field(default_factory=lambda: str(uuid4()))
    machine_id: str
    machine_name: str
    action: str                          # The recommended maintenance action
    verdict: SafetyVerdict               # APPROVED / VETOED / HITL_REQUIRED
    risk_score: float                    # 0-100 (Gemini-calculated)
    rationale: str                       # Gemini's explanation
    estimated_savings_usd: float = 0.0  # Dollar value if action is executed
    estimated_downtime_hours: float = 0.0
    veto_reason: Optional[str] = None   # Populated if VETOED
    evaluated_at: datetime = Field(default_factory=datetime.utcnow)


class HITLRequest(BaseModel):
    """A Human-in-the-Loop approval request for a high-risk action."""
    request_id: str = Field(default_factory=lambda: str(uuid4()))
    machine_id: str
    machine_name: str
    action: str
    risk_score: float
    risk_level: RiskLevel
    rationale: str
    estimated_savings_usd: float
    estimated_downtime_hours: float
    deadline_seconds: int = 60           # Auto-reject after this timeout
    status: str = "PENDING"             # PENDING / APPROVED / REJECTED / TIMED_OUT
    created_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = None


class HITLApprovalRequest(BaseModel):
    """API body for human approving/rejecting a HITL request."""
    approved_by: str = "control_room_operator"
    notes: Optional[str] = None
