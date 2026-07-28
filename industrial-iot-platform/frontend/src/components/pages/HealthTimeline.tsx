import { TrendingDown, Activity, Clock } from 'lucide-react'
import type { ProcessedMachineTelemetry, MachineHealthAssessment } from '@/types'
import { HealthTrendChart } from '@/components/charts/HealthTrendChart'
import { ScoreRing } from '@/components/charts/ScoreRing'
import { getRiskBg } from '@/lib/utils'

interface HealthTimelineProps {
  machines: ProcessedMachineTelemetry[]
  assessments?: Record<string, MachineHealthAssessment>
}

export function HealthTimeline({ machines, assessments }: HealthTimelineProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Machine Health Timelines</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Historical health score trajectories and degradation trends across all plant equipment.
        </p>
      </div>

      <div className="space-y-6">
        {machines.map((m) => {
          const assessment = assessments?.[m.machine_id]
          const health = assessment?.health_score?.overall ?? 100
          const risk = assessment?.risk_level ?? 'LOW'
          const rul = assessment?.rul?.estimated_days ?? 365

          // Mock trend entries for timeline view
          const mockTrend = [
            { timestamp: '10:00', health_score: Math.min(100, health + 12), risk_level: 'LOW' as const },
            { timestamp: '11:00', health_score: Math.min(100, health + 8), risk_level: 'LOW' as const },
            { timestamp: '12:00', health_score: Math.min(100, health + 5), risk_level: 'LOW' as const },
            { timestamp: '13:00', health_score: Math.min(100, health + 2), risk_level: risk },
            { timestamp: '14:00', health_score: health, risk_level: risk },
          ]

          return (
            <div key={m.machine_id} className="glass-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <ScoreRing score={health} size={60} strokeWidth={6} />
                  <div>
                    <h3 className="font-semibold text-base text-foreground">{m.machine_name}</h3>
                    <p className="text-xs font-mono text-primary">{m.machine_id} | {m.location}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 font-mono text-xs">
                  <div className="text-right">
                    <span className="text-muted-foreground block text-[10px]">ESTIMATED RUL</span>
                    <span className="font-bold text-cyan-400 text-sm">{rul.toFixed(0)} Days</span>
                  </div>
                  <span className={getRiskBg(risk)}>{risk}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-border/40">
                <HealthTrendChart data={mockTrend} machineId={m.machine_id} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
