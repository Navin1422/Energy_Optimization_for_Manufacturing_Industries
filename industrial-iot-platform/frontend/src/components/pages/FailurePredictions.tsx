import { AlertTriangle, ShieldAlert, Cpu } from 'lucide-react'
import type { ProcessedMachineTelemetry, MachineHealthAssessment } from '@/types'
import { getRiskBg } from '@/lib/utils'

interface FailurePredictionsProps {
  machines: ProcessedMachineTelemetry[]
  assessments?: Record<string, MachineHealthAssessment>
}

export function FailurePredictions({ machines, assessments }: FailurePredictionsProps) {
  const allPredictions = machines.flatMap((m) => {
    const assessment = assessments?.[m.machine_id]
    const predictions = assessment?.failure_predictions || []
    return predictions.map((p) => ({
      machine_id: m.machine_id,
      machine_name: m.machine_name,
      risk_level: assessment?.risk_level ?? 'LOW',
      prediction: p,
    }))
  }).sort((a, b) => b.prediction.probability_pct - a.prediction.probability_pct)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
          <span>Predictive Failure Mode Matrix</span>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-mono font-medium">
            AI Swarm Assessment
          </span>
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Probability ranking of anticipated failure mechanisms based on physics-based heuristics and Knowledge Graph pattern matches.
        </p>
      </div>

      <div className="space-y-4">
        {allPredictions.length === 0 ? (
          <div className="glass-card p-8 text-center text-muted-foreground">
            No imminent failure modes predicted across all equipment. All systems operating within normal degradation boundaries.
          </div>
        ) : (
          allPredictions.map((item, idx) => (
            <div key={idx} className="glass-card p-5 border-amber-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-xs">
                    #{idx + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-foreground">{item.prediction.failure_mode}</h3>
                    <p className="text-xs font-mono text-muted-foreground">
                      {item.machine_name} (<span className="text-primary">{item.machine_id}</span>)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-muted-foreground block">FAILURE PROBABILITY</span>
                    <span className="text-lg font-bold text-amber-400">
                      {item.prediction.probability_pct.toFixed(0)}%
                    </span>
                  </div>
                  <span className={getRiskBg(item.risk_level)}>{item.risk_level}</span>
                </div>
              </div>

              {/* Factors */}
              <div className="p-3 rounded-lg bg-secondary/30 border border-border/30 text-xs space-y-1">
                <div className="font-semibold text-muted-foreground">Contributing Factors & Symptoms:</div>
                <ul className="list-disc list-inside text-foreground/80 space-y-0.5">
                  {item.prediction.contributing_factors.map((factor, fIdx) => (
                    <li key={fIdx}>{factor}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
