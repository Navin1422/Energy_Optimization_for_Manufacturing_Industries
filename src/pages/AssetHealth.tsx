import { motion } from 'framer-motion'
import { Activity, Flame, ShieldCheck, Thermometer, Wrench } from 'lucide-react'
import type { AgentCard, TelemetryPoint } from '../types'

type AssetHealthProps = {
  telemetry: TelemetryPoint[]
  bearingFault: boolean
  onGenerateWorkOrder: () => void
  agentGrid: AgentCard[]
}

const healthCards = [
  { label: 'Chiller #1 Vibration', value: '7.8 mm/s', status: 'Degraded', accent: 'bg-amber-500/10 text-amber-300' },
  { label: 'Chiller #2 Vibration', value: '1.2 mm/s', status: 'Healthy', accent: 'bg-emerald-500/10 text-emerald-300' },
]

const rulMetrics = [
  { name: 'Chiller #1 RUL', value: 38 },
  { name: 'Chiller #2 RUL', value: 92 },
  { name: 'Thermal Drift', value: 54 },
]

export default function AssetHealth({ telemetry, bearingFault, onGenerateWorkOrder, agentGrid }: AssetHealthProps) {
  const recent = telemetry.slice(-6)
  const riskFocus = bearingFault ? 'Temperature drift is increasing on Chiller #1.' : 'Vibration is stable across the fleet.'
  const alerts = agentGrid.filter((agent) => agent.state === 'veto').length

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.24 }} className="space-y-6">
      <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
        <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Predictive Maintenance</p>
              <h2 className="mt-2 text-3xl font-semibold text-white">Asset Health Analytics</h2>
            </div>
            <div className="rounded-3xl border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-slate-300">{alerts} safety alerts</div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {healthCards.map((card) => (
              <div key={card.label} className="rounded-3xl border border-slate-800/70 bg-slate-950/90 p-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">{card.label}</p>
                  <span className={`rounded-full px-3 py-1 text-xs uppercase tracking-[0.22em] ${card.accent}`}>{card.status}</span>
                </div>
                <p className="mt-4 text-4xl font-semibold text-white">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-[32px] border border-slate-800/70 bg-slate-950/90 p-5">
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <Flame className="h-4 w-4 text-amber-400" />
              <span>{riskFocus}</span>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {rulMetrics.map((item) => (
                <div key={item.name} className="rounded-3xl border border-slate-800/70 bg-slate-900 p-4">
                  <div className="flex items-center justify-between gap-3 text-sm text-slate-400">
                    <span>{item.name}</span>
                    <span className="text-slate-100">{item.value}%</span>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-950">
                    <div className="h-full rounded-full bg-cyan-400" style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Vibration & Thermal Drift</p>
                <h3 className="mt-2 text-2xl font-semibold text-white">Real-time metrics</h3>
              </div>
              <ShieldCheck className="h-10 w-10 text-emerald-400" />
            </div>
            <div className="mt-6 space-y-4">
              <div className="rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4">
                <div className="flex items-center justify-between gap-4 text-sm text-slate-400">
                  <span>Current Vibration</span>
                  <span className="font-semibold text-white">7.8 mm/s</span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-950">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: '86%' }} />
                </div>
              </div>
              <div className="rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4">
                <div className="flex items-center justify-between gap-4 text-sm text-slate-400">
                  <span>Thermal Drift</span>
                  <span className="font-semibold text-white">54%</span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-950">
                  <div className="h-full rounded-full bg-cyan-400" style={{ width: '54%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Work order</p>
                <h3 className="mt-2 text-2xl font-semibold text-white">Maintenance queue</h3>
              </div>
              <Wrench className="h-10 w-10 text-cyan-300" />
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-400">Push a maintenance work order for the asset team to address the latest predictive maintenance alert.</p>
            <button onClick={onGenerateWorkOrder} className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
              Generate Maintenance Work Order
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Recent telemetry</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">Last six samples</h3>
          </div>
          <div className="rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-slate-300">{recent.length} readings</div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {recent.map((point) => (
            <div key={point.timestamp} className="rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4">
              <div className="text-sm text-slate-400">{point.label}</div>
              <div className="mt-2 text-2xl font-semibold text-white">{point.load} kW</div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
