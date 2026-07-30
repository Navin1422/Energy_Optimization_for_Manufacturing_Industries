import { motion } from 'framer-motion'
import { Activity, Database, Flame, ShieldCheck, Sparkles, Terminal } from 'lucide-react'
import type { AgentCard, LogLine } from '../types'

type SwarmNetworkProps = {
  agentGrid: AgentCard[]
  logLines: LogLine[]
}

const nodeStatusColor = (state: AgentCard['state']) => {
  if (state === 'monitoring') return 'bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.35)]'
  if (state === 'reasoning') return 'bg-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.35)]'
  return 'bg-rose-400 shadow-[0_0_18px_rgba(251,113,133,0.35)]'
}

export default function SwarmNetwork({ agentGrid, logLines }: SwarmNetworkProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.24 }} className="space-y-6">
      <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-slate-500">AI Swarm Orchestrator</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Agent Network</h2>
          </div>
          <div className="inline-flex items-center gap-3 rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-slate-300">
            <Sparkles className="h-4 w-4 text-cyan-300" /> Real-time inference
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {agentGrid.map((agent) => (
            <div key={agent.id} className="rounded-[28px] border border-slate-800/70 bg-slate-950/90 p-5 shadow-[0_18px_42px_rgba(15,23,42,0.24)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">{agent.name}</p>
                  <p className="mt-2 text-sm text-slate-300">{agent.detail}</p>
                </div>
                <span className={`inline-flex h-3.5 w-3.5 rounded-full ${nodeStatusColor(agent.state)}`} />
              </div>
              <div className="mt-5 flex items-center gap-3 text-sm text-slate-400">
                <Flame className="h-4 w-4 text-rose-400" />
                {agent.state === 'monitoring' ? 'Monitoring stream health' : agent.state === 'reasoning' ? 'Inferencing candidate actions' : 'VETO guard engaged'}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-[32px] border border-slate-800/70 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.34)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Terminal</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Agent Thought Log</h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-2 text-sm text-emerald-300">
            <Terminal className="h-4 w-4" /> Live stream
          </div>
        </div>
        <div className="mt-6 h-[420px] overflow-y-auto rounded-[28px] border border-slate-800/70 bg-slate-950 p-4 font-mono text-sm leading-6 text-emerald-400 shadow-[inset_0_0_24px_rgba(52,211,153,0.08)]">
          <div className="space-y-3">
            {logLines.map((log) => (
              <motion.div key={log.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-slate-800/70 bg-slate-900/90 px-3 py-3">
                <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.24em] text-slate-500">
                  <span>[{log.time}]</span>
                  <span>{log.source}</span>
                  <span className={log.level === 'exec' ? 'text-emerald-300' : log.level === 'alert' ? 'text-rose-300' : 'text-slate-400'}>{log.level.toUpperCase()}</span>
                </div>
                <p className="mt-2 text-sm text-slate-200">{log.message}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
