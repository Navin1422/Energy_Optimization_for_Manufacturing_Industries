import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Cpu, Database, Flame, RefreshCcw, ShieldCheck, Sparkles, Terminal, Thermometer, Zap } from 'lucide-react'
import ExecutiveCommandCenter from './pages/ExecutiveCommandCenter'
import EnergyScada from './pages/EnergyScada'
import AssetHealth from './pages/AssetHealth'
import SwarmNetwork from './pages/SwarmNetwork'
import SafetyGovernance from './pages/SafetyGovernance'
import type { AgentCard, AuditEntry, LogLine, TariffRule, TelemetryPoint } from './types'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const formatClock = (date: Date) => date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
const makeLabel = (date: Date) => date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })

const INITIAL_TELEMETRY: TelemetryPoint[] = Array.from({ length: 12 }, (_, index) => {
  const base = 815 + Math.sin(index * 0.7) * 16 + (Math.random() - 0.5) * 12
  return {
    label: makeLabel(new Date(Date.now() - (11 - index) * 5000)),
    load: clamp(Math.round(base), 740, 930),
    timestamp: Date.now() - (11 - index) * 5000,
  }
})

const INITIAL_AGENT_GRID: AgentCard[] = [
  { id: 'scada', name: 'SCADA Ingestion Agent', state: 'monitoring', detail: 'Edge telemetry fusion' },
  { id: 'tariff', name: 'Utility Tariff Agent', state: 'monitoring', detail: 'Rate prediction active' },
  { id: 'load', name: 'Facility Load Agent', state: 'monitoring', detail: 'Demand profile ready' },
  { id: 'bess', name: 'Battery (BESS) Agent', state: 'monitoring', detail: 'SoC optimization live' },
  { id: 'pdm', name: 'Predictive Maintenance (PdM) Agent', state: 'monitoring', detail: 'Vibration analytics' },
  { id: 'safety', name: 'Machine Safety Guard Agent', state: 'monitoring', detail: 'VETO lattice engaged' },
  { id: 'cfo', name: 'CFO Orchestrator Agent', state: 'monitoring', detail: 'Cost-risk balancing' },
]

const INITIAL_LOGS: LogLine[] = [
  { id: 'l1', time: '15:07:45', source: 'SCADA', message: 'Synced latest plant telemetry. Baseline load stable.', level: 'info' },
  { id: 'l2', time: '15:07:52', source: 'Utility', message: 'Forecast update: peak window in 9m. Adjusting arbitrage.', level: 'info' },
  { id: 'l3', time: '15:07:55', source: 'PdM', message: 'Chiller #1 vibration trending above safe threshold.', level: 'veto' },
  { id: 'l4', time: '15:08:00', source: 'SAFETY', message: 'Ready to approve gate actions for peak mitigation.', level: 'info' },
]

const TARIF_RULES: TariffRule[] = [
  { window: '06:00 - 10:00', price: '$0.22/kWh', status: 'Peak', note: 'Highest demand window; avoid charging.' },
  { window: '10:00 - 18:00', price: '$0.14/kWh', status: 'Mid', note: 'Partial arbitrage window available.' },
  { window: '18:00 - 22:00', price: '$0.26/kWh', status: 'Critical', note: 'Load-shedding recommended during evening spike.' },
]

const AUDIT_ENTRIES: AuditEntry[] = [
  { id: 'a1', rule: 'Max vibration ceiling exceeded', triggeredBy: 'PdM Agent', timestamp: '15:08:12', reason: 'Chiller #1 vibration spiked to 7.8 mm/s', status: 'VETO' },
  { id: 'a2', rule: 'Thermal drift tolerance exceeded', triggeredBy: 'Safety Agent', timestamp: '15:09:03', reason: 'Plant thermal drift reached 54%', status: 'CLEARED' },
  { id: 'a3', rule: 'Demand ceiling approaching', triggeredBy: 'SCADA Agent', timestamp: '15:09:45', reason: 'Projected load path above 1000 kW', status: 'VETO' },
]

const navItems = [
  { path: '/', label: 'EXECUTIVE', icon: Sparkles },
  { path: '/energy-scada', label: 'SCADA', icon: Terminal },
  { path: '/asset-health', label: 'ASSET', icon: ShieldCheck },
  { path: '/swarm-network', label: 'SWARM', icon: Database },
  { path: '/safety-governance', label: 'SAFETY', icon: AlertTriangle },
]

const addLogEntry = (lines: LogLine[], source: string, message: string, level: LogLine['level']) => [
  { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` , time: formatClock(new Date()), source, message, level },
  ...lines,
].slice(0, 12)

const buildNextLoad = (current: number, spike: boolean, bearingFault: boolean, manualOverride: boolean) => {
  const oscillation = Math.sin(Date.now() / 2500) * 14
  const jitter = (Math.random() - 0.5) * 22
  const spikeBoost = spike ? 300 : 0
  const faultDrift = bearingFault ? 28 : 0
  const overrideSmoothing = manualOverride ? -62 : 0
  return clamp(Math.round(815 + oscillation + jitter + spikeBoost + faultDrift + overrideSmoothing), 720, 1088)
}

const routeTitles: Record<string, string> = {
  '/': 'Executive Command Center',
  '/energy-scada': 'SCADA Telemetry & Energy Arbitrage',
  '/asset-health': 'Predictive Maintenance & Asset Analytics',
  '/swarm-network': 'AI Swarm Orchestrator',
  '/safety-governance': 'Safety Guard & HITL Audit Log',
}

function AppShell() {
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>(INITIAL_TELEMETRY)
  const [utcTime, setUtcTime] = useState(new Date())
  const [spikeActive, setSpikeActive] = useState(false)
  const [bearingFault, setBearingFault] = useState(false)
  const [manualOverride, setManualOverride] = useState(false)
  const [logLines, setLogLines] = useState<LogLine[]>(INITIAL_LOGS)
  const [agentGrid, setAgentGrid] = useState<AgentCard[]>(INITIAL_AGENT_GRID)
  const [bessSoc, setBessSoc] = useState(82)
  const [demandAlert, setDemandAlert] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  const location = useLocation()
  const currentLoad = telemetry.at(-1)?.load ?? 0
  const liveRate = 0.48
  const monthlySavings = 4850
  const demandStatus = demandAlert ? 'ACTIVE SPIKE' : 'NORMAL'
  const statusClass = demandAlert ? 'bg-rose-500/15 text-rose-200 border border-rose-500/30 shadow-[0_0_24px_rgba(251,113,133,0.18)]' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 shadow-[0_0_18px_rgba(52,211,153,0.18)]'
  const pageTitle = routeTitles[location.pathname] ?? 'VoltGuard AI'

  const systemRisk = useMemo(() => clamp(Math.round(((currentLoad - 720) / 3.6) * 1.1), 18, 98), [currentLoad])
  const tariffRules = TARIF_RULES
  const auditEntries = AUDIT_ENTRIES

  useEffect(() => {
    const clockId = window.setInterval(() => setUtcTime(new Date()), 1000)
    return () => window.clearInterval(clockId)
  }, [])

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTelemetry((prev) => {
        const nextLoad = buildNextLoad(prev[prev.length - 1]?.load ?? 815, spikeActive, bearingFault, manualOverride)
        if (spikeActive && !demandAlert && nextLoad >= 1000) {
          setDemandAlert(true)
          setLogLines((lines) => addLogEntry(lines, 'SCADA', `ALERT: +300 kW spike threshold breached at ${nextLoad} kW`, 'alert'))
        }
        return [...prev.slice(-11), { label: makeLabel(new Date()), load: nextLoad, timestamp: Date.now() }]
      })

      setBessSoc((prev) => clamp(prev + (spikeActive ? -3 : 1), 20, 96))
      setAgentGrid((prev) =>
        prev.map((agent) => {
          if (agent.id === 'tariff' || agent.id === 'load' || agent.id === 'cfo' || agent.id === 'bess') {
            return { ...agent, state: spikeActive ? 'reasoning' : 'monitoring' }
          }
          if (agent.id === 'pdm') {
            return { ...agent, state: bearingFault ? 'veto' : spikeActive ? 'reasoning' : 'monitoring' }
          }
          if (agent.id === 'safety') {
            return { ...agent, state: spikeActive ? 'veto' : 'monitoring' }
          }
          return agent
        }),
      )
    }, 5000)

    return () => window.clearInterval(interval)
  }, [spikeActive, bearingFault, manualOverride, demandAlert])

  const handleInject = () => {
    setSpikeActive(true)
    setModalOpen(true)
    setManualOverride(false)
    setDemandAlert(false)
    setLogLines((lines) => addLogEntry(lines, 'SCADA', 'Injecting +300 kW spike for stress simulation.', 'alert'))
  }

  const handleReset = () => {
    setTelemetry(INITIAL_TELEMETRY)
    setSpikeActive(false)
    setModalOpen(false)
    setBearingFault(false)
    setManualOverride(false)
    setDemandAlert(false)
    setBessSoc(82)
    setAgentGrid(INITIAL_AGENT_GRID)
    setLogLines((lines) => addLogEntry(lines, 'SYSTEM', 'Simulation reset. Autonomous swarm returning to baseline.', 'info'))
  }

  const handleBearingFailure = () => {
    setBearingFault(true)
    setLogLines((lines) => addLogEntry(lines, 'PdM', 'Bearing failure pattern detected on Chiller #1. Health degradation engaged.', 'veto'))
  }

  const handleCharge = () => setBessSoc((prev) => clamp(prev + 8, 20, 96))
  const handleDischarge = () => setBessSoc((prev) => clamp(prev - 10, 20, 96))
  const handleGenerateWorkOrder = () => setLogLines((lines) => addLogEntry(lines, 'MAINT', 'Maintenance work order generated for Chiller #1 asset team.', 'info'))
  const handleApprove = () => {
    setModalOpen(false)
    setSpikeActive(false)
    setManualOverride(false)
    setDemandAlert(false)
    setLogLines((lines) => addLogEntry(lines, 'CFO Orchestrator', '? APPROVED: Discharging BESS and shedding Chiller #2.', 'exec'))
  }
  const handleReject = () => {
    setModalOpen(false)
    setManualOverride(true)
    setLogLines((lines) => addLogEntry(lines, 'SAFETY', '? REJECTED: Manual override engaged.', 'alert'))
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1760px] overflow-hidden">
        <aside className={`${sidebarOpen ? 'w-[280px]' : 'w-[92px]'} flex flex-col border-r border-slate-800/70 bg-slate-950/95 transition-all duration-300`}>
          <div className="flex items-center justify-between gap-3 px-4 py-5">
            <div className="space-y-1">
              <p className={`text-sm font-semibold uppercase tracking-[0.28em] ${sidebarOpen ? 'text-slate-100' : 'text-slate-400'}`}>VoltGuard</p>
              {sidebarOpen ? <p className="text-xs text-slate-500">Autonomous VPP</p> : null}
            </div>
            <button onClick={() => setSidebarOpen((open) => !open)} className="rounded-full border border-slate-800/80 bg-slate-900/80 p-2 text-slate-300 transition hover:border-slate-600">
              <span>{sidebarOpen ? '<' : '>'}</span>
            </button>
          </div>

          <nav className="flex flex-1 flex-col gap-2 px-3 py-3">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink key={item.path} to={item.path} end className={({ isActive }) => `group flex items-center gap-3 rounded-[24px] px-4 py-3 text-sm font-semibold transition ${isActive ? 'bg-slate-900/80 text-cyan-300 shadow-[0_16px_64px_rgba(34,211,238,0.12)]' : 'text-slate-400 hover:bg-slate-900/70 hover:text-slate-100'}`}>
                  <Icon className="h-5 w-5" />
                  {sidebarOpen ? <span>{item.label}</span> : null}
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-auto rounded-t-[32px] border-t border-slate-800/70 bg-slate-950/90 p-4 text-xs text-slate-500">
            {sidebarOpen ? 'Cyber-industrial dashboard with real-time orchestration.' : 'Cyber dashboard'}
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-800/70 bg-slate-950/95 px-6 py-4 backdrop-blur-xl">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.28em] text-slate-500">{pageTitle}</p>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 ${statusClass}`}>
                    <span className={demandAlert ? 'animate-pulse text-rose-300' : 'animate-pulse text-emerald-300'}>?</span>
                    {demandStatus}
                  </span>
                  <span className="rounded-full border border-slate-800/70 bg-slate-900/80 px-3 py-2 text-slate-300">UTC {utcTime.toISOString().slice(11, 19)}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={handleInject} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
                  <Zap className="h-4 w-4" /> Inject +300 kW Spike
                </button>
                <button onClick={handleBearingFailure} className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/10">
                  <Thermometer className="h-4 w-4" /> Simulate Bearing Damage
                </button>
                <button onClick={handleReset} className="inline-flex items-center gap-2 rounded-full border border-slate-800/70 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:border-slate-600">
                  <RefreshCcw className="h-4 w-4" /> Reset
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-6">
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }}>
                <Routes location={location}>
                  <Route path="/" element={<ExecutiveCommandCenter telemetry={telemetry} currentLoad={currentLoad} demandAlert={demandAlert} bessSoc={bessSoc} monthlySavings={monthlySavings} liveRate={liveRate} systemRisk={systemRisk} agentGrid={agentGrid} onInject={handleInject} onBearingFailure={handleBearingFailure} onReset={handleReset} />} />
                  <Route path="/energy-scada" element={<EnergyScada telemetry={telemetry} bessSoc={bessSoc} onCharge={handleCharge} onDischarge={handleDischarge} tariffRules={tariffRules} demandAlert={demandAlert} />} />
                  <Route path="/asset-health" element={<AssetHealth telemetry={telemetry} bearingFault={bearingFault} onGenerateWorkOrder={handleGenerateWorkOrder} agentGrid={agentGrid} />} />
                  <Route path="/swarm-network" element={<SwarmNetwork agentGrid={agentGrid} logLines={logLines} />} />
                  <Route path="/safety-governance" element={<SafetyGovernance auditEntries={auditEntries} demandAlert={demandAlert} onApprove={handleApprove} onReject={handleReject} />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <AnimatePresence>
        {modalOpen ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm px-4">
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="w-full max-w-2xl overflow-hidden rounded-[32px] border border-slate-800/80 bg-slate-950/95 p-7 shadow-[0_38px_120px_rgba(15,23,42,0.7)]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.28em] text-amber-300">?? HITL Approval Required</p>
                  <h2 className="mt-2 text-3xl font-semibold text-white">Autonomous mitigation requires operator signoff</h2>
                </div>
                <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-200">
                  Estimated savings: <span className="font-semibold text-white">$4,850</span>
                </div>
              </div>
              <p className="mt-5 text-slate-300">The swarm proposes discharging BESS and shedding Chiller #2 to avoid a demand charge penalty. Approve now to let the AI orchestrator execute the mitigation plan.</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button onClick={handleReject} className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/25 bg-rose-500/10 px-5 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15">
                  <AlertTriangle className="h-4 w-4 text-rose-300" /> Reject / Manual Override
                </button>
                <button onClick={handleApprove} className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400">
                  <ShieldCheck className="h-4 w-4" /> Approve & Execute
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
