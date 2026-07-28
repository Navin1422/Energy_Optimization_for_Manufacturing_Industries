import { useState } from "react";
import {
  Cpu,
  Send,
  Terminal,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function AiSwarm() {
  const {
    agents,
    toggleAgentStatus,
    logs,
    swarmStrategy,
    setSwarmStrategy,
    executeOperatorCommand,
  } = useApp();

  const [selectedAgent, setSelectedAgent] = useState(agents[0]);
  const [operatorInput, setOperatorInput] = useState("");
  const [consoleResponse, setConsoleResponse] = useState("");

  const handleCommandSubmit = (e) => {
    e.preventDefault();
    if (!operatorInput.trim()) return;

    const res = executeOperatorCommand(operatorInput);
    setConsoleResponse(res);
    setOperatorInput("");
  };

  const handleQuickPrompt = (promptText) => {
    setOperatorInput(promptText);
    const res = executeOperatorCommand(promptText);
    setConsoleResponse(res);
  };

  const activeAgentsCount = agents.filter((a) => a.active).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Cpu className="w-6 h-6 text-brand-500" />
            AI Agent Swarm &amp; Consensus Intelligence
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            7 multi-agent autonomous nodes governing energy optimization and machine safety
          </p>
        </div>

        {/* Strategy Selector */}
        <div className="flex items-center gap-3 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider pl-2">
            Swarm Strategy:
          </span>
          <select
            value={swarmStrategy}
            onChange={(e) => setSwarmStrategy(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold text-xs border border-brand-500/30 focus:outline-none cursor-pointer"
          >
            <option value="PEAK_SHAVING">Peak Demand Shaving (Strict 1,000 kW)</option>
            <option value="SAFETY_FIRST">Equipment Safety First (Zero Thermal Risk)</option>
            <option value="MIN_COST">Time-of-Use Cost Minimization</option>
            <option value="GRID_DEMAND">Grid Demand Response Priority</option>
          </select>
        </div>
      </div>

      {/* Agent Topology Visualizer & Node Network */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.1),transparent_70%)] pointer-events-none" />

        <div className="flex items-center justify-between border-b border-slate-800 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-brand-400 animate-pulse" />
            <h2 className="text-lg font-bold text-white">
              Swarm Topology &amp; Inter-Agent Signal Mesh
            </h2>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/30">
            {activeAgentsCount} / {agents.length} Agents Online &amp; Synchronized
          </span>
        </div>

        {/* Topology Node Network Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 relative z-10">
          {agents.map((agent) => (
            <button
              key={agent.id}
              onClick={() => setSelectedAgent(agent)}
              className={`p-4 rounded-2xl border text-left transition-all duration-300 relative ${
                selectedAgent.id === agent.id
                  ? "bg-brand-500/20 border-brand-400 shadow-lg scale-105"
                  : agent.active
                  ? "bg-slate-800/80 border-slate-700 hover:border-slate-600 hover:bg-slate-800"
                  : "bg-slate-900/50 border-slate-800 opacity-50"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    agent.active ? "bg-emerald-400 animate-ping" : "bg-slate-600"
                  }`}
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleAgentStatus(agent.id);
                  }}
                  className="text-slate-400 hover:text-white"
                  title={agent.active ? "Pause Agent" : "Activate Agent"}
                >
                  {agent.active ? (
                    <ToggleRight className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-5 h-5 text-slate-500" />
                  )}
                </button>
              </div>

              <h3 className="text-xs font-bold text-white leading-tight mb-1">
                {agent.name}
              </h3>
              <span className="text-[10px] text-slate-400 font-mono block">
                {agent.active ? "ONLINE" : "PAUSED"}
              </span>
            </button>
          ))}
        </div>

        {/* Selected Agent Details Pane */}
        {selectedAgent && (
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 relative z-10 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${selectedAgent.bg}`}>
                <Cpu className={`w-5 h-5 ${selectedAgent.color}`} />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm font-sans">{selectedAgent.name}</h4>
                <p className="text-slate-400 font-sans mt-0.5">{selectedAgent.role}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-slate-400">Response Latency: <strong className="text-emerald-400">12ms</strong></span>
              <span className="text-slate-400">Consensus Weight: <strong className="text-brand-400">1.4x</strong></span>
            </div>
          </div>
        )}
      </div>

      {/* Operator Interactive Swarm Command Console */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-brand-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Operator Swarm Command Console
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">Direct Consensus Prompting</span>
        </div>

        {/* Quick Command Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 font-semibold">Quick Operator Commands:</span>
          <button
            onClick={() => handleQuickPrompt("Enforce strict 1,000 kW demand ceiling")}
            className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white text-xs font-medium transition-all"
          >
            "Enforce strict 1,000 kW ceiling"
          </button>
          <button
            onClick={() => handleQuickPrompt("Throttle Chiller #1 by 15% to save energy")}
            className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white text-xs font-medium transition-all"
          >
            "Throttle Chiller #1 by 15%"
          </button>
          <button
            onClick={() => handleQuickPrompt("Force BESS battery peak discharge now")}
            className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white text-xs font-medium transition-all"
          >
            "Force BESS peak discharge"
          </button>
        </div>

        {/* Console Input Form */}
        <form onSubmit={handleCommandSubmit} className="flex gap-2">
          <input
            type="text"
            placeholder="Type operator directive for the AI Swarm (e.g. Prioritize cooling over power savings)..."
            value={operatorInput}
            onChange={(e) => setOperatorInput(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Send className="w-4 h-4" />
            Issue Instruction
          </button>
        </form>

        {consoleResponse && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono animate-fade-in-up">
            <strong>✓ Swarm Response:</strong> {consoleResponse}
          </div>
        )}
      </div>

      {/* Decision Log Feed */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Live Swarm Decision &amp; Veto History
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">20 Most Recent Events</span>
        </div>

        <div className="bg-slate-950 rounded-2xl p-4 font-mono text-xs text-slate-300 space-y-3.5 max-h-80 overflow-y-auto">
          {logs.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3 border-b border-slate-900 pb-2.5 last:border-0 last:pb-0">
              <span className="text-brand-400 font-bold text-[11px] whitespace-nowrap">
                [{entry.time}]
              </span>
              <p
                className={`${
                  entry.type === "veto"
                    ? "text-rose-400 font-semibold"
                    : entry.type === "spike"
                    ? "text-amber-400 font-semibold"
                    : entry.type === "workorder"
                    ? "text-cyan-400"
                    : "text-slate-300"
                }`}
              >
                {entry.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
