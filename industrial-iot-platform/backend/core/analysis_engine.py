"""
Deterministic Python analysis engine.

All critical calculations (health score, RUL, anomaly detection, vibration
severity, trend detection) happen here — BEFORE any LLM is involved.
The LLM only receives already-processed structured data.
"""
from __future__ import annotations

import math
import statistics
from datetime import datetime
from typing import Optional

from backend.models.schemas import (
    AnomalyType,
    DetectedAnomaly,
    FailurePrediction,
    HealthScore,
    MachineTelemetry,
    MaintenancePriority,
    MaintenanceRecommendation,
    ProcessedMachineTelemetry,
    RemainingUsefulLife,
    RiskLevel,
    VibrationSeverity,
)
from backend.core.config import settings
from backend.core.logging_config import logger


# ─────────────────────────────────────────────────────────────────────────────
# Constants (ISO / IEC standards)
# ─────────────────────────────────────────────────────────────────────────────

# ISO 10816 vibration severity (mm/s RMS) — Zone A/B/C/D
VIBRATION_ZONES = [
    (0.0,  0.71, "A", "Good — New machines"),
    (0.71, 1.80, "A", "Good — Acceptable"),
    (1.80, 4.50, "B", "Satisfactory — Long-term operation"),
    (4.50, 7.10, "C", "Unsatisfactory — Short-term only"),
    (7.10, 11.2, "D", "Unacceptable — Shutdown risk"),
    (11.2, 9999, "D", "Unacceptable — Immediate shutdown"),
]

# Bearing temperature thresholds (°C)
BEARING_TEMP_NORMAL = 70.0
BEARING_TEMP_WARNING = 85.0
BEARING_TEMP_CRITICAL = 100.0

# Motor rated life hours (typical large industrial motor)
MOTOR_RATED_LIFE_HOURS = 40_000.0

# MTBF assumption for new machines (days)
DEFAULT_MTBF_DAYS = 365.0

# Weights for health score composite calculation
HEALTH_WEIGHTS = {
    "vibration":  0.30,
    "temperature": 0.25,
    "pressure":   0.15,
    "electrical": 0.15,
    "hours":      0.15,
}


# ─────────────────────────────────────────────────────────────────────────────
# Vibration Analysis (ISO 10816)
# ─────────────────────────────────────────────────────────────────────────────

def classify_vibration(rms_mms: float) -> VibrationSeverity:
    for lo, hi, zone, label in VIBRATION_ZONES:
        if lo <= rms_mms < hi:
            rec_map = {
                "A": "Vibration within acceptable limits. Continue normal monitoring.",
                "B": "Vibration satisfactory. Monitor closely on weekly basis.",
                "C": "Vibration unsatisfactory. Schedule inspection within 7 days.",
                "D": "Vibration critically high. Immediate inspection required. Consider shutdown.",
            }
            return VibrationSeverity(
                rms_value=rms_mms,
                severity_class=label,
                zone=zone,
                recommendation=rec_map.get(zone, "Unknown"),
            )
    return VibrationSeverity(
        rms_value=rms_mms,
        severity_class="Unknown",
        zone="D",
        recommendation="Unable to classify — treat as critical.",
    )


def vibration_score(rms_mms: float) -> float:
    """Convert vibration RMS to a 0-100 health sub-score."""
    if rms_mms <= 1.80:
        return 100.0
    if rms_mms <= 4.50:
        return 100.0 - (rms_mms - 1.80) / (4.50 - 1.80) * 25.0
    if rms_mms <= 7.10:
        return 75.0 - (rms_mms - 4.50) / (7.10 - 4.50) * 40.0
    if rms_mms <= 11.2:
        return 35.0 - (rms_mms - 7.10) / (11.2 - 7.10) * 30.0
    return max(0.0, 5.0 - (rms_mms - 11.2) * 2)


# ─────────────────────────────────────────────────────────────────────────────
# Temperature Analysis
# ─────────────────────────────────────────────────────────────────────────────

def temperature_score(temp_c: float, rated_max: float = 95.0) -> float:
    """Convert temperature to 0-100 health sub-score."""
    if temp_c <= rated_max * 0.70:
        return 100.0
    if temp_c <= rated_max * 0.85:
        ratio = (temp_c - rated_max * 0.70) / (rated_max * 0.85 - rated_max * 0.70)
        return 100.0 - ratio * 20.0
    if temp_c <= rated_max:
        ratio = (temp_c - rated_max * 0.85) / (rated_max * 0.15)
        return 80.0 - ratio * 50.0
    # Exceeded rated max
    excess = temp_c - rated_max
    return max(0.0, 30.0 - excess * 3.0)


# ─────────────────────────────────────────────────────────────────────────────
# Pressure Analysis
# ─────────────────────────────────────────────────────────────────────────────

def pressure_score(pressure_bar: float, rated_max: float = 10.0) -> float:
    if pressure_bar <= rated_max * 0.75:
        return 100.0
    if pressure_bar <= rated_max * 0.90:
        ratio = (pressure_bar - rated_max * 0.75) / (rated_max * 0.15)
        return 100.0 - ratio * 20.0
    if pressure_bar <= rated_max:
        ratio = (pressure_bar - rated_max * 0.90) / (rated_max * 0.10)
        return 80.0 - ratio * 40.0
    excess = pressure_bar - rated_max
    return max(0.0, 40.0 - excess * 10.0)


# ─────────────────────────────────────────────────────────────────────────────
# Electrical Analysis
# ─────────────────────────────────────────────────────────────────────────────

def electrical_score(
    voltage_v: Optional[float],
    current_a: Optional[float],
    rated_voltage: float = 400.0,
    rated_current: float = 100.0,
) -> float:
    scores = []
    if voltage_v is not None:
        deviation_pct = abs(voltage_v - rated_voltage) / rated_voltage * 100
        if deviation_pct <= 5.0:
            scores.append(100.0)
        elif deviation_pct <= 10.0:
            scores.append(100.0 - (deviation_pct - 5.0) / 5.0 * 30.0)
        else:
            scores.append(max(0.0, 70.0 - (deviation_pct - 10.0) * 5.0))
    if current_a is not None:
        overload_ratio = current_a / rated_current
        if overload_ratio <= 1.0:
            scores.append(100.0)
        elif overload_ratio <= 1.1:
            scores.append(100.0 - (overload_ratio - 1.0) / 0.1 * 30.0)
        else:
            scores.append(max(0.0, 70.0 - (overload_ratio - 1.1) * 200.0))
    return statistics.mean(scores) if scores else 100.0


# ─────────────────────────────────────────────────────────────────────────────
# Operating Hours Analysis
# ─────────────────────────────────────────────────────────────────────────────

def operating_hours_score(hours: float, rated_life: float = MOTOR_RATED_LIFE_HOURS) -> float:
    ratio = hours / rated_life
    if ratio <= 0.50:
        return 100.0
    if ratio <= 0.75:
        return 100.0 - (ratio - 0.50) / 0.25 * 20.0
    if ratio <= 0.90:
        return 80.0 - (ratio - 0.75) / 0.15 * 35.0
    if ratio <= 1.0:
        return 45.0 - (ratio - 0.90) / 0.10 * 35.0
    return max(0.0, 10.0 - (ratio - 1.0) * 50.0)


# ─────────────────────────────────────────────────────────────────────────────
# Composite Health Score
# ─────────────────────────────────────────────────────────────────────────────

def calculate_health_score(telemetry: MachineTelemetry) -> HealthScore:
    vib_s = vibration_score(telemetry.vibration_mms) if telemetry.vibration_mms is not None else 100.0
    tmp_s = temperature_score(telemetry.temperature_c) if telemetry.temperature_c is not None else 100.0
    prs_s = pressure_score(telemetry.pressure_bar) if telemetry.pressure_bar is not None else 100.0
    elc_s = electrical_score(telemetry.voltage_v, telemetry.current_a)
    hrs_s = operating_hours_score(telemetry.operating_hours) if telemetry.operating_hours is not None else 100.0

    overall = (
        vib_s * HEALTH_WEIGHTS["vibration"]
        + tmp_s * HEALTH_WEIGHTS["temperature"]
        + prs_s * HEALTH_WEIGHTS["pressure"]
        + elc_s * HEALTH_WEIGHTS["electrical"]
        + hrs_s * HEALTH_WEIGHTS["hours"]
    )

    # Apply trend penalty based on bearing temperature if available
    trend_penalty = 0.0
    if telemetry.bearing_temperature_c and telemetry.bearing_temperature_c > BEARING_TEMP_WARNING:
        trend_penalty = (telemetry.bearing_temperature_c - BEARING_TEMP_WARNING) / BEARING_TEMP_WARNING * 10.0

    overall = max(0.0, min(100.0, overall - trend_penalty))

    return HealthScore(
        overall=round(overall, 2),
        vibration_score=round(vib_s, 2),
        temperature_score=round(tmp_s, 2),
        pressure_score=round(prs_s, 2),
        electrical_score=round(elc_s, 2),
        operating_hours_score=round(hrs_s, 2),
        trend_penalty=round(trend_penalty, 2),
    )


# ─────────────────────────────────────────────────────────────────────────────
# Remaining Useful Life Estimation
# ─────────────────────────────────────────────────────────────────────────────

def estimate_rul(
    health_score: HealthScore,
    operating_hours: Optional[float],
    historical_degradation_rate: Optional[float] = None,
) -> RemainingUsefulLife:
    """
    Estimate RUL using a linear degradation model.
    degradation_rate = health loss per day (from history or estimated).
    """
    current_health = health_score.overall
    failure_threshold = 30.0   # Machine is "failed" below 30

    # Estimate degradation rate
    if historical_degradation_rate and historical_degradation_rate > 0:
        deg_rate = historical_degradation_rate
        basis = "Historical degradation rate from maintenance records"
    elif operating_hours:
        # Infer rate from operating hours
        assumed_start_health = 100.0
        elapsed_days = operating_hours / 24.0
        if elapsed_days > 0:
            deg_rate = max(0.001, (assumed_start_health - current_health) / elapsed_days)
        else:
            deg_rate = 0.01
        basis = "Inferred from operating hours and current health"
    else:
        # Conservative default: 0.1% per day
        deg_rate = 0.10
        basis = "Default conservative estimate (no historical data)"

    if deg_rate <= 0:
        deg_rate = 0.001

    rul_days = (current_health - failure_threshold) / deg_rate

    # Add uncertainty bounds
    confidence = 70.0
    if historical_degradation_rate:
        confidence = 85.0
    lower = max(0.0, rul_days * 0.7)
    upper = rul_days * 1.4

    return RemainingUsefulLife(
        estimated_days=round(max(0.0, rul_days), 1),
        confidence_pct=confidence,
        lower_bound_days=round(lower, 1),
        upper_bound_days=round(upper, 1),
        degradation_rate_per_day=round(deg_rate, 4),
        prediction_basis=basis,
    )


# ─────────────────────────────────────────────────────────────────────────────
# Risk Level from Health Score
# ─────────────────────────────────────────────────────────────────────────────

def health_to_risk_level(health_score: float) -> RiskLevel:
    if health_score >= 80.0:
        return RiskLevel.LOW
    if health_score >= settings.health_score_warning:
        return RiskLevel.MEDIUM
    if health_score >= settings.health_score_critical:
        return RiskLevel.HIGH
    return RiskLevel.CRITICAL


# ─────────────────────────────────────────────────────────────────────────────
# Anomaly Detection
# ─────────────────────────────────────────────────────────────────────────────

def detect_anomalies(telemetry: MachineTelemetry) -> list[DetectedAnomaly]:
    anomalies: list[DetectedAnomaly] = []
    ts = telemetry.timestamp

    def _add(atype: AnomalyType, value: float, threshold: float, desc: str) -> None:
        dev = (value - threshold) / threshold * 100.0
        severity = (
            RiskLevel.CRITICAL if dev > 50 else
            RiskLevel.HIGH if dev > 25 else
            RiskLevel.MEDIUM
        )
        anomalies.append(DetectedAnomaly(
            machine_id=telemetry.machine_id,
            anomaly_type=atype,
            severity=severity,
            value=value,
            threshold=threshold,
            deviation_pct=round(dev, 2),
            detected_at=ts,
            description=desc,
        ))

    if telemetry.vibration_mms is not None and telemetry.vibration_mms > settings.vibration_warning_threshold:
        _add(
            AnomalyType.VIBRATION_SPIKE,
            telemetry.vibration_mms,
            settings.vibration_warning_threshold,
            f"Vibration {telemetry.vibration_mms:.2f} mm/s exceeds warning threshold {settings.vibration_warning_threshold} mm/s",
        )

    if telemetry.temperature_c is not None and telemetry.temperature_c > settings.temperature_warning_threshold:
        _add(
            AnomalyType.TEMPERATURE_HIGH,
            telemetry.temperature_c,
            settings.temperature_warning_threshold,
            f"Temperature {telemetry.temperature_c:.1f}°C exceeds warning threshold {settings.temperature_warning_threshold}°C",
        )

    if telemetry.pressure_bar is not None and telemetry.pressure_bar > settings.pressure_warning_threshold:
        _add(
            AnomalyType.PRESSURE_ABNORMAL,
            telemetry.pressure_bar,
            settings.pressure_warning_threshold,
            f"Pressure {telemetry.pressure_bar:.2f} bar exceeds warning threshold {settings.pressure_warning_threshold} bar",
        )

    if telemetry.motor_current_a is not None and telemetry.current_a is not None:
        if telemetry.motor_current_a > telemetry.current_a * 1.15:
            _add(
                AnomalyType.CURRENT_OVERLOAD,
                telemetry.motor_current_a,
                telemetry.current_a,
                f"Motor current {telemetry.motor_current_a:.1f}A exceeds rated {telemetry.current_a:.1f}A by >15%",
            )

    return anomalies


# ─────────────────────────────────────────────────────────────────────────────
# Failure Prediction (rule-based heuristics)
# ─────────────────────────────────────────────────────────────────────────────

def predict_failures(
    telemetry: MachineTelemetry,
    health_score: HealthScore,
    rul: RemainingUsefulLife,
) -> list[FailurePrediction]:
    predictions: list[FailurePrediction] = []

    # Bearing failure
    bearing_prob = 0.0
    bearing_factors = []
    if telemetry.vibration_mms and telemetry.vibration_mms > 4.5:
        bearing_prob += 30.0
        bearing_factors.append("High vibration (ISO Zone C+)")
    if telemetry.bearing_temperature_c and telemetry.bearing_temperature_c > 85.0:
        bearing_prob += 25.0
        bearing_factors.append("Elevated bearing temperature")
    if telemetry.operating_hours and telemetry.operating_hours > 25_000:
        bearing_prob += 15.0
        bearing_factors.append("High operating hours (>25,000h)")
    if health_score.vibration_score < 60:
        bearing_prob += 20.0
        bearing_factors.append("Vibration health sub-score below 60")

    if bearing_prob > 0:
        predictions.append(FailurePrediction(
            failure_mode="Bearing Failure",
            probability_pct=min(99.0, bearing_prob),
            estimated_time_to_failure_days=rul.estimated_days * 0.6 if bearing_prob > 50 else None,
            contributing_factors=bearing_factors,
        ))

    # Overheating / insulation breakdown
    thermal_prob = 0.0
    thermal_factors = []
    if telemetry.temperature_c and telemetry.temperature_c > 85.0:
        thermal_prob += 35.0
        thermal_factors.append("Operating temperature above 85°C")
    if health_score.temperature_score < 70:
        thermal_prob += 20.0
        thermal_factors.append("Temperature health sub-score below 70")

    if thermal_prob > 0:
        predictions.append(FailurePrediction(
            failure_mode="Thermal / Insulation Failure",
            probability_pct=min(99.0, thermal_prob),
            estimated_time_to_failure_days=rul.estimated_days * 0.8 if thermal_prob > 40 else None,
            contributing_factors=thermal_factors,
        ))

    # Electrical failure
    if health_score.electrical_score < 70:
        predictions.append(FailurePrediction(
            failure_mode="Electrical / Winding Failure",
            probability_pct=min(99.0, (70.0 - health_score.electrical_score) * 2.0),
            contributing_factors=["Voltage or current deviation detected"],
        ))

    return predictions


# ─────────────────────────────────────────────────────────────────────────────
# Maintenance Recommendations
# ─────────────────────────────────────────────────────────────────────────────

def generate_recommendations(
    health_score: HealthScore,
    rul: RemainingUsefulLife,
    risk_level: RiskLevel,
    failure_predictions: list[FailurePrediction],
) -> list[MaintenanceRecommendation]:
    recs: list[MaintenanceRecommendation] = []

    if risk_level == RiskLevel.CRITICAL:
        recs.append(MaintenanceRecommendation(
            priority=MaintenancePriority.EMERGENCY,
            action="Immediate shutdown and full inspection",
            rationale=f"Health score {health_score.overall:.0f}/100 is critically low. Risk of imminent failure.",
            estimated_duration_hours=8.0,
            deadline_days=0,
        ))

    if risk_level == RiskLevel.HIGH:
        recs.append(MaintenanceRecommendation(
            priority=MaintenancePriority.URGENT,
            action="Schedule urgent maintenance within 48 hours",
            rationale=f"Health score {health_score.overall:.0f}/100 indicates high risk. RUL estimated {rul.estimated_days:.0f} days.",
            estimated_duration_hours=4.0,
            deadline_days=2,
        ))

    if health_score.vibration_score < 70:
        recs.append(MaintenanceRecommendation(
            priority=MaintenancePriority.URGENT if health_score.vibration_score < 50 else MaintenancePriority.SCHEDULED,
            action="Inspect and replace bearings. Check alignment and balance.",
            rationale=f"Vibration health score {health_score.vibration_score:.0f}/100. ISO Zone C or D detected.",
            estimated_duration_hours=6.0,
            parts_needed=["Bearing set", "Alignment tools"],
            deadline_days=7 if health_score.vibration_score < 50 else 30,
        ))

    if health_score.temperature_score < 70:
        recs.append(MaintenanceRecommendation(
            priority=MaintenancePriority.URGENT if health_score.temperature_score < 50 else MaintenancePriority.SCHEDULED,
            action="Check cooling system, clean heat exchangers, verify ventilation",
            rationale=f"Temperature health score {health_score.temperature_score:.0f}/100.",
            estimated_duration_hours=2.0,
            deadline_days=3 if health_score.temperature_score < 50 else 14,
        ))

    if health_score.operating_hours_score < 60:
        recs.append(MaintenanceRecommendation(
            priority=MaintenancePriority.SCHEDULED,
            action="Plan major overhaul / component replacement cycle",
            rationale=f"Operating hours indicate component fatigue. RUL ~{rul.estimated_days:.0f} days.",
            estimated_duration_hours=24.0,
            deadline_days=int(rul.estimated_days * 0.5),
        ))

    if not recs:
        recs.append(MaintenanceRecommendation(
            priority=MaintenancePriority.ROUTINE,
            action="Continue standard preventive maintenance schedule",
            rationale=f"Machine health score {health_score.overall:.0f}/100 is satisfactory.",
            estimated_duration_hours=1.0,
        ))

    return recs


# ─────────────────────────────────────────────────────────────────────────────
# Moving Average Calculation
# ─────────────────────────────────────────────────────────────────────────────

def moving_average(values: list[float], window: int = 5) -> Optional[float]:
    if not values:
        return None
    window_data = values[-window:]
    return round(statistics.mean(window_data), 4)


# ─────────────────────────────────────────────────────────────────────────────
# Demand Spike Detection
# ─────────────────────────────────────────────────────────────────────────────

def detect_demand_spike(
    current_power_kw: float,
    baseline_kw: float,
    spike_threshold_pct: float = 20.0,
) -> tuple[bool, float]:
    """Returns (is_spike, magnitude_kw)"""
    if baseline_kw <= 0:
        return False, 0.0
    deviation_pct = (current_power_kw - baseline_kw) / baseline_kw * 100.0
    if deviation_pct > spike_threshold_pct:
        return True, round(current_power_kw - baseline_kw, 2)
    return False, 0.0


# ─────────────────────────────────────────────────────────────────────────────
# Plant Power Aggregation
# ─────────────────────────────────────────────────────────────────────────────

def aggregate_plant_power(machines: list[MachineTelemetry]) -> dict:
    power_values = [m.power_kw for m in machines if m.power_kw is not None]
    total_kw = sum(power_values)
    top_machines = sorted(
        [(m.machine_id, m.power_kw) for m in machines if m.power_kw],
        key=lambda x: x[1],
        reverse=True,
    )[:5]
    return {
        "total_kw": round(total_kw, 2),
        "machine_count": len(machines),
        "top_consumers": [m for m, _ in top_machines],
        "average_kw": round(total_kw / len(power_values), 2) if power_values else 0.0,
    }
