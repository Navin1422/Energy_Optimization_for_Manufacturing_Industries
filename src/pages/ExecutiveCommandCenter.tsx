import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts'
import { BatteryFull, Cpu, Database, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { motion } from 'framer-motion'
import type { AgentCard, TelemetryPoint } from '../types'

type ExecutiveCommandCenterProps = {
  telemetry: TelemetryPoint[]
  currentLoad: number
  demandAlert: boolean
  bessSoc: number
  monthlySavings: number
  liveRate: number
  systemRisk: number
  agentGrid: AgentCard[]
  onInject: () => void
  onBearingFailure: () => void
  onReset: () => void
}

const buildRiskRingStyle = (risk: number) => ({
  background: `conic-gradient(from 180deg, rgba(220,38,38,0.92) ${risk}%, rgba(16,185,129,0.3) ${risk}% 100%)`,
})

export default function ExecutiveCommandCenter({
  telemetry,
  currentLoad,
  demandAlert,
  bessSoc,
  monthlySavings,
  liveRate,
  systemRisk,
  agentGrid,
  onInject,
  onBearingFailure,
  onReset,
}: ExecutiveCommandCenterProps) {
  const activeAgents = agentGrid.filter((agent) => agent.state === 'monitoring').length
  const vetoedAgents = agentGrid.filter((agent) => agent.state === 'veto').length
  const trending = telemetry.slice(-3)
  const loadDirection = trending.length > 1 ? (trending[trending.length - 1].load > trending[0].load ? 'up' : 'down') : 'steady'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.24 }}
      className="space-y-6"
    >
      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-2">
          <div className="overflow-hidden rounded-[28px] border border-slate-800/60 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Live Load</p>
                <h2 className="mt-3 text-4xl font-semibold text-white">{currentLoad} kW</h2>
              </div>
              <div className="rounded-3xl bg-slate-950/80 px-3 py-2 text-xs uppercase tracking-[0.24em] text-slate-300">{demandAlert ? 'Spike' : 'Normal'}</div>
            </div>
            <div className="mt-6 flex items-center gap-3 text-sm text-slate-400">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              Load profile is currently trending <span className="font-semibold text-slate-100">{loadDirection}</span>.
            </div>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-slate-800/60 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Grid Rate</p>
                <h2 className="mt-3 text-4xl font-semibold text-white">${liveRate.toFixed(2)}/kWh</h2>
              </div>
              <Cpu className="h-10 w-10 text-emerald-400" />
            </div>
            <div className="mt-6 rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4 text-sm text-slate-300">
              Peak arbitrage routine is active for the current billing window.
            </div>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-slate-800/60 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">BESS SoC</p>
                <h2 className="mt-3 text-4xl font-semibold text-white">{bessSoc}%</h2>
              </div>
              <BatteryFull className="h-10 w-10 text-cyan-300" />
            </div>
            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-950/90 border border-slate-800">
              <div className="h-full rounded-full bg-cyan-400" style={{ width: `${bessSoc}%` }} />
            </div>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-slate-800/60 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Monthly Savings</p>
                <h2 className="mt-3 text-4xl font-semibold text-white">${monthlySavings.toLocaleString()}</h2>
              </div>
              <Database className="h-10 w-10 text-emerald-400" />
            </div>
            <div className="mt-6 rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4 text-sm text-slate-300">
              Demand optimization and arbitrage controls are preserving margin.
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.32)]"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-slate-500">System Risk</p>
              <h2 className="mt-2 text-3xl font-semibold text-white">{riskLabel(systemRisk)}</h2>
            </div>
            <div className="relative h-36 w-36">
              <div className="absolute inset-0 rounded-full border border-slate-800/80 bg-slate-950/80" style={buildRiskRingStyle(systemRisk)} />
              <div className="absolute inset-6 rounded-full bg-slate-950/90 p-5 flex items-center justify-center">
                <div className="text-center">
                  <span className="block text-3xl font-semibold text-white">{systemRisk}%</span>
                  <span className="block text-xs uppercase tracking-[0.24em] text-slate-500">Risk</span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-800/60 bg-slate-950/90 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">AI Agents Online</p>
              <p className="mt-3 text-3xl font-semibold text-white">{activeAgents}/7</p>
            </div>
            <div className="rounded-3xl border border-slate-800/60 bg-slate-950/90 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Safety VETOs</p>
              <p className="mt-3 text-3xl font-semibold text-white">{vetoedAgents}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.32)]"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Factory Load Overview</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Demand vs. Threshold</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={onInject} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
              <Zap className="h-4 w-4" /> Inject Spike
            </button>
            <button onClick={onReset} className="rounded-full border border-slate-700 bg-slate-950/80 px-4 py-2 text-sm text-slate-200 transition hover:border-slate-500">
              Reset Scenario
            </button>
          </div>
        </div>
        <div className="mt-6 h-[360px] rounded-[28px] border border-slate-800/70 bg-slate-950/90 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={telemetry} margin={{ top: 16, right: 16, left: -10, bottom: 8 }}>
              <defs>
                <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={demandAlert ? '#f87171' : '#34d399'} stopOpacity={0.85} />
                  <stop offset="95%" stopColor={demandAlert ? '#fecaca' : '#bbf7d0'} stopOpacity={0.12} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,163,184,0.16)" vertical={false} strokeDasharray="3 7" />
              <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis domain={[720, 1088]} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <ReferenceLine y={1000} stroke="#fb7185" strokeDasharray="4 8" label={{ value: 'Demand Ceiling', fill: '#fca5a5', position: 'top', fontSize: 11 }} />
              <Area type="monotone" dataKey="load" stroke={demandAlert ? '#f87171' : '#34d399'} strokeWidth={3} fill="url(#riskGradient)" activeDot={{ r: 6, fill: '#fff', stroke: demandAlert ? '#fb7185' : '#34d399', strokeWidth: 2 }} fillOpacity={0.9} />
              <RechartsTooltip contentStyle={{ background: '#020617', border: '1px solid rgba(148,163,184,0.18)', boxShadow: '0 18px 44px rgba(15,23,42,0.35)' }} labelStyle={{ color: '#e2e8f0' }} formatter={(value: number) => [`${value} kW`, 'Load']} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </motion.div>
  )
}

function riskLabel(value: number) {
  if (value > 70) return 'HIGH RISK'
  if (value > 40) return 'ELEVATED'
  return 'STABLE'
}
