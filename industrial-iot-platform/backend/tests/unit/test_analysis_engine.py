"""
Unit tests for the deterministic analysis engine.
"""
import pytest
from datetime import datetime

from backend.core.analysis_engine import (
    calculate_health_score,
    classify_vibration,
    detect_anomalies,
    detect_demand_spike,
    estimate_rul,
    health_to_risk_level,
    predict_failures,
    temperature_score,
    vibration_score,
)
from backend.models.schemas import (
    MachineTelemetry,
    MachineStatus,
    RiskLevel,
)


def make_telemetry(**kwargs) -> MachineTelemetry:
    defaults = dict(
        machine_id="M001",
        machine_name="Test Motor",
        machine_type="Motor",
        location="Zone A",
        status=MachineStatus.RUNNING,
        timestamp=datetime.utcnow(),
        vibration_mms=1.0,
        temperature_c=60.0,
        pressure_bar=5.0,
        voltage_v=400.0,
        current_a=50.0,
        operating_hours=10000.0,
    )
    defaults.update(kwargs)
    return MachineTelemetry(**defaults)


class TestVibrationScore:
    def test_healthy_vibration(self):
        assert vibration_score(0.5) == 100.0

    def test_zone_a_upper(self):
        score = vibration_score(1.5)
        assert 90 < score <= 100

    def test_zone_b(self):
        score = vibration_score(3.0)
        assert 75 <= score < 100

    def test_zone_c(self):
        score = vibration_score(5.0)
        assert 35 <= score < 75

    def test_zone_d(self):
        score = vibration_score(9.0)
        assert 0 <= score < 35


class TestTemperatureScore:
    def test_normal_temperature(self):
        assert temperature_score(60.0) == 100.0

    def test_warning_temperature(self):
        score = temperature_score(82.0)
        assert 80 <= score < 100

    def test_critical_temperature(self):
        score = temperature_score(96.0)
        assert 0 <= score < 80


class TestVibrationClassification:
    def test_zone_a(self):
        result = classify_vibration(0.5)
        assert result.zone == "A"

    def test_zone_b(self):
        result = classify_vibration(3.0)
        assert result.zone == "B"

    def test_zone_c(self):
        result = classify_vibration(5.0)
        assert result.zone == "C"

    def test_zone_d(self):
        result = classify_vibration(8.0)
        assert result.zone == "D"


class TestHealthScore:
    def test_healthy_machine(self):
        t = make_telemetry()
        score = calculate_health_score(t)
        assert score.overall > 85.0

    def test_critical_machine(self):
        t = make_telemetry(
            vibration_mms=12.0,
            temperature_c=100.0,
            pressure_bar=11.0,
            operating_hours=42000.0,
        )
        score = calculate_health_score(t)
        assert score.overall < 50.0

    def test_score_bounds(self):
        t = make_telemetry()
        score = calculate_health_score(t)
        assert 0.0 <= score.overall <= 100.0
        assert 0.0 <= score.vibration_score <= 100.0
        assert 0.0 <= score.temperature_score <= 100.0


class TestRUL:
    def test_rul_basic(self):
        from backend.models.schemas import HealthScore
        hs = HealthScore(
            overall=75.0,
            vibration_score=80.0,
            temperature_score=90.0,
            pressure_score=85.0,
            electrical_score=95.0,
            operating_hours_score=70.0,
        )
        rul = estimate_rul(hs, operating_hours=10000.0)
        assert rul.estimated_days > 0
        assert 0 < rul.confidence_pct <= 100

    def test_rul_low_health(self):
        from backend.models.schemas import HealthScore
        hs = HealthScore(
            overall=35.0,
            vibration_score=30.0,
            temperature_score=40.0,
            pressure_score=50.0,
            electrical_score=60.0,
            operating_hours_score=40.0,
        )
        rul = estimate_rul(hs, operating_hours=35000.0)
        assert rul.estimated_days >= 0


class TestAnomalyDetection:
    def test_no_anomalies_healthy(self):
        t = make_telemetry()
        anomalies = detect_anomalies(t)
        assert len(anomalies) == 0

    def test_vibration_anomaly(self):
        t = make_telemetry(vibration_mms=6.0)
        anomalies = detect_anomalies(t)
        assert any(a.anomaly_type.value == "VIBRATION_SPIKE" for a in anomalies)

    def test_temperature_anomaly(self):
        t = make_telemetry(temperature_c=85.0)
        anomalies = detect_anomalies(t)
        assert any(a.anomaly_type.value == "TEMPERATURE_HIGH" for a in anomalies)


class TestRiskLevel:
    def test_low_risk(self):
        assert health_to_risk_level(90.0) == RiskLevel.LOW

    def test_medium_risk(self):
        assert health_to_risk_level(75.0) == RiskLevel.MEDIUM

    def test_high_risk(self):
        assert health_to_risk_level(60.0) == RiskLevel.HIGH

    def test_critical_risk(self):
        assert health_to_risk_level(30.0) == RiskLevel.CRITICAL


class TestDemandSpike:
    def test_no_spike(self):
        spike, mag = detect_demand_spike(100.0, 95.0)
        assert spike is False

    def test_spike_detected(self):
        spike, mag = detect_demand_spike(130.0, 100.0)
        assert spike is True
        assert mag == 30.0
