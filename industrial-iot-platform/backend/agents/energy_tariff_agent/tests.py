from datetime import datetime, timedelta
from backend.agents.energy_tariff_agent.analysis import calculate_current_bill, calculate_total_tariff, detect_electrical_events, detect_voltage_anomaly, estimate_interval_energy
def test_slab_tariff(): assert calculate_total_tariff(150, [{"up_to_kwh": 100, "rate": 1}, {"up_to_kwh": None, "rate": 2}])[0] == 200
def test_bill_and_voltage():
    assert calculate_current_bill(10, 0, {"slabs": [{"up_to_kwh": None, "rate": 1}]})["total"] == 10
    assert detect_voltage_anomaly(260, 230)

def test_interval_energy_integrates_power():
    now = datetime.now()
    assert estimate_interval_energy(20, 10, now - timedelta(minutes=30), now) == 7.5

def test_electrical_event_detection():
    events = detect_electrical_events({"power_kw": 40, "current_a": 50, "voltage_v": 260, "frequency_hz": 50, "power_factor": .75}, {"power_kw": 10, "current_a": 10}, datetime.now())
    assert {event["event_type"] for event in events} >= {"power_spike", "current_spike", "voltage_v_anomaly", "power_factor_degradation"}
