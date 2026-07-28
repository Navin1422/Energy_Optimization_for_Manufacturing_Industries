import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { RiskLevel, MaintenancePriority, MachineStatus } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getRiskColor(risk: RiskLevel): string {
  switch (risk) {
    case 'LOW': return 'text-emerald-400'
    case 'MEDIUM': return 'text-amber-400'
    case 'HIGH': return 'text-orange-500'
    case 'CRITICAL': return 'text-red-500'
  }
}

export function getRiskBg(risk: RiskLevel): string {
  switch (risk) {
    case 'LOW': return 'bg-emerald-500/10 border-emerald-500/30'
    case 'MEDIUM': return 'bg-amber-500/10 border-amber-500/30'
    case 'HIGH': return 'bg-orange-500/10 border-orange-500/30'
    case 'CRITICAL': return 'bg-red-500/10 border-red-500/30 animate-pulse'
  }
}

export function getHealthScoreColor(score: number): string {
  if (score >= 80) return '#10b981' // emerald
  if (score >= 70) return '#f59e0b' // amber
  if (score >= 50) return '#f97316' // orange
  return '#ef4444' // red
}

export function getPriorityColor(priority: MaintenancePriority): string {
  switch (priority) {
    case 'ROUTINE': return 'text-slate-400'
    case 'SCHEDULED': return 'text-blue-400'
    case 'URGENT': return 'text-orange-400'
    case 'EMERGENCY': return 'text-red-500'
  }
}

export function getStatusColor(status: MachineStatus): string {
  switch (status) {
    case 'RUNNING': return 'text-emerald-400'
    case 'IDLE': return 'text-slate-400'
    case 'FAULT': return 'text-red-500'
    case 'MAINTENANCE': return 'text-amber-400'
    case 'OFFLINE': return 'text-slate-600'
  }
}

export function formatDays(days: number): string {
  if (days < 1) return `${Math.round(days * 24)}h`
  if (days < 30) return `${Math.round(days)}d`
  if (days < 365) return `${Math.round(days / 30)}mo`
  return `${(days / 365).toFixed(1)}y`
}

export function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleString()
}

export function formatPower(kw: number): string {
  if (kw >= 1000) return `${(kw / 1000).toFixed(2)} MW`
  return `${kw.toFixed(1)} kW`
}
