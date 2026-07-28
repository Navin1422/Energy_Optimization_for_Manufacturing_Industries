import { NavLink } from "react-router-dom";
import {
  Gauge,
  Activity,
  ShieldCheck,
  Zap,
  DollarSign,
  Cpu,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function ExecutiveOverview() {
  const {
    currentLoad,
    maxLoad,
    monthlySavings,
    co2Avoided,
    batterySOC,
    batteryStatus,
    machines,
    logs,
    injectPowerSpike,
    resetSimulation,
    setBatteryMode,
  } = useApp();

  const warningMachines = machines.filter((m) => m.statusVariant === "warning");
  const loadPercentage = Math.min(100, Math.round((currentLoad / maxLoad) * 100));

  const summaryCards = [
    {
      icon: Zap,
      label: "LIVE FACTORY LOAD",
      value: `${currentLoad}`,
      unit: "kW",
      limit: `${maxLoad} kW`,
      color: loadPercentage > 85 ? "text-rose-500" : loadPercentage > 70 ? "text-amber-500" : "text-emerald-500",
      progress: loadPercentage,
      bg: loadPercentage > 85 ? "bg-rose-500/10" : loadPercentage > 70 ? "bg-amber-500/10" : "bg-emerald-500/10",
      borderColor: loadPercentage > 85 ? "border-rose-500/30" : loadPercentage > 70 ? "border-amber-500/30" : "border-emerald-500/30",
    },
    {
      icon: DollarSign,
      label: "SAVINGS THIS MONTH",
      value: `$${monthlySavings.toLocaleString()}`,
      unit: "Saved",
      sub: `${co2Avoided} Tons CO2 Avoided`,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      borderColor: "border-emerald-500/30",
    },
    {
      icon: Cpu,
      label: "EQUIPMENT HEALTH",
      value: `${machines.length - warningMachines.length} / ${machines.length} Operational`,
      sub: warningMachines.length > 0 ? `${warningMachines.length} Attention Needed` : "All Nominal",
      color: warningMachines.length > 0 ? "text-amber-500" : "text-emerald-500",
      bg: warningMachines.length > 0 ? "bg-amber-500/10" : "bg-emerald-500/10",
      borderColor: warningMachines.length > 0 ? "border-amber-500/30" : "border-emerald-500/30",
      warning: warningMachines.length > 0,
    },
  ];

  const howItWorks = [
    {
      icon: Gauge,
      title: "1. Detects Power Spikes",
      desc: "Monitors real-time factory grid load every second to prevent demand charge penalties.",
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      borderColor: "border-rose-500/30",
    },
    {
      icon: Activity,
      title: "2. Checks Machine Health",
      desc: "Vibration FFT and thermal sensors assess equipment safety before throttling energy.",
      color: "text-violet-500",
      bg: "bg-violet-500/10",
      borderColor: "border-violet-500/30",
    },
    {
      icon: ShieldCheck,
      title: "3. Autonomous Swarm Action",
      desc: "Safety Gatekeeper & BESS battery orchestrate instant peak-shaving responses.",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      borderColor: "border-emerald-500/30",
    },
  ];

  return (
    <div className="space-y-10 scada-bg">
      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-steel-900 to-slate-950 p-8 sm:p-12 lg:p-14 animate-fade-in-up border border-slate-800 shadow-2xl"
        style={{ animationDelay: "0ms" }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.18),transparent_60%)]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px)",
          }}
        />

        <div className="relative z-10 grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/20 text-brand-400 border border-brand-500/30 text-xs font-semibold uppercase tracking-wider mb-5">
              <Zap className="w-3.5 h-3.5 animate-pulse text-brand-400" />
              VoltGuard Autonomous Swarm Engine v2.4
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight tracking-tight">
              Autonomous Industrial{" "}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-400 via-cyan-300 to-emerald-400">
                Energy &amp; Health Protection
              </span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-steel-300 max-w-2xl leading-relaxed">
              Lowering utility peak demand charges while continuously safeguarding heavy factory equipment from mechanical failure.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => injectPowerSpike(300)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-medium text-sm transition-all shadow-lg hover:shadow-amber-500/25 active:scale-95"
              >
                <Zap className="w-4 h-4" />
                Simulate Power Spike (+300 kW)
              </button>

              <NavLink
                to="/ai-swarm"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium transition-all"
              >
                Inspect AI Swarm
                <ArrowRight className="w-4 h-4 text-brand-400" />
              </NavLink>
            </div>
          </div>

          {/* Right Live Micro Widget */}
          <div className="lg:col-span-5 bg-slate-900/90 rounded-2xl p-6 border border-slate-800/90 backdrop-blur-md shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-semibold text-steel-400 uppercase tracking-wider">
                Live Swarm Quick Telemetry
              </span>
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Streaming Live
              </span>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-800/60">
                <span className="text-steel-400">Battery BESS SOC:</span>
                <span className="text-emerald-400 font-bold">{batterySOC}% ({batteryStatus})</span>
              </div>
              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-800/60">
                <span className="text-steel-400">Target Demand Cap:</span>
                <span className="text-brand-400 font-bold">{maxLoad} kW</span>
              </div>
              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-800/60">
                <span className="text-steel-400">Peak Demand Charge Avoided:</span>
                <span className="text-emerald-400 font-bold">$1,240 Today</span>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setBatteryMode("FORCE_DISCHARGE")}
                className="flex-1 text-center py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-all"
              >
                Force Peak Shave
              </button>
              <button
                onClick={resetSimulation}
                className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs transition-all flex items-center gap-1"
                title="Reset simulation data"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid gap-6 md:grid-cols-3">
        {summaryCards.map((card, idx) => (
          <div
            key={card.label}
            className={`rounded-2xl border ${card.borderColor} ${card.bg} backdrop-blur-sm p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 animate-fade-in-up`}
            style={{ animationDelay: `${(idx + 1) * 100}ms` }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-xl ${card.bg} border border-current/20`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>

              {card.warning && (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-500 border border-amber-500/30 animate-pulse-warning">
                  {card.sub}
                </span>
              )}
            </div>

            <p className="text-xs font-bold tracking-[0.15em] text-steel-400 uppercase mb-1">
              {card.label}
            </p>

            <div className={`${card.color} text-3xl font-extrabold mono-value tracking-tight`}>
              {card.value}
              {card.unit && <span className="text-sm ml-1.5 opacity-70 font-sans">{card.unit}</span>}
            </div>

            {card.sub && !card.warning && (
              <p className="text-xs text-steel-400 mt-2 font-medium">{card.sub}</p>
            )}

            {card.progress !== undefined && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-steel-400 mb-1.5 font-mono">
                  <span>Current: {currentLoad} kW</span>
                  <span>Cap: {maxLoad} kW</span>
                </div>

                <div className="w-full h-3 rounded-md bg-steel-800/50 overflow-hidden border border-steel-700/50 relative">
                  <div
                    className="h-full transition-all duration-700 ease-out relative progress-glow"
                    style={{
                      width: `${card.progress}%`,
                      background:
                        card.progress > 85
                          ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                          : "linear-gradient(90deg, #0ea5e9, #0284c7)",
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Industrial Power Distribution Bar */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Zap className="w-5 h-5 text-brand-500" />
              Live Load Breakdown by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time feeder circuit allocation across factory subsystems
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">Total: {currentLoad} kW</span>
        </div>

        {/* Stacked bar */}
        <div className="w-full h-4 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
          <div className="h-full bg-sky-500" style={{ width: "42%" }} title="HVAC Chillers (42%)" />
          <div className="h-full bg-violet-500" style={{ width: "24%" }} title="Heavy Motors (24%)" />
          <div className="h-full bg-amber-500" style={{ width: "18%" }} title="Compressed Air (18%)" />
          <div className="h-full bg-emerald-500" style={{ width: "10%" }} title="CNC Machining (10%)" />
          <div className="h-full bg-indigo-500" style={{ width: "6%" }} title="Auxiliary (6%)" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-sm bg-sky-500" />
            <span className="text-slate-600 dark:text-slate-400">HVAC ({Math.round(currentLoad * 0.42)} kW)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-sm bg-violet-500" />
            <span className="text-slate-600 dark:text-slate-400">Heavy Motors ({Math.round(currentLoad * 0.24)} kW)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-sm bg-amber-500" />
            <span className="text-slate-600 dark:text-slate-400">Air Comp ({Math.round(currentLoad * 0.18)} kW)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-sm bg-emerald-500" />
            <span className="text-slate-600 dark:text-slate-400">CNC Spindles ({Math.round(currentLoad * 0.10)} kW)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-sm bg-indigo-500" />
            <span className="text-slate-600 dark:text-slate-400">Auxiliary ({Math.round(currentLoad * 0.06)} kW)</span>
          </div>
        </div>
      </section>

      {/* System Process Flow */}
      <section className="animate-fade-in-up" style={{ animationDelay: "300ms" }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Autonomous Swarm Workflow
          </h2>
          <NavLink
            to="/ai-swarm"
            className="text-xs font-semibold text-brand-500 hover:text-brand-600 flex items-center gap-1"
          >
            View All 7 Swarm Agents <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {howItWorks.map((step, idx) => (
            <div
              key={step.title}
              className={`relative rounded-2xl border-2 ${step.borderColor} ${step.bg} backdrop-blur-sm p-6 hover:-translate-y-1 transition-all duration-300 animate-fade-in-up`}
              style={{ animationDelay: `${(idx + 1) * 150 + 200}ms` }}
            >
              <div className="p-3 rounded-xl w-fit mb-4 ${step.bg} border border-current/20">
                <step.icon className={`w-6 h-6 ${step.color}`} />
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2 tracking-tight">
                {step.title}
              </h3>

              <p className="text-xs sm:text-sm text-steel-400 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Live AI Log Stream Footer */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Live Swarm Decision Feed
            </h2>
          </div>
          <NavLink to="/ai-swarm" className="text-xs text-brand-500 hover:underline">
            Open Full Swarm Console →
          </NavLink>
        </div>

        <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-300 space-y-2 max-h-48 overflow-y-auto">
          {logs.slice(0, 5).map((log) => (
            <div key={log.id} className="flex items-start gap-2 border-b border-slate-900/80 pb-1.5 last:border-0 last:pb-0">
              <span className="text-brand-400 font-semibold text-[11px] whitespace-nowrap">[{log.time}]</span>
              <span className={log.type === "spike" ? "text-amber-400" : log.type === "veto" ? "text-rose-400" : "text-slate-300"}>
                {log.text}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}