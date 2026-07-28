import { FileText, Download, Cpu, ShieldCheck } from 'lucide-react'
import type { PlantState, MachineHealthAssessment } from '@/types'

interface HealthReportProps {
  plantState?: PlantState
  assessments?: Record<string, MachineHealthAssessment>
}

export function HealthReport({ plantState, assessments }: HealthReportProps) {
  const allAssessments = Object.values(assessments || {})

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <span>Executive Shift Maintenance Report</span>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-mono">
              OFFLINE AI GENERATED
            </span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Generated autonomously by SCADA Interpretation Agent + Predictive Maintenance Agent swarm.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 py-2 px-3 bg-secondary border border-border/50 hover:bg-secondary/80 rounded-lg text-xs font-medium transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PDF / Print</span>
        </button>
      </div>

      {/* Report Paper View */}
      <div className="glass-card p-8 space-y-6 border-primary/30">
        {/* Document Header */}
        <div className="border-b border-border/50 pb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">PLANT HEALTH & PREDICTIVE MAINTENANCE SUMMARY</h2>
            <p className="text-xs text-muted-foreground font-mono">
              Facility: Plant-01 Main Refinery | Session: {plantState?.session_id || 'N/A'}
            </p>
          </div>
          <div className="text-right text-xs font-mono">
            <div className="text-muted-foreground">DATE / TIME</div>
            <div className="font-semibold text-foreground">{new Date().toLocaleString()}</div>
          </div>
        </div>

        {/* Section 1: Operational Plant Summary */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
            <Cpu className="w-4 h-4" />
            <span>1. SCADA Telemetry & Operational State</span>
          </h3>
          <div className="p-4 rounded-lg bg-secondary/30 border border-border/30 text-xs leading-relaxed text-foreground/90 font-mono">
            {plantState?.operational_summary || 'Operational summary pending telemetry batch execution.'}
          </div>
        </div>

        {/* Section 2: Shift Notes */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span>2. Shift Handover Notes & Anomaly Log</span>
          </h3>
          <pre className="p-4 rounded-lg bg-secondary/30 border border-border/30 text-xs leading-relaxed text-foreground/90 font-sans whitespace-pre-wrap">
            {plantState?.operator_notes || 'No shift notes available.'}
          </pre>
        </div>

        {/* Section 3: Detailed Machine Assessments */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            <span>3. Individual Equipment Health Assessments</span>
          </h3>

          {allAssessments.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No individual machine assessments generated.</p>
          ) : (
            allAssessments.map((a) => (
              <div key={a.machine_id} className="p-4 rounded-lg bg-secondary/20 border border-border/30 space-y-3 text-xs">
                <div className="flex justify-between items-center border-b border-border/30 pb-2">
                  <span className="font-bold text-foreground">{a.machine_name} ({a.machine_id})</span>
                  <div className="font-mono space-x-3">
                    <span>Health: <strong className="text-primary">{a.health_score.overall.toFixed(0)}/100</strong></span>
                    <span>Risk: <strong className="text-amber-400">{a.risk_level}</strong></span>
                    <span>RUL: <strong className="text-cyan-400">{a.rul.estimated_days.toFixed(0)}d</strong></span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="font-semibold text-muted-foreground">Engineering Reasoning & Diagnosis:</div>
                  <p className="text-foreground/80 leading-relaxed">{a.reasoning}</p>
                </div>

                {a.maintenance_report && (
                  <div className="space-y-1 pt-1">
                    <div className="font-semibold text-muted-foreground">Maintenance Action Plan:</div>
                    <pre className="text-foreground/80 whitespace-pre-wrap font-sans">{a.maintenance_report}</pre>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer Sign-off */}
        <div className="border-t border-border/50 pt-4 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
          <div>Generated by: LangGraph Multi-Agent Swarm (Local MLX Engine)</div>
          <div>Sign-off: _______________________ (Lead Control Room Engineer)</div>
        </div>
      </div>
    </div>
  )
}
