import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { Layout } from '@/components/layout/Layout'
import { PlantOverview } from '@/components/pages/PlantOverview'
import { MachineOverview } from '@/components/pages/MachineOverview'
import { MachineDetails } from '@/components/pages/MachineDetails'
import { HealthTimeline } from '@/components/pages/HealthTimeline'
import { FailurePredictions } from '@/components/pages/FailurePredictions'
import { MaintenanceQueue } from '@/components/pages/MaintenanceQueue'
import { HealthReport } from '@/components/pages/HealthReport'
import { SafetyGuard } from '@/components/pages/SafetyGuard'
import { HITLApprovalPopup } from '@/components/safety/HITLApprovalPopup'

import { useRunFullPipeline } from '@/hooks/useApi'
import { generateSamplePayload, fallbackPlantState } from '@/lib/mockData'
import type { PlantState, MachineHealthAssessment, SafetyDecision, HITLRequest } from '@/types'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function AppContent() {
  const [plantState, setPlantState] = useState<PlantState>(fallbackPlantState)
  const [assessments, setAssessments] = useState<Record<string, MachineHealthAssessment>>({})
  const [safetyDecisions, setSafetyDecisions] = useState<Record<string, SafetyDecision>>({})
  const [hitlRequests, setHitlRequests] = useState<HITLRequest[]>([])

  const runPipelineMutation = useRunFullPipeline()

  const handleSimulateBatch = async () => {
    const payload = generateSamplePayload()
    try {
      const response = await runPipelineMutation.mutateAsync(payload)
      if (response.plant_state) {
        setPlantState(response.plant_state)
      }
      if (response.assessments) {
        setAssessments(response.assessments)
      }
      if (response.safety_decisions) {
        setSafetyDecisions(response.safety_decisions)
      }
      if (response.hitl_requests) {
        setHitlRequests(response.hitl_requests)
      }
    } catch (err) {
      console.warn('API call failed or backend offline. Updating local simulated state.', err)
      // Simulate pipeline response locally for smooth standalone demonstration
      const simulatedMachines = payload.machines.map((m) => ({
        ...m,
        is_anomalous: (m.vibration_mms ?? 0) > 4.5 || (m.temperature_c ?? 0) > 80,
        is_overloaded: (m.motor_current_a ?? 0) > (m.current_a ?? 100),
        anomalies: [],
      }))

      const newPlantState: PlantState = {
        session_id: payload.session_id || 'sim-001',
        plant_id: payload.plant_id,
        timestamp: payload.timestamp,
        total_power_kw: payload.machines.reduce((acc, m) => acc + (m.power_kw || 0), 0),
        peak_demand_kw: Math.max(...payload.machines.map((m) => m.power_kw || 0)),
        average_load_pct: 76.4,
        machines: simulatedMachines,
        anomalies: fallbackPlantState.anomalies,
        demand_spike_detected: true,
        demand_spike_magnitude_kw: 38.2,
        tariff_price: payload.tariff_price,
        battery_soc_pct: payload.battery_soc_pct,
        operational_summary:
          'Telemetry batch processed locally. 2 equipment assets flagged with vibration and thermal anomalies.',
        operator_notes:
          '• MCH-COOLING-TOWER-01: ISO Zone D critical vibration (8.9 mm/s).\n• MCH-FEED-PUMP-01: Temp elevated at 84.5°C.',
        top_load_machines: ['MCH-FEED-PUMP-01', 'MCH-COMPRESSOR-02'],
      }

      setPlantState(newPlantState)
    }
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <Layout
              onTriggerDemo={handleSimulateBatch}
              isProcessing={runPipelineMutation.isPending}
            />
          }
        >
          <Route path="/" element={<PlantOverview plantState={plantState} assessments={assessments} />} />
          <Route path="/machines" element={<MachineOverview machines={plantState.machines} assessments={assessments} />} />
          <Route path="/machine/:machineId" element={<MachineDetails machines={plantState.machines} assessments={assessments} />} />
          <Route path="/telemetry" element={<PlantOverview plantState={plantState} assessments={assessments} />} />
          <Route path="/timeline" element={<HealthTimeline machines={plantState.machines} assessments={assessments} />} />
          <Route path="/predictions" element={<FailurePredictions machines={plantState.machines} assessments={assessments} />} />
          <Route path="/queue" element={<MaintenanceQueue machines={plantState.machines} assessments={assessments} />} />
          <Route path="/report" element={<HealthReport plantState={plantState} assessments={assessments} />} />
          <Route path="/safety" element={<SafetyGuard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      {/* Global HITL popup — appears over any page when Safety Guard escalates */}
      <HITLApprovalPopup
        onApprove={(id) => console.log('HITL approved:', id)}
        onReject={(id) => console.log('HITL rejected:', id)}
      />
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  )
}
