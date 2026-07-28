import { Zap, Activity, AlertTriangle, Battery, Thermometer, ShieldAlert, Cpu } from 'lucide-react'
import type { PlantState, MachineHealthAssessment } from '@/types'
import { TemperatureChart, VibrationChart, PowerChart } from '@/components/charts/TelemetryCharts'
import { getRiskBg, getStatusColor, formatPower } from '@/lib/utils'

interface PlantOverviewProps {
  plantState?: PlantState
  assessments?: Record<string, MachineHealthAssessment>
}

export function PlantOverview({ plantState, assessments }: PlantOverviewProps) {
  if (!plantState) {
    return (
      <div className="p-8 text-center text-muted-foreground glass-card">
        No active plant telemetry. Click "Simulate Telemetry Batch" in the sidebar to execute the agent swarm.
      </div>
    )
  }

  const machines = plantState.machines || []
  const anomalies = plantState.anomalies || []
  const criticalCount = anomalies.filter((a) => a.severity === 'CRITICAL').length
  const highCount = anomalies.filter((a) => a.severity === 'HIGH').length

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <span>SCADA & Telemetry Operational Dashboard</span>
            {plantState.demand_spike_detected && (
              <span className="px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-semibold animate-pulse flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                DEMAND SPIKE: +{plantState.demand_spike_magnitude_kw?.toFixed(1)} kW
              </span>
            )}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Real-time interpretation by SCADA Interpretation Agent (Node 1) → Predictive Maintenance Agent (Node 2)
          </p>
        </div>
        <div className="text-right text-xs font-mono">
          <div className="text-muted-foreground">LAST UPDATED</div>
          <div className="text-foreground font-semibold">{new Date(plantState.timestamp).toLocaleTimeString()}</div>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="metric-card">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Power Load</span>
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">
            {formatPower(plantState.total_power_kw)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            Peak Demand: {formatPower(plantState.peak_demand_kw)}
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Active Anomalies</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono flex items-baseline gap-2">
            <span>{anomalies.length}</span>
            <span className="text-xs font-normal text-muted-foreground">
              ({criticalCount} Critical, {highCount} High)
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            Across {machines.length} monitored equipment assets
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">BESS Battery SoC</span>
            <Battery className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {plantState.battery_soc_pct?.toFixed(1) ?? '78.5'}%
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">
            Available for Peak Shaving optimization
          </div>
        </div>

        <div className="metric-card">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Tariff Rate</span>
            <span className="text-xs font-mono text-primary">$ / kWh</span>
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">
            ${plantState.tariff_price?.toFixed(3) ?? '0.145'}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1">On-Peak Period Active</div>
        </div>
      </div>

      {/* Operator Notes & Summary from SCADA Agent */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-5 border-primary/20 space-y-3">
          <div className="flex items-center gap-2 text-primary font-semibold text-sm">
            <Cpu className="w-4 h-4" />
            <span>SCADA Agent — Operational Summary</span>
          </div>
          <p className="text-xs text-foreground/90 leading-relaxed">
            {plantState.operational_summary || 'No summary generated yet.'}
          </p>
        </div>

        <div className="glass-card p-5 border-amber-500/20 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
            <ShieldAlert className="w-4 h-4" />
            <span>Operator Shift Notes & Action Items</span>
          </div>
          <pre className="text-xs text-foreground/90 whitespace-pre-wrap font-sans leading-relaxed">
            {plantState.operator_notes || 'No notes available.'}
          </pre>
        </div>
      </div>

      {/* Real-time Telemetry Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-4 space-y-2">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Power Consumption per Machine</span>
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <PowerChart machines={machines} />
        </div>

        <div className="glass-card p-4 space-y-2">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Temperature Distribution (°C)</span>
            <Thermometer className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <TemperatureChart machines={machines} />
        </div>

        <div className="glass-card p-4 space-y-2">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Vibration Levels (ISO 10816 mm/s)</span>
            <Activity className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <VibrationChart machines={machines} />
        </div>
      </div>

      {/* Machine Status Table */}
      <div className="glass-card p-5 space-y-4">
        <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          <span>Live Equipment Status & Anomaly Matrix</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-muted-foreground uppercase bg-secondary/30 border-b border-border/50">
              <tr>
                <th className="py-3 px-4 font-semibold">Machine ID</th>
                <th className="py-3 px-4 font-semibold">Equipment Name</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Power (kW)</th>
                <th className="py-3 px-4 font-semibold">Temp (°C)</th>
                <th className="py-3 px-4 font-semibold">Vib (mm/s)</th>
                <th className="py-3 px-4 font-semibold">Load %</th>
                <th className="py-3 px-4 font-semibold">Health Score</th>
                <th className="py-3 px-4 font-semibold">Risk Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {machines.map((m) => {
                const assessment = assessments?.[m.machine_id]
                const health = assessment?.health_score?.overall ?? 100
                const risk = assessment?.risk_level ?? 'LOW'

                return (
                  <tr key={m.machine_id} className="hover:bg-secondary/20 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-primary">{m.machine_id}</td>
                    <td className="py-3 px-4 font-medium text-foreground">{m.machine_name}</td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className={`status-dot status-${m.status.toLowerCase()}`} />
                        <span className={getStatusColor(m.status)}>{m.status}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">{m.power_kw?.toFixed(1) ?? '—'}</td>
                    <td className="py-3 px-4 font-mono">{m.temperature_c?.toFixed(1) ?? '—'}°C</td>
                    <td className="py-3 px-4 font-mono">{m.vibration_mms?.toFixed(2) ?? '—'}</td>
                    <td className="py-3 px-4 font-mono">{m.load_pct?.toFixed(1) ?? '—'}%</td>
                    <td className="py-3 px-4 font-mono font-bold">{health.toFixed(0)} / 100</td>
                    <td className="py-3 px-4">
                      <span className={getRiskBg(risk)}>{risk}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
