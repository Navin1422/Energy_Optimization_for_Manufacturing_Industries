from datetime import datetime
from backend.agents.energy_tariff_agent.analysis import calculate_current_bill, calculate_total_tariff, detect_voltage_anomaly
def test_slab_tariff(): assert calculate_total_tariff(150, [{"up_to_kwh": 100, "rate": 1}, {"up_to_kwh": None, "rate": 2}])[0] == 200
def test_bill_and_voltage():
    assert calculate_current_bill(10, 0, {"slabs": [{"up_to_kwh": None, "rate": 1}]})["total"] == 10
    assert detect_voltage_anomaly(260, 230)
