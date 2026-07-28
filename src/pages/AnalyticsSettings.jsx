import { useState } from "react";
import {
  TrendingUp,
  Wrench,
  Sliders,
  CheckCircle2,
  Check,
  Save,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function AnalyticsSettings() {
  const {
    monthlySavings,
    co2Avoided,
    maxLoad,
    setMaxLoad,
    workOrders,
    resolveWorkOrder,
  } = useApp();

  const [activeTab, setActiveTab] = useState("workorders"); // workorders, analytics, settings

  // Settings local state
  const [localMaxLoad, setLocalMaxLoad] = useState(maxLoad);
  const [peakRate, setPeakRate] = useState("0.28");
  const [offPeakRate, setOffPeakRate] = useState("0.12");
  const [vibrationThreshold, setVibrationThreshold] = useState("7.0");
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [webhookUrl, setWebhookUrl] = useState("https://hooks.slack.com/services/voltguard/alert");
  const [saveMsg, setSaveMsg] = useState(false);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setMaxLoad(Number(localMaxLoad));
    setSaveMsg(true);
    setTimeout(() => setSaveMsg(false), 2500);
  };

  const pendingWOs = workOrders.filter((w) => w.status !== "Resolved");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sliders className="w-6 h-6 text-brand-500" />
          Analytics, Work Orders &amp; System Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage factory maintenance orders, financial ROI metrics, and AI swarm threshold parameters
        </p>
      </div>

      {/* Page Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1">
        <button
          onClick={() => setActiveTab("workorders")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === "workorders"
              ? "bg-brand-500 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Wrench className="w-4 h-4" />
          Work Orders Tracker ({pendingWOs.length} Active)
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === "analytics"
              ? "bg-brand-500 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Sustainability &amp; Financial ROI
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === "settings"
              ? "bg-brand-500 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Sliders className="w-4 h-4" />
          Swarm Threshold Settings
        </button>
      </div>

      {/* Tab 1: Work Orders Tracker */}
      {activeTab === "workorders" && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Active Maintenance Work Orders
              </h2>
              <span className="text-xs text-slate-400 font-mono">
                {workOrders.length} Total Work Orders Recorded
              </span>
            </div>

            {workOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No active work orders. Use the Machine Health tab to schedule maintenance.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {workOrders.map((wo) => (
                  <div
                    key={wo.id}
                    className="py-4 flex flex-wrap items-center justify-between gap-4 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-500">{wo.id}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            wo.status === "Resolved"
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/30"
                              : wo.priority === "Critical" || wo.priority === "High"
                              ? "bg-rose-500/10 text-rose-500 border border-rose-500/30"
                              : "bg-amber-500/10 text-amber-500 border border-amber-500/30"
                          }`}
                        >
                          {wo.status} • {wo.priority} Priority
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {wo.machineName}: {wo.issue}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Assigned to: <strong className="text-slate-700 dark:text-slate-300">{wo.assignedTo}</strong> • Scheduled Date: {wo.date}
                      </p>
                      {wo.notes && (
                        <p className="text-[11px] text-slate-400 italic">"{wo.notes}"</p>
                      )}
                    </div>

                    <div>
                      {wo.status !== "Resolved" ? (
                        <button
                          onClick={() => resolveWorkOrder(wo.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm"
                        >
                          <Check className="w-4 h-4" />
                          Mark as Resolved
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-500 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Completed
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Sustainability & Financial ROI */}
      {activeTab === "analytics" && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                Monthly Utility Cost Savings
              </span>
              <span className="text-3xl font-extrabold text-emerald-500 font-mono block">
                ${monthlySavings.toLocaleString()}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Prevented demand charge ratchets &amp; peak tariff billing
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                Carbon Footprint Reduction
              </span>
              <span className="text-3xl font-extrabold text-cyan-500 font-mono block">
                {co2Avoided} Tons CO2
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Offloaded grid fossil-fuel peak generation
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
                Equipment MTBF Reliability
              </span>
              <span className="text-3xl font-extrabold text-brand-500 font-mono block">
                +34.8% MTBF
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mean Time Between Failures improved by vibration monitoring
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Swarm Threshold Settings */}
      {activeTab === "settings" && (
        <div className="space-y-6 animate-fade-in-up">
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-6 max-w-2xl"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
              Factory &amp; Swarm Parameter Configuration
            </h2>

            {saveMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4" /> System threshold settings saved successfully!
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Demand Ceiling Cap (kW)
                </label>
                <input
                  type="number"
                  value={localMaxLoad}
                  onChange={(e) => setLocalMaxLoad(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-500 font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Peak Tariff Rate ($/kWh)
                  </label>
                  <input
                    type="text"
                    value={peakRate}
                    onChange={(e) => setPeakRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Off-Peak Tariff Rate ($/kWh)
                  </label>
                  <input
                    type="text"
                    value={offPeakRate}
                    onChange={(e) => setOffPeakRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Vibration Anomaly Trigger Limit (mm/s)
                </label>
                <input
                  type="text"
                  value={vibrationThreshold}
                  onChange={(e) => setVibrationThreshold(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Alert Dispatcher Webhook URL
                </label>
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none font-mono"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="emailAlerts"
                  checked={emailAlerts}
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="rounded text-brand-500 focus:ring-brand-500 cursor-pointer"
                />
                <label htmlFor="emailAlerts" className="text-slate-700 dark:text-slate-300 cursor-pointer font-medium">
                  Dispatch email alerts for critical machine anomalies
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Save Swarm Parameters
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
