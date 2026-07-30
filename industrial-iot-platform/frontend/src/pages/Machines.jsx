import { useState } from "react";
import {
  Wrench,
  CheckCircle,
  Activity,
  X,
  Search,
} from "lucide-react";
import { useApp } from "../context/AppContext";

function VibrationMeter({ value, max = 10, color }) {
  const percentage = Math.min(100, (value / max) * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-medium">Impeller Vibration</span>
        <span className={`font-mono font-bold ${color}`}>{value} mm/s</span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${percentage}%`,
            background:
              value > 7
                ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                : value > 3.5
                ? "linear-gradient(90deg, #22c55e, #f59e0b)"
                : "linear-gradient(90deg, #22c55e, #16a34a)",
          }}
        />
      </div>
      <div className="flex justify-between text-[10px]">
        <span className={`font-semibold ${color}`}>
          {value > 7 ? "⚠ Critical Threshold Exceeded" : value > 3.5 ? "⚡ Warning Elevation" : "✓ Nominal ISO Class II"}
        </span>
        <span className="text-slate-400 font-mono">Limit: 7.0 mm/s</span>
      </div>
    </div>
  );
}

function TemperatureGauge({ value, color }) {
  const percentage = Math.min(100, (value / 110) * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-medium">Bearing Thermal Sensor</span>
        <span className={`font-mono font-bold ${color}`}>{value}°C</span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${percentage}%`,
            background:
              value > 80
                ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                : "linear-gradient(90deg, #22c55e, #16a34a)",
          }}
        />
      </div>
      <div className="flex justify-between text-[10px]">
        <span className={`font-semibold ${color}`}>
          {value > 80 ? "⚠ Thermal Protection Warning" : "✓ Normal Thermal Operating Range"}
        </span>
        <span className="text-slate-400 font-mono">Limit: 85°C</span>
      </div>
    </div>
  );
}

export default function Machines() {
  const { machines, addWorkOrder, triggerMachineAnomaly } = useApp();
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [showWorkOrderModal, setShowWorkOrderModal] = useState(false);
  const [targetMachineForWO, setTargetMachineForWO] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Work Order Form State
  const [woPriority, setWoPriority] = useState("High");
  const [woAssignedTo, setWoAssignedTo] = useState("Sarah Jenkins (Senior Reliability Eng)");
  const [woIssue, setWoIssue] = useState("");
  const [woNotes, setWoNotes] = useState("");
  const [woSuccessMsg, setWoSuccessMsg] = useState(false);

  const categories = ["All", "HVAC & Cooling", "Compressed Air", "Heavy Motors", "CNC Machining", "Auxiliary"];

  const filteredMachines = machines.filter((m) => {
    const matchesCategory = categoryFilter === "All" || m.category === categoryFilter;
    const matchesStatus =
      statusFilter === "All"
        ? true
        : statusFilter === "Attention"
        ? m.statusVariant === "warning"
        : m.statusVariant === "success";
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.details.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesStatus && matchesSearch;
  });

  const handleOpenWorkOrder = (machine) => {
    setTargetMachineForWO(machine);
    setWoIssue(`${machine.name}: ${machine.details}`);
    setShowWorkOrderModal(true);
  };

  const handleWorkOrderSubmit = (e) => {
    e.preventDefault();
    if (!targetMachineForWO) return;

    addWorkOrder({
      machineId: targetMachineForWO.id,
      machineName: targetMachineForWO.name,
      issue: woIssue || "Scheduled Preventive Maintenance",
      priority: woPriority,
      assignedTo: woAssignedTo,
      notes: woNotes,
    });

    setWoSuccessMsg(true);
    setTimeout(() => {
      setWoSuccessMsg(false);
      setShowWorkOrderModal(false);
      setWoNotes("");
    }, 1500);
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Activity className="w-6 h-6 text-brand-500" />
            Machine Health &amp; Diagnostic Telemetry
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time acoustic vibration spectrum, thermal monitoring &amp; work order management
          </p>
        </div>

        <button
          onClick={() => handleOpenWorkOrder(machines[0])}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold transition-all shadow-md active:scale-95"
        >
          <Wrench className="w-4 h-4" />
          Schedule Maintenance Work Order
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search machine name, component, or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-500"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto py-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                categoryFilter === cat
                  ? "bg-brand-500 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Status Toggle */}
        <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-4">
          <button
            onClick={() => setStatusFilter("All")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium ${
              statusFilter === "All" ? "bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white" : "text-slate-400"
            }`}
          >
            All ({machines.length})
          </button>
          <button
            onClick={() => setStatusFilter("Attention")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium ${
              statusFilter === "Attention" ? "bg-amber-500 text-white font-bold" : "text-amber-500"
            }`}
          >
            Attention ({machines.filter((m) => m.statusVariant === "warning").length})
          </button>
        </div>
      </div>

      {/* Machine Cards Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredMachines.map((chiller) => (
          <div
            key={chiller.id}
            onClick={() => setSelectedMachine(chiller)}
            className="group relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer"
          >
            {/* Header row */}
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold block mb-1">
                  {chiller.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-brand-500 transition-colors">
                  {chiller.name}
                </h2>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  chiller.statusVariant === "warning"
                    ? "bg-amber-500/10 text-amber-500 border-amber-500/30 animate-pulse-warning"
                    : "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                }`}
              >
                {chiller.status}
              </span>
            </div>

            {/* Health Index Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs mb-1 font-mono">
                <span className="text-slate-400">Health Index:</span>
                <span
                  className={`font-bold ${
                    chiller.healthScore < 70 ? "text-amber-500" : "text-emerald-500"
                  }`}
                >
                  {chiller.healthScore} / 100
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${chiller.healthScore}%`,
                    background:
                      chiller.healthScore < 70
                        ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                        : "linear-gradient(90deg, #22c55e, #10b981)",
                  }}
                />
              </div>
            </div>

            {/* Telemetry Metrics */}
            <div className="space-y-4 pt-2">
              <VibrationMeter
                value={chiller.vibration}
                color={chiller.vibration > 7 ? "text-rose-500" : chiller.vibration > 3.5 ? "text-amber-500" : "text-emerald-500"}
              />
              <TemperatureGauge
                value={chiller.temperature}
                color={chiller.temperature > 80 ? "text-rose-500" : "text-emerald-500"}
              />
            </div>

            {/* Description Details */}
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3 leading-relaxed">
              {chiller.details}
            </p>

            {/* Action Buttons */}
            <div className="mt-4 flex items-center justify-between pt-2">
              <span className="text-[11px] text-brand-500 font-semibold group-hover:underline">
                View Diagnostics Spectrum →
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenWorkOrder(chiller);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white text-xs font-semibold transition-colors"
              >
                + Work Order
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Machine Diagnostic Spectrum Drawer / Modal */}
      {selectedMachine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in-up">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-brand-500 font-bold">
                  {selectedMachine.category} Diagnostic Telemetry
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                  {selectedMachine.name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedMachine(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Diagnostic stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-400 block font-sans">Acoustic Peak Freq</span>
                <span className="text-base font-bold text-brand-500 mt-0.5 block">{selectedMachine.fftPeakFreq}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-400 block font-sans">Wear Index</span>
                <span className="text-base font-bold text-amber-500 mt-0.5 block">{selectedMachine.wearIndex}%</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-400 block font-sans">Coefficient (COP)</span>
                <span className="text-base font-bold text-emerald-500 mt-0.5 block">{selectedMachine.cop}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-400 block font-sans">Operating Hours</span>
                <span className="text-base font-bold text-slate-300 mt-0.5 block">{selectedMachine.runHours} hrs</span>
              </div>
            </div>

            {/* FFT Spectrum Visualization */}
            <div className="p-5 rounded-2xl bg-slate-950 text-slate-200 border border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-300 font-mono">FFT Acoustic Vibration Spectrum Analysis</span>
                <span className="text-brand-400 text-[11px]">Sensor Node #04 (1,000 Hz Sampling)</span>
              </div>
              {/* Simulated FFT Spectrum Bars */}
              <div className="h-28 flex items-end justify-between gap-1.5 pt-2">
                {[15, 22, 45, 88, 30, 18, 62, 95, 40, 25, 12, 35, 70, 50, 20, 10].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                    <div
                      className={`w-full rounded-t transition-all ${
                        h > 80 ? "bg-rose-500" : h > 50 ? "bg-amber-500" : "bg-sky-500"
                      }`}
                      style={{ height: `${h}%` }}
                      title={`Harmonic #${i + 1}: ${h * 3} Hz`}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-1">
                <span>0 Hz</span>
                <span>250 Hz (Main Shaft)</span>
                <span>500 Hz (Bearing Slot)</span>
                <span>1,000 Hz</span>
              </div>
            </div>

            {/* Diagnostic Action Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex gap-2">
                <button
                  onClick={() => triggerMachineAnomaly(selectedMachine.id, "vibration")}
                  className="px-3 py-2 rounded-xl bg-amber-500/20 text-amber-500 hover:bg-amber-500/30 border border-amber-500/30 text-xs font-semibold"
                >
                  Simulate Vibration Surge
                </button>
                <button
                  onClick={() => triggerMachineAnomaly(selectedMachine.id, "temperature")}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 text-rose-500 hover:bg-rose-500/30 border border-rose-500/30 text-xs font-semibold"
                >
                  Simulate Overheat
                </button>
              </div>

              <button
                onClick={() => {
                  const m = selectedMachine;
                  setSelectedMachine(null);
                  handleOpenWorkOrder(m);
                }}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-all shadow-md"
              >
                Schedule Work Order for {selectedMachine.name}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Work Order Modal Form */}
      {showWorkOrderModal && targetMachineForWO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in-up">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Wrench className="w-5 h-5 text-brand-500" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  New Preventive Work Order
                </h3>
              </div>
              <button
                onClick={() => setShowWorkOrderModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {woSuccessMsg ? (
              <div className="p-6 text-center space-y-3">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
                <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Work Order Scheduled!
                </h4>
                <p className="text-xs text-slate-400">
                  Queued in system and assigned to technician. Swarm alert updated.
                </p>
              </div>
            ) : (
              <form onSubmit={handleWorkOrderSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Target Equipment
                  </label>
                  <input
                    type="text"
                    disabled
                    value={targetMachineForWO.name}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Issue Description / Symptom
                  </label>
                  <input
                    type="text"
                    required
                    value={woIssue}
                    onChange={(e) => setWoIssue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Priority Level
                    </label>
                    <select
                      value={woPriority}
                      onChange={(e) => setWoPriority(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="Low">Low Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="High">High Priority</option>
                      <option value="Critical">Critical Emergency</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Assign Technician
                    </label>
                    <select
                      value={woAssignedTo}
                      onChange={(e) => setWoAssignedTo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="Sarah Jenkins (Senior Reliability Eng)">Sarah Jenkins</option>
                      <option value="Marcus Vance (Mechanical Specialist)">Marcus Vance</option>
                      <option value="David Chen (HVAC Tech Lead)">David Chen</option>
                      <option value="On-Call Duty Engineer">On-Call Duty Engineer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Special Work Order Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter diagnostic details, required replacement part serials..."
                    value={woNotes}
                    onChange={(e) => setWoNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowWorkOrderModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold transition-all shadow-md"
                  >
                    Create &amp; Dispatch Work Order
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
