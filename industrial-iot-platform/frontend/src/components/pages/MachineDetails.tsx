import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Activity,
  Thermometer,
  Gauge,
  Zap,
  Clock,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Wrench,
  Network,
} from 'lucide-react'
import type { ProcessedMachineTelemetry, MachineHealthAssessment } from '@/types'
import { ScoreRing } from '@/components/charts/ScoreRing'
import { HealthTrendChart } from '@/components/charts/HealthTrendChart'
import { useHealthTrend } from '@/hooks/useApi'
import { getRiskBg, getPriorityColor, getHealthScoreColor } from '@/lib/utils'

interface MachineDetailsProps {
  machines: ProcessedMachineTelemetry[]
  assessments?: Record<string, MachineHealthAssessment>
}

export function MachineDetails({ machines, assessments }: MachineDetailsProps) {
  const { machineId } = useParams<{ machineId: string }>()
  const machine = machines.find((m) => m.machine_id === machineId) || machines[0]
  const assessment = machine ? assessments?.[machine.machine_id] : undefined
  const { data: trendData } = useHealthTrend(machine?.machine_id || '')

  if (!machine) {
    return (
      <div className="p-8 text-center glass-card">
        Machine not found. <Link to="/machines" className="text-primary underline">Return to machine roster.</Link>
      </div>
    )
  }

  const health = assessment?.health_score
  const rul = assessment?.rul
  const predictions = assessment?.failure_predictions || []
  const recommendations = assessment?.recommendations || []
  const vibIso = assessment?.vibration_severity

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back button + Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/machines"
            className="p-2 rounded-lg bg-secondary/40 border border-border/40 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{machine.machine_name}</h1>
              <span className={getRiskBg(assessment?.risk_level ?? 'LOW')}>
                {assessment?.risk_level ?? 'LOW'} RISK
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              ID: <span className="font-mono text-primary">{machine.machine_id}</span> | Type: {machine.machine_type} | Location: {machine.location}
            </p>
          </div>
        </div>

        <div className="text-right font-mono text-xs">
          <div className="text-muted-foreground">REMAINING USEFUL LIFE</div>
          <div className="text-xl font-bold text-cyan-400">
            {rul?.estimated_days.toFixed(0) ?? '—'} Days
          </div>
          <div className="text-[10px] text-muted-foreground">Confidence: {rul?.confidence_pct.toFixed(0) ?? 70}%</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Composite Health Scores */}
        <div className="glass-card p-5 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-foreground">Health Score Breakdown</h3>
            <span className="text-xs text-muted-foreground font-mono">Deterministic Engine</span>
          </div>

          <div className="flex justify-center py-2">
            <ScoreRing score={health?.overall ?? 100} size={150} strokeWidth={12} label="Composite Health" />
          </div>

          {/* Sub-score Bars */}
          <div className="space-y-3 font-mono text-xs">
            <div>
              <div className="flex justify-between text-muted-foreground mb-1">
                <span>Vibration Sub-score</span>
                <span className="font-bold" style={{ color: getHealthScoreColor(health?.vibration_score ?? 100) }}>
                  {health?.vibration_score.toFixed(0)} / 100
                </span>
              </div>
              <div className="health-bar-bg">
                <div
                  className="health-bar-fill"
                  style={{
                    width: `${health?.vibration_score ?? 100}%`,
                    backgroundColor: getHealthScoreColor(health?.vibration_score ?? 100),
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-muted-foreground mb-1">
                <span>Temperature Sub-score</span>
                <span className="font-bold" style={{ color: getHealthScoreColor(health?.temperature_score ?? 100) }}>
                  {health?.temperature_score.toFixed(0)} / 100
                </span>
              </div>
              <div className="health-bar-bg">
                <div
                  className="health-bar-fill"
                  style={{
                    width: `${health?.temperature_score ?? 100}%`,
                    backgroundColor: getHealthScoreColor(health?.temperature_score ?? 100),
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-muted-foreground mb-1">
                <span>Pressure Sub-score</span>
                <span className="font-bold" style={{ color: getHealthScoreColor(health?.pressure_score ?? 100) }}>
                  {health?.pressure_score.toFixed(0)} / 100
                </span>
              </div>
              <div className="health-bar-bg">
                <div
                  className="health-bar-fill"
                  style={{
                    width: `${health?.pressure_score ?? 100}%`,
                    backgroundColor: getHealthScoreColor(health?.pressure_score ?? 100),
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-muted-foreground mb-1">
                <span>Electrical Sub-score</span>
                <span className="font-bold" style={{ color: getHealthScoreColor(health?.electrical_score ?? 100) }}>
                  {health?.electrical_score.toFixed(0)} / 100
                </span>
              </div>
              <div className="health-bar-bg">
                <div
                  className="health-bar-fill"
                  style={{
                    width: `${health?.electrical_score ?? 100}%`,
                    backgroundColor: getHealthScoreColor(health?.electrical_score ?? 100),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Vibration ISO Classification Badge */}
          {vibIso && (
            <div className="p-3 rounded-lg bg-secondary/40 border border-border/40 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-muted-foreground">ISO 10816 Classification</span>
                <span className="font-bold font-mono text-purple-400">Zone {vibIso.zone}</span>
              </div>
              <p className="text-[11px] text-foreground/80">{vibIso.severity_class}</p>
            </div>
          )}
        </div>

        {/* Middle Col: Health Reasoning & Degradation Summary */}
        <div className="lg:col-span-2 space-y-6">
          {/* Health Trend Chart */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Historical Health Score Trend</span>
            </h3>
            <HealthTrendChart data={trendData?.trend || []} machineId={machine.machine_id} />
          </div>

          {/* LLM Reasoning */}
          <div className="glass-card p-5 space-y-3 border-primary/20">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <FileText className="w-4 h-4" />
              <span>Predictive Maintenance Agent — Health Reasoning</span>
            </div>
            <div className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed space-y-2">
              {assessment?.reasoning || 'Reasoning analysis pending...'}
            </div>
          </div>

          {/* Failure Predictions & Recommendations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Failure Predictions */}
            <div className="glass-card p-5 space-y-3 border-amber-500/20">
              <h4 className="font-semibold text-xs text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Predicted Failure Modes</span>
              </h4>
              <div className="space-y-3">
                {predictions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No imminent failure modes detected.</p>
                ) : (
                  predictions.map((p, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-secondary/30 border border-border/30 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">{p.failure_mode}</span>
                        <span className="font-mono font-bold text-amber-400">{p.probability_pct.toFixed(0)}%</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {p.contributing_factors.join(', ')}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recommendations */}
            <div className="glass-card p-5 space-y-3 border-cyan-500/20">
              <h4 className="font-semibold text-xs text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <Wrench className="w-4 h-4" />
                <span>Maintenance Recommendations</span>
              </h4>
              <div className="space-y-3">
                {recommendations.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Continue standard preventive maintenance.</p>
                ) : (
                  recommendations.map((r, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-secondary/30 border border-border/30 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className={`font-semibold ${getPriorityColor(r.priority)}`}>{r.priority}</span>
                        <span className="font-mono text-muted-foreground">{r.estimated_duration_hours}h est.</span>
                      </div>
                      <p className="text-xs font-medium text-foreground">{r.action}</p>
                      <p className="text-[11px] text-muted-foreground">{r.rationale}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
