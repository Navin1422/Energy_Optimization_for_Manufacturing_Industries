import { Area, AreaChart, CartesianGrid, ResponsiveContainer, ReferenceLine, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts'
import { BatteryFull, ChevronDown, ChevronUp, Clock3, Thermometer } from 'lucide-react'
import { motion } from 'framer-motion'
import type { TariffRule, TelemetryPoint } from '../types'

type EnergyScadaProps = {
  telemetry: TelemetryPoint[]
  bessSoc: number
  onCharge: () => void
  onDischarge: () => void
  tariffRules: TariffRule[]
  demandAlert: boolean
}

export default function EnergyScada({ telemetry, bessSoc, onCharge, onDischarge, tariffRules, demandAlert }: EnergyScadaProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.24 }} className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-slate-500">SCADA Telemetry</p>
              <h2 className="mt-2 text-3xl font-semibold text-white">Energy Arbitrage</h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-emerald-300">
              <Clock3 className="h-4 w-4" /> 5s refresh cadence
            </div>
          </div>

          <div className="mt-6 h-[480px] rounded-[28px] border border-slate-800/70 bg-slate-950 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={telemetry} margin={{ top: 18, right: 18, left: -10, bottom: 8 }}>
                <defs>
                  <linearGradient id="loadGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={demandAlert ? '#fb7185' : '#38bdf8'} stopOpacity={0.92} />
                    <stop offset="95%" stopColor={demandAlert ? '#fecaca' : '#bef264'} stopOpacity={0.14} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} strokeDasharray="3 7" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[720, 1088]} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <ReferenceLine y={1000} stroke="#fb7185" strokeDasharray="4 8" label={{ value: '1000 kW ceiling', fill: '#fda4af', position: 'top', fontSize: 11 }} />
                <Area type="monotone" dataKey="load" stroke={demandAlert ? '#fb7185' : '#38bdf8'} strokeWidth={3} fill="url(#loadGradient)" activeDot={{ r: 6, fill: '#0f172a', stroke: demandAlert ? '#fb7185' : '#38bdf8', strokeWidth: 2 }} fillOpacity={0.92} />
                <RechartsTooltip contentStyle={{ background: '#020617', border: '1px solid rgba(148,163,184,0.16)', boxShadow: '0 18px 44px rgba(15,23,42,0.35)' }} labelStyle={{ color: '#e2e8f0' }} formatter={(value: number) => [`${value} kW`, 'Load']} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-5">
          <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">BESS Status</p>
                <h2 className="mt-2 text-3xl font-semibold text-white">Charge / Discharge</h2>
              </div>
              <BatteryFull className="h-10 w-10 text-cyan-300" />
            </div>

            <div className="mt-8 space-y-5">
              <div className="rounded-[28px] border border-slate-800/70 bg-slate-950 p-5">
                <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
                  <span>State of Charge</span>
                  <span className="font-semibold text-white">{bessSoc}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-cyan-400" style={{ width: `${bessSoc}%` }} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <button onClick={onCharge} className="rounded-3xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
                  <ChevronUp className="h-4 w-4" /> Charge BESS
                </button>
                <button onClick={onDischarge} className="rounded-3xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-900/80">
                  <ChevronDown className="h-4 w-4" /> Discharge BESS
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Tariff Schedule</p>
                <h2 className="mt-2 text-3xl font-semibold text-white">Current Peak Rules</h2>
              </div>
              <Thermometer className="h-10 w-10 text-amber-400" />
            </div>
            <div className="mt-6 space-y-4">
              {tariffRules.map((rule) => (
                <div key={rule.window} className="rounded-3xl border border-slate-800/70 bg-slate-950 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm uppercase tracking-[0.24em] text-slate-500">{rule.window}</p>
                      <p className="mt-1 text-lg font-semibold text-white">{rule.price}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-2 text-xs uppercase tracking-[0.22em] text-slate-300">{rule.status}</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{rule.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
