import { Link } from 'react-router-dom'
import { Cpu, ArrowUpRight, Activity, Thermometer, Gauge, Clock } from 'lucide-react'
import type { ProcessedMachineTelemetry, MachineHealthAssessment } from '@/types'
import { ScoreRing } from '@/components/charts/ScoreRing'
import { getRiskBg, getStatusColor } from '@/lib/utils'

interface MachineOverviewProps {
  machines: ProcessedMachineTelemetry[]
  assessments?: Record<string, MachineHealthAssessment>
}

export function MachineOverview({ machines, assessments }: MachineOverviewProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Machine Equipment Roster</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Overview of all monitored industrial machines, current health scores, and RUL estimates.
          </p>
        </div>
        <div className="text-xs font-mono text-muted-foreground">
          Total Machines: <span className="text-foreground font-semibold">{machines.length}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {machines.map((m) => {
          const assessment = assessments?.[m.machine_id]
          const healthScore = assessment?.health_score?.overall ?? 100
          const riskLevel = assessment?.risk_level ?? 'LOW'
          const rulDays = assessment?.rul?.estimated_days ?? 365

          return (
            <div key={m.machine_id} className="glass-card p-5 space-y-4 hover:border-primary/40 transition-all group">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono font-medium text-primary tracking-wide uppercase">
                    {m.machine_id}
                  </span>
                  <h3 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors">
                    {m.machine_name}
                  </h3>
                  <p className="text-xs text-muted-foreground">{m.location}</p>
                </div>
                <span className={getRiskBg(riskLevel)}>{riskLevel}</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40">
                <ScoreRing score={healthScore} size={90} strokeWidth={8} label="Health Score" />

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-muted-foreground">RUL:</span>
                    <span className="font-bold text-foreground">{rulDays.toFixed(0)} Days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-muted-foreground">Vib:</span>
                    <span className="text-foreground">{m.vibration_mms?.toFixed(2) ?? '—'} mm/s</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-muted-foreground">Temp:</span>
                    <span className="text-foreground">{m.temperature_c?.toFixed(1) ?? '—'}°C</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-muted-foreground">Hours:</span>
                    <span className="text-foreground">{m.operating_hours?.toLocaleString() ?? '—'} h</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border/40 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  <span className={`status-dot status-${m.status.toLowerCase()}`} />
                  <span className={getStatusColor(m.status)}>{m.status}</span>
                </span>

                <Link
                  to={`/machine/${m.machine_id}`}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <span>Detailed Diagnostics</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
