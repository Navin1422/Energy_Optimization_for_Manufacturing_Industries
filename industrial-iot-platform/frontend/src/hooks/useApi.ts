import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { telemetryApi, maintenanceApi, systemApi } from '@/api/client'
import type { RawTelemetryPayload, MachineTelemetry } from '@/types'

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const queryKeys = {
  systemHealth: ['system', 'health'] as const,
  latestTelemetry: (plantId: string) => ['telemetry', 'latest', plantId] as const,
  telemetryHistory: (plantId: string) => ['telemetry', 'history', plantId] as const,
  machineHistory: (machineId: string) => ['maintenance', 'history', machineId] as const,
  healthTrend: (machineId: string) => ['maintenance', 'trend', machineId] as const,
}

// ─── System ───────────────────────────────────────────────────────────────────

export function useSystemHealth() {
  return useQuery({
    queryKey: queryKeys.systemHealth,
    queryFn: systemApi.health,
    refetchInterval: 30_000,
    retry: 2,
  })
}

// ─── SCADA Telemetry ──────────────────────────────────────────────────────────

export function useLatestTelemetry(plantId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.latestTelemetry(plantId),
    queryFn: () => telemetryApi.getLatest(plantId),
    refetchInterval: 10_000,
    enabled,
    retry: 1,
  })
}

export function useTelemetryHistory(plantId: string, limit = 20) {
  return useQuery({
    queryKey: queryKeys.telemetryHistory(plantId),
    queryFn: () => telemetryApi.getHistory(plantId, limit),
    staleTime: 30_000,
  })
}

export function useProcessTelemetry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: RawTelemetryPayload) => telemetryApi.processTelemetry(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['telemetry'] })
    },
  })
}

// ─── Predictive Maintenance ───────────────────────────────────────────────────

export function useRunFullPipeline() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: RawTelemetryPayload) => maintenanceApi.runFullPipeline(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      queryClient.invalidateQueries({ queryKey: ['telemetry'] })
    },
  })
}

export function useHealthTrend(machineId: string, limit = 100) {
  return useQuery({
    queryKey: queryKeys.healthTrend(machineId),
    queryFn: () => maintenanceApi.getHealthTrend(machineId, limit),
    staleTime: 60_000,
    enabled: !!machineId,
  })
}

export function useMachineAssessmentHistory(machineId: string, limit = 50) {
  return useQuery({
    queryKey: queryKeys.machineHistory(machineId),
    queryFn: () => maintenanceApi.getHistory(machineId, limit),
    staleTime: 30_000,
    enabled: !!machineId,
  })
}
