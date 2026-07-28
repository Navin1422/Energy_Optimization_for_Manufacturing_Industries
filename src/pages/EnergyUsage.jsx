import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from "recharts";
import {
  Zap,
  BatteryCharging,
  RotateCcw,
  Download,
  Clock,
  DollarSign,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function EnergyUsage() {
  const {
    loadData,
    currentLoad,
    maxLoad,
    batterySOC,
    batteryStatus,
    batteryMode,
    setBatteryMode,
    injectPowerSpike,
    resetSimulation,
    monthlySavings,
  } = useApp();

  const [exportNotice, setExportNotice] = useState(false);

  const handleExportCSV = () => {
    const headers = "Time,Load (kW),Forecast (kW),Battery SOC (%)\n";
    const rows = loadData
      .map((d) => `${d.time},${d.load},${d.forecast},${batterySOC}`)
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `VoltGuard_Energy_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-6 h-6 text-brand-500" />
            Power Usage &amp; BESS Battery Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time grid load vs {maxLoad} kW demand ceiling &amp; BESS battery storage controls
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => injectPowerSpike(300)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium transition-all shadow-sm active:scale-95"
          >
            <Zap className="w-4 h-4" />
            Inject Power Surge (+300 kW)
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-all hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="w-4 h-4 text-brand-500" />
            Export Telemetry CSV
          </button>

          <button
            onClick={resetSimulation}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm transition-all"
            title="Reset Simulation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center justify-between animate-fade-in-up">
          <span>✓ Telemetry CSV exported successfully to downloads.</span>
        </div>
      )}

      {/* Main Telemetry Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-xs text-slate-400 font-mono block">LIVE DEMAND</span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                {currentLoad} <span className="text-xs font-sans text-slate-400">kW</span>
              </span>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <span className="text-xs text-slate-400 font-mono block">DEMAND CEILING</span>
              <span className="text-2xl font-extrabold text-rose-500 font-mono">
                {maxLoad} <span className="text-xs font-sans text-slate-400">kW</span>
              </span>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <span className="text-xs text-slate-400 font-mono block">EST. DEMAND SAVINGS</span>
              <span className="text-2xl font-extrabold text-emerald-500 font-mono">
                ${monthlySavings.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/30 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Peak Rate Period ($0.28 / kWh)
            </span>
          </div>
        </div>

        {/* Recharts responsive container */}
        <ResponsiveContainer width="100%" height={340}>
          <LineChart data={loadData} margin={{ top: 15, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
            <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} />
            <YAxis
              domain={[0, 1200]}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => `${val} kW`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "12px",
                color: "#f8fafc",
                fontSize: "12px",
              }}
              formatter={(val, name) => [
                `${val} kW`,
                name === "load" ? "Actual Grid Load" : "AI Forecast Projection",
              ]}
            />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "12px" }} />
            <ReferenceLine
              y={maxLoad}
              stroke="#ef4444"
              strokeDasharray="6 6"
              strokeWidth={2}
              label={{
                value: `Grid Ceiling: ${maxLoad} kW`,
                position: "insideTopRight",
                fill: "#ef4444",
                fontSize: 11,
                fontWeight: "bold",
              }}
            />
            <Line
              type="monotone"
              dataKey="load"
              name="Actual Grid Load"
              stroke="#0ea5e9"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6, fill: "#0ea5e9" }}
            />
            <Line
              type="monotone"
              dataKey="forecast"
              name="AI Forecast Projection"
              stroke="#cbd5e1"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Grid Controls & Battery Section */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* BESS Battery Management Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                <BatteryCharging className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  BESS Storage Bank (500 kWh)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Battery Energy Storage System Status &amp; Manual Override
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                batterySOC < 20
                  ? "bg-rose-500/10 text-rose-500 border-rose-500/30"
                  : "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
              }`}
            >
              SOC: {batterySOC}%
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-500 dark:text-slate-400">Battery Status:</span>
              <span className="font-bold text-brand-500">{batteryStatus}</span>
            </div>

            {/* Gauge bar */}
            <div className="w-full h-4 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
              <div
                className="h-full rounded-lg bg-gradient-to-r from-emerald-500 via-teal-400 to-brand-500 transition-all duration-500"
                style={{ width: `${batterySOC}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              BESS Operating Mode Selection:
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setBatteryMode("AUTO")}
                className={`p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  batteryMode === "AUTO"
                    ? "bg-brand-500 text-white border-brand-500 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                }`}
              >
                Auto Swarm Peak Shaving
              </button>
              <button
                onClick={() => setBatteryMode("FORCE_DISCHARGE")}
                className={`p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  batteryMode === "FORCE_DISCHARGE"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                }`}
              >
                Force Discharge (150 kW)
              </button>
              <button
                onClick={() => setBatteryMode("FORCE_CHARGE")}
                className={`p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  batteryMode === "FORCE_CHARGE"
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                }`}
              >
                Force Grid Recharge
              </button>
              <button
                onClick={() => setBatteryMode("ISLAND")}
                className={`p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  batteryMode === "ISLAND"
                    ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                }`}
              >
                Island Emergency Reserve
              </button>
            </div>
          </div>
        </div>

        {/* Peak Demand Financial Analytics Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Peak Demand Charge Savings
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Utility ratchet penalty prevention metrics
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 block font-medium">Unmitigated Peak</span>
              <span className="text-xl font-bold text-rose-500 font-mono mt-1 block">1,240 kW</span>
              <span className="text-[11px] text-slate-400 mt-1 block">$18.50/kW Demand Charge</span>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-xs text-emerald-600 dark:text-emerald-400 block font-medium">VoltGuard Cap</span>
              <span className="text-xl font-bold text-emerald-500 font-mono mt-1 block">1,000 kW</span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block">240 kW Peak Shaved</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 text-slate-200 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Est. Demand Ratchet Penalty Saved:</span>
              <span className="text-emerald-400 font-bold">$4,440.00 / mo</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Time-of-Use Arbitrage Gain:</span>
              <span className="text-emerald-400 font-bold">$410.00 / mo</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-800">
              <span className="text-white font-bold">Total Monthly Value:</span>
              <span className="text-emerald-400 font-extrabold text-sm">${monthlySavings.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
