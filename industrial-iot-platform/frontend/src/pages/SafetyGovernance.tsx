import { motion } from 'framer-motion'
import { AlertTriangle, FileCheck, ShieldCheck, Sparkles } from 'lucide-react'
import type { AuditEntry } from '../types'

type SafetyGovernanceProps = {
  auditEntries: AuditEntry[]
  demandAlert: boolean
  onApprove: () => void
  onReject: () => void
}

export default function SafetyGovernance({ auditEntries, demandAlert, onApprove, onReject }: SafetyGovernanceProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.24 }} className="space-y-6">
      <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Safety Guard</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">HITL Audit & VETO Log</h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-emerald-300">
            <ShieldCheck className="h-4 w-4" /> Governance active
          </div>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-[28px] border border-slate-800/70 bg-slate-950/90 p-5">
            <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Safety Rule Configuration</p>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li>• Max vibration ceiling: <span className="font-semibold text-white">8.0 mm/s</span></li>
              <li>• Max thermal drift: <span className="font-semibold text-white">65%</span></li>
              <li>• Demand spike threshold: <span className="font-semibold text-white">1000 kW</span></li>
              <li>• HITL approval: <span className="font-semibold text-white">Required in all peak mitigations</span></li>
            </ul>
          </div>
          <div className="rounded-[28px] border border-slate-800/70 bg-slate-950/90 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-500">HITL approval queue</p>
              <span className={`rounded-full px-3 py-2 text-xs uppercase tracking-[0.22em] ${demandAlert ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                {demandAlert ? 'Spike Pending' : 'No Active Spike'}
              </span>
            </div>
            <div className="mt-5 space-y-4 text-sm text-slate-300">
              <div className="rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4">
                <p className="font-semibold text-white">Rule</p>
                <p className="mt-2 text-sm text-slate-400">Ensure the autonomous load-shedding plan remains within safety bounds before execution.</p>
              </div>
              <div className="rounded-3xl border border-slate-800/70 bg-slate-950/90 p-4">
                <p className="font-semibold text-white">Queued Action</p>
                <p className="mt-2 text-sm text-slate-400">Discharge BESS and shed Chiller #2 if demand spike remains active.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Audit Table</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Deterministic VETO overrides</h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-slate-300">
            <FileCheck className="h-4 w-4 text-cyan-300" /> Review recent entries
          </div>
        </div>
        <div className="mt-6 overflow-hidden rounded-[28px] border border-slate-800/70 bg-slate-950/90">
          <table className="min-w-full divide-y divide-slate-800 text-left text-sm text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Triggered By</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {auditEntries.map((entry) => (
                <tr key={entry.id} className="bg-slate-950/80">
                  <td className="whitespace-nowrap px-4 py-4 text-slate-300">{entry.timestamp}</td>
                  <td className="px-4 py-4 text-white">{entry.rule}</td>
                  <td className="px-4 py-4 text-slate-300">{entry.triggeredBy}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs uppercase tracking-[0.22em] ${entry.status === 'VETO' ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                      {entry.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button onClick={onReject} className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-5 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15">
            <AlertTriangle className="h-4 w-4" /> Reject Override
          </button>
          <button onClick={onApprove} className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
            <ShieldCheck className="h-4 w-4" /> Approve Action
          </button>
        </div>
      </div>
    </motion.div>
  )
}
