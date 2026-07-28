import sys
import unittest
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
    HealthScore,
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


class TestAnalysisEngine(unittest.TestCase):
    def test_vibration_score(self):
        self.assertEqual(vibration_score(0.5), 100.0)
        self.assertTrue(75 <= vibration_score(3.0) < 100)
        self.assertTrue(35 <= vibration_score(5.0) < 75)
        self.assertTrue(0 <= vibration_score(9.0) < 35)

    def test_temperature_score(self):
        self.assertEqual(temperature_score(60.0), 100.0)
        self.assertTrue(80 <= temperature_score(82.0) < 100)
        self.assertTrue(0 <= temperature_score(96.0) < 80)

    def test_vibration_classification(self):
        self.assertEqual(classify_vibration(0.5).zone, "A")
        self.assertEqual(classify_vibration(3.0).zone, "B")
        self.assertEqual(classify_vibration(5.0).zone, "C")
        self.assertEqual(classify_vibration(8.0).zone, "D")

    def test_health_score(self):
        t = make_telemetry()
        score = calculate_health_score(t)
        self.assertTrue(score.overall > 85.0)

        t_crit = make_telemetry(vibration_mms=12.0, temperature_c=100.0)
        score_crit = calculate_health_score(t_crit)
        self.assertTrue(score_crit.overall < 50.0)

    test_rul_basic = lambda self: self.assertTrue(
        estimate_rul(
            HealthScore(
                overall=75.0,
                vibration_score=80.0,
                temperature_score=90.0,
                pressure_score=85.0,
                electrical_score=95.0,
                operating_hours_score=70.0,
            ),
            operating_hours=10000.0,
        ).estimated_days > 0
    )

    def test_anomalies(self):
        t_healthy = make_telemetry()
        self.assertEqual(len(detect_anomalies(t_healthy)), 0)

        t_vib = make_telemetry(vibration_mms=6.0)
        anomalies = detect_anomalies(t_vib)
        self.assertTrue(any(a.anomaly_type.value == "VIBRATION_SPIKE" for a in anomalies))

    def test_risk_level(self):
        self.assertEqual(health_to_risk_level(90.0), RiskLevel.LOW)
        self.assertEqual(health_to_risk_level(75.0), RiskLevel.MEDIUM)
        self.assertEqual(health_to_risk_level(60.0), RiskLevel.HIGH)
        self.assertEqual(health_to_risk_level(30.0), RiskLevel.CRITICAL)

    def test_demand_spike(self):
        spike, mag = detect_demand_spike(130.0, 100.0)
        self.assertTrue(spike)
        self.assertEqual(mag, 30.0)


if __name__ == "__main__":
    unittest.main()
