/**
 * API service for communicating with the Industrial IoT Multi-Agent Platform FastAPI backend.
 */

const API_BASE = '/api';

/**
 * Generate sample telemetry payload for testing full pipeline.
 */
export function generateSamplePayload(plantId = 'PLANT-ALPHA-01') {
  return {
    plant_id: plantId,
    timestamp: new Date().toISOString(),
    source: 'simulated_scada_stream',
    tariff_price: 0.28,
    battery_soc_pct: 82.0,
    grid_frequency_hz: 60.0,
    machines: [
      {
        machine_id: 'MCH-COOLING-TOWER-01',
        machine_name: 'Cooling Tower Fan #1',
        machine_type: 'COOLING_TOWER',
        location: 'HVAC Bay A',
        status: 'RUNNING',
        timestamp: new Date().toISOString(),
        power_kw: 145.2,
        voltage_v: 480.0,
        current_a: 175.0,
        frequency_hz: 60.0,
        vibration_mms: 8.9, // Spike triggers warning/critical anomaly
        temperature_c: 84.5,
        pressure_bar: 3.2,
        rpm: 1750,
        motor_current_a: 198.0,
        bearing_temperature_c: 88.0,
        operating_hours: 4120,
        efficiency_pct: 78.4,
      },
      {
        machine_id: 'MCH-FEED-PUMP-01',
        machine_name: 'Boiler Feed Pump Alpha',
        machine_type: 'PUMP',
        location: 'Pump Station 2',
        status: 'RUNNING',
        timestamp: new Date().toISOString(),
        power_kw: 210.0,
        voltage_v: 480.0,
        current_a: 253.0,
        frequency_hz: 60.0,
        vibration_mms: 2.1,
        temperature_c: 72.0,
        pressure_bar: 8.5,
        rpm: 2950,
        motor_current_a: 255.0,
        bearing_temperature_c: 74.0,
        operating_hours: 2890,
        efficiency_pct: 91.2,
      },
      {
        machine_id: 'MCH-COMPRESSOR-02',
        machine_name: 'Air Compressor Beta',
        machine_type: 'COMPRESSOR',
        location: 'Compressor House',
        status: 'RUNNING',
        timestamp: new Date().toISOString(),
        power_kw: 310.5,
        voltage_v: 480.0,
        current_a: 374.0,
        frequency_hz: 60.0,
        vibration_mms: 5.4,
        temperature_c: 92.0,
        pressure_bar: 7.8,
        rpm: 3550,
        motor_current_a: 390.0,
        bearing_temperature_c: 94.0,
        operating_hours: 6300,
        efficiency_pct: 82.1,
      },
      {
        machine_id: 'MCH-STAMPING-PRESS-01',
        machine_name: 'Heavy Hydraulic Press X',
        machine_type: 'PRESS',
        location: 'Stamping Hall',
        status: 'RUNNING',
        timestamp: new Date().toISOString(),
        power_kw: 180.0,
        voltage_v: 480.0,
        current_a: 216.0,
        frequency_hz: 60.0,
        vibration_mms: 1.2,
        temperature_c: 62.0,
        pressure_bar: 15.0,
        rpm: 1200,
        motor_current_a: 220.0,
        bearing_temperature_c: 64.0,
        operating_hours: 1940,
        efficiency_pct: 94.5,
      },
    ],
  };
}

/**
 * Execute full multi-agent LangGraph pipeline (SCADA -> EnergyTariff -> PM -> SafetyGuard).
 */
export async function runFullPipeline(payload = generateSamplePayload()) {
  const res = await fetch(`${API_BASE}/predictive-maintenance/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload }),
  });
  if (!res.ok) {
    throw new Error(`Pipeline API error ${res.status}: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Process SCADA telemetry only.
 */
export async function processTelemetry(payload = generateSamplePayload()) {
  const res = await fetch(`${API_BASE}/telemetry/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload }),
  });
  if (!res.ok) {
    throw new Error(`Telemetry API error ${res.status}`);
  }
  return await res.json();
}

/**
 * Fetch latest telemetry for a plant.
 */
export async function getLatestTelemetry(plantId = 'PLANT-ALPHA-01') {
  const res = await fetch(`${API_BASE}/telemetry/latest?plant_id=${plantId}`);
  if (!res.ok) return null;
  return await res.json();
}

/**
 * Fetch pending Safety Guard HITL requests.
 */
export async function getPendingHitl() {
  const res = await fetch(`${API_BASE}/safety/pending`);
  if (!res.ok) return [];
  return await res.json();
}

/**
 * Fetch Safety Guard audit history.
 */
export async function getSafetyHistory() {
  const res = await fetch(`${API_BASE}/safety/history`);
  if (!res.ok) return [];
  return await res.json();
}

/**
 * Fetch Safety Guard aggregate stats.
 */
export async function getSafetyStats() {
  const res = await fetch(`${API_BASE}/safety/stats`);
  if (!res.ok) return null;
  return await res.json();
}

/**
 * Human operator approves a HITL request.
 */
export async function approveHitl(requestId, approvedBy = 'control_room_operator') {
  const res = await fetch(`${API_BASE}/safety/approve/${requestId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approved_by: approvedBy }),
  });
  if (!res.ok) {
    throw new Error(`Failed to approve HITL request: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Human operator rejects a HITL request.
 */
export async function rejectHitl(requestId, approvedBy = 'control_room_operator') {
  const res = await fetch(`${API_BASE}/safety/reject/${requestId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approved_by: approvedBy }),
  });
  if (!res.ok) {
    throw new Error(`Failed to reject HITL request: ${res.statusText}`);
  }
  return await res.json();
}

/**
 * Check backend system health.
 */
export async function checkSystemHealth() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) return { status: 'offline' };
  return await res.json();
}

/**
 * Send user query to AI Voice Agent (Gemini 2.5 Flash + ElevenLabs TTS).
 */
export async function sendVoiceQuery(query, plantContext = null) {
  const res = await fetch(`${API_BASE}/voice/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, plant_context: plantContext }),
  });
  if (!res.ok) {
    throw new Error(`Voice API error ${res.status}: ${res.statusText}`);
  }
  return await res.json();
}

