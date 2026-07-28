// TypeScript interfaces matching backend Pydantic models exactly

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type MaintenancePriority = 'ROUTINE' | 'SCHEDULED' | 'URGENT' | 'EMERGENCY'
export type MachineStatus = 'RUNNING' | 'IDLE' | 'FAULT' | 'MAINTENANCE' | 'OFFLINE'
export type AnomalyType =
  | 'VIBRATION_SPIKE'
  | 'TEMPERATURE_HIGH'
  | 'PRESSURE_ABNORMAL'
  | 'CURRENT_OVERLOAD'
  | 'RPM_DEVIATION'
  | 'MISSING_DATA'
  | 'DEMAND_SPIKE'
  | 'LOAD_IMBALANCE'

export type SafetyVerdict = 'APPROVED' | 'VETOED' | 'HITL_REQUIRED'

// ─── Telemetry ────────────────────────────────────────────────────────────────

export interface MachineTelemetry {
  machine_id: string
  machine_name: string
  machine_type: string
  location: string
  status: MachineStatus
  timestamp: string
  power_kw?: number
  voltage_v?: number
  current_a?: number
  frequency_hz?: number
  vibration_mms?: number
  temperature_c?: number
  pressure_bar?: number
  rpm?: number
  motor_current_a?: number
  bearing_temperature_c?: number
  operating_hours?: number
  efficiency_pct?: number
  ambient_temperature_c?: number
  humidity_pct?: number
}

export interface RawTelemetryPayload {
  session_id?: string
  plant_id: string
  timestamp: string
  source: string
  machines: MachineTelemetry[]
  weather?: Record<string, unknown>
  tariff_price?: number
  battery_soc_pct?: number
  grid_frequency_hz?: number
}

// ─── SCADA Output ─────────────────────────────────────────────────────────────

export interface DetectedAnomaly {
  machine_id: string
  anomaly_type: AnomalyType
  severity: RiskLevel
  value: number
  threshold: number
  deviation_pct: number
  detected_at: string
  description: string
}

export interface ProcessedMachineTelemetry {
  machine_id: string
  machine_name: string
  machine_type: string
  location: string
  status: MachineStatus
  timestamp: string
  power_kw?: number
  voltage_v?: number
  current_a?: number
  temperature_c?: number
  vibration_mms?: number
  pressure_bar?: number
  rpm?: number
  motor_current_a?: number
  bearing_temperature_c?: number
  operating_hours?: number
  load_pct?: number
  is_overloaded: boolean
  is_anomalous: boolean
  anomalies: DetectedAnomaly[]
}

export interface PlantState {
  session_id: string
  plant_id: string
  timestamp: string
  total_power_kw: number
  peak_demand_kw: number
  average_load_pct: number
  machines: ProcessedMachineTelemetry[]
  anomalies: DetectedAnomaly[]
  demand_spike_detected: boolean
  demand_spike_magnitude_kw?: number
  tariff_price?: number
  battery_soc_pct?: number
  weather?: Record<string, unknown>
  operational_summary: string
  operator_notes: string
  top_load_machines: string[]
}

// ─── Predictive Maintenance Output ───────────────────────────────────────────

export interface HealthScore {
  overall: number
  vibration_score: number
  temperature_score: number
  pressure_score: number
  electrical_score: number
  operating_hours_score: number
  trend_penalty: number
}

export interface RemainingUsefulLife {
  estimated_days: number
  confidence_pct: number
  lower_bound_days: number
  upper_bound_days: number
  degradation_rate_per_day: number
  prediction_basis: string
}

export interface FailurePrediction {
  failure_mode: string
  probability_pct: number
  estimated_time_to_failure_days?: number
  contributing_factors: string[]
  historical_precedence: boolean
}

export interface MaintenanceRecommendation {
  priority: MaintenancePriority
  action: string
  rationale: string
  estimated_duration_hours: number
  estimated_cost_usd?: number
  parts_needed: string[]
  deadline_days?: number
}

export interface VibrationSeverity {
  rms_value: number
  severity_class: string
  zone: string
  recommendation: string
}

export interface MachineHealthAssessment {
  assessment_id: string
  machine_id: string
  machine_name: string
  assessed_at: string
  health_score: HealthScore
  risk_level: RiskLevel
  rul: RemainingUsefulLife
  failure_predictions: FailurePrediction[]
  recommendations: MaintenanceRecommendation[]
  reasoning: string
  degradation_summary: string
  maintenance_report: string
  vibration_severity?: VibrationSeverity
  current_alerts: string[]
  knowledge_graph_insights: string[]
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface FullPipelineResponse {
  session_id: string
  plant_state: PlantState
  assessments: Record<string, MachineHealthAssessment>
  safety_decisions: Record<string, SafetyDecision>
  hitl_requests: HITLRequest[]
  total_processing_ms: number
  errors: string[]
}

export interface TelemetryProcessResponse {
  session_id: string
  plant_state: PlantState
  processing_ms: number
}

export interface AnalysisResponse {
  assessment: MachineHealthAssessment
  processing_ms: number
}

export interface HealthTrendEntry {
  timestamp: string
  health_score: number
  risk_level: RiskLevel
}

export interface HealthTrendResponse {
  machine_id: string
  trend: HealthTrendEntry[]
}

export interface SystemHealthResponse {
  status: string
  version: string
  services: Record<string, string>
}

// ─── Safety Guard Agent Types ────────────────────────────────────────────────────────

export interface SafetyDecision {
  decision_id: string
  machine_id: string
  machine_name: string
  action: string
  verdict: SafetyVerdict
  risk_score: number
  rationale: string
  estimated_savings_usd: number
  estimated_downtime_hours: number
  veto_reason: string | null
  evaluated_at: string
}

export interface HITLRequest {
  request_id: string
  machine_id: string
  machine_name: string
  action: string
  risk_score: number
  risk_level: RiskLevel
  rationale: string
  estimated_savings_usd: number
  estimated_downtime_hours: number
  deadline_seconds: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'TIMED_OUT'
  created_at: string
  resolved_at: string | null
  resolved_by: string | null
}

export interface SafetyStatsResponse {
  total_hitl_requests: number
  pending: number
  approved: number
  rejected: number
  timed_out: number
  active_ws_connections: number
}
