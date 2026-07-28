import axios from 'axios'
import type {
  FullPipelineResponse,
  TelemetryProcessResponse,
  RawTelemetryPayload,
  MachineTelemetry,
  AnalysisResponse,
  HealthTrendResponse,
  SystemHealthResponse,
  MachineHealthAssessment,
  PlantState,
} from '@/types'

const BASE_URL = '/api'

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120_000, // 2 minutes for LLM calls
})

// ─── SCADA / Telemetry ────────────────────────────────────────────────────────

export const telemetryApi = {
  processTelemetry: async (payload: RawTelemetryPayload): Promise<TelemetryProcessResponse> => {
    const { data } = await api.post('/telemetry/process', { payload })
    return data
  },

  getLatest: async (plantId: string): Promise<PlantState> => {
    const { data } = await api.get('/telemetry/latest', { params: { plant_id: plantId } })
    return data
  },

  getHistory: async (plantId: string, limit = 20): Promise<PlantState[]> => {
    const { data } = await api.get('/telemetry/history', {
      params: { plant_id: plantId, limit },
    })
    return data
  },

  summarize: async (payload: RawTelemetryPayload) => {
    const { data } = await api.post('/telemetry/summarize', { payload })
    return data
  },
}

// ─── Predictive Maintenance ────────────────────────────────────────────────────

export const maintenanceApi = {
  analyzeOne: async (
    machineId: string,
    telemetry: MachineTelemetry
  ): Promise<AnalysisResponse> => {
    const { data } = await api.post('/predictive-maintenance/analyze', {
      machine_id: machineId,
      telemetry,
    })
    return data
  },

  runFullPipeline: async (payload: RawTelemetryPayload): Promise<FullPipelineResponse> => {
    const { data } = await api.post('/predictive-maintenance/report', { payload })
    return data
  },

  getHistory: async (
    machineId: string,
    limit = 50
  ): Promise<MachineHealthAssessment[]> => {
    const { data } = await api.get('/predictive-maintenance/history', {
      params: { machine_id: machineId, limit },
    })
    return data
  },

  getHealthTrend: async (machineId: string, limit = 100): Promise<HealthTrendResponse> => {
    const { data } = await api.get('/predictive-maintenance/health-trend', {
      params: { machine_id: machineId, limit },
    })
    return data
  },
}

// ─── System ───────────────────────────────────────────────────────────────────

export const systemApi = {
  health: async (): Promise<SystemHealthResponse> => {
    const { data } = await api.get('/health')
    return data
  },
}
