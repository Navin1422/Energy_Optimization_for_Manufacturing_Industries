import { useApp } from "../context/AppContext";
import { SafetyDecisionLog } from "../components/safety/SafetyDecisionLog";

function StatCard({ label, value, color, icon, sub }) {
  return (
    <div
      className="p-5 rounded-2xl border transition-all duration-200 relative overflow-hidden"
      style={{
        background: "linear-gradient(145deg, #0f172a, #1e293b)",
        borderColor: `${color}30`,
        borderTop: `3px solid ${color}`,
      }}
    >
      <div className="absolute top-4 right-4 text-3xl opacity-15">{icon}</div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">{label}</p>
      <p className="text-3xl font-extrabold" style={{ color }}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

export default function SafetyGuard() {
  const {
    safetyDecisions,
    hitlRequests,
    safetyStats,
    isPipelineRunning,
    triggerBackendPipeline,
    backendHealth,
  } = useApp();

  const decisionList = Object.values(safetyDecisions || {});
  const approved = decisionList.filter((d) => d.verdict === "APPROVED").length;
  const vetoed = decisionList.filter((d) => d.verdict === "VETOED").length;
  const hitlCount = decisionList.filter((d) => d.verdict === "HITL_REQUIRED").length;
  const totalSavings = decisionList.reduce((s, d) => s + (d.estimated_savings_usd || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 relative overflow-hidden shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 text-2xl shadow-lg">
              🛡️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-100">Machine Safety Guard Agent</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  Gemini 2.5 Flash
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                Independent VETO gatekeeper for all factory recommendations. Enforces industrial safety constraints, computes estimated dollar savings, and escalates high-risk decisions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => triggerBackendPipeline()}
              disabled={isPipelineRunning}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-50"
            >
              {isPipelineRunning ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Evaluating Swarm...</span>
                </>
              ) : (
                <>
                  <span>↻ Run Safety Evaluation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Backend & WS Status */}
      <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              backendHealth?.status === "healthy" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
            }`}
          />
          <span>FastAPI Backend: <strong className="text-slate-200">{backendHealth?.status || "Checking..."}</strong></span>
        </div>
        <div className="flex items-center gap-3">
          <span>WebSocket Feed: <code className="text-indigo-400 font-mono">/safety/ws</code></span>
          {safetyStats && (
            <span className="text-slate-500">
              · Active WS: <strong className="text-slate-300">{safetyStats.active_ws_connections || 0}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="Total Evaluated" value={decisionList.length} color="#6366f1" icon="🔍" />
        <StatCard label="Auto-Approved" value={approved} color="#22c55e" icon="✅" sub="Low-risk" />
        <StatCard label="Vetoed" value={vetoed} color="#ef4444" icon="🚫" sub="Blocked" />
        <StatCard label="HITL Pending" value={hitlRequests.length || hitlCount} color="#f59e0b" icon="👤" sub="Needs Human" />
        <StatCard
          label="Total Savings"
          value={`$${totalSavings.toLocaleString()}`}
          color="#10b981"
          icon="💰"
          sub="Estimated USD"
        />
      </div>

      {/* Decision Log */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/80 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">Safety Decision Audit Trail</h2>
          <span className="text-xs text-slate-500">{decisionList.length} decisions in current session</span>
        </div>

        <SafetyDecisionLog decisions={safetyDecisions} hitlRequests={hitlRequests} />
      </div>

      {/* Veto Rules Panel */}
      <div className="p-6 rounded-2xl border border-slate-800 bg-slate-950 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <span>🔒 Safety Guard Rules (Gemini System Prompt)</span>
        </h3>
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-2">
            <h4 className="font-bold text-rose-400 uppercase tracking-wider text-[11px]">Auto-VETO Conditions</h4>
            <ul className="list-disc list-inside text-slate-400 space-y-1">
              <li>Emergency shutdown of sole coolant source machine</li>
              <li>Load-cut dropping plant capacity below 40%</li>
              <li>Action on healthy machine (health score &gt; 85)</li>
              <li>Contradictory actions (increasing load on overheating unit)</li>
              <li>&gt;72h unplanned downtime during peak production</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2">
            <h4 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">HITL Escalation Conditions</h4>
            <ul className="list-disc list-inside text-slate-400 space-y-1">
              <li>Risk score between 60–80</li>
              <li>Estimated downtime &gt; 4 hours</li>
              <li>Cost savings &gt; $10,000 (high-value decision)</li>
              <li>Critical machine full shutdown</li>
              <li>Action affects &gt; 3 interconnected assets</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
