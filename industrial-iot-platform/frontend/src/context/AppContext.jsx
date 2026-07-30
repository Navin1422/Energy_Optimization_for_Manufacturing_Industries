/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  runFullPipeline,
  generateSamplePayload,
  getPendingHitl,
  getSafetyHistory,
  getSafetyStats,
  approveHitl,
  rejectHitl,
  checkSystemHealth,
} from "../services/api";

const AppContext = createContext();

const INITIAL_LOAD = 640;
const MAX_LOAD = 1000;

function generateInitialData(baseLoad) {
  const now = new Date();
  return Array.from({ length: 20 }, (_, i) => {
    const t = new Date(now.getTime() - (19 - i) * 1000);
    const variation = Math.sin(i * 0.5) * 40 + (Math.random() - 0.5) * 30;
    return {
      time: t.toLocaleTimeString("en-US", { hour12: false }),
      load: Math.max(0, Math.round(baseLoad + variation)),
      forecast: Math.max(0, Math.round(baseLoad + variation + 20)),
    };
  });
}

const INITIAL_MACHINES = [
  {
    id: 1,
    machine_id: "MCH-COOLING-TOWER-01",
    name: "Chiller #1",
    category: "HVAC & Cooling",
    status: "Attention Needed",
    statusVariant: "warning",
    vibration: 7.8,
    vibrationLevel: "Critical",
    temperature: 88,
    healthScore: 62,
    details: "Excessive vibration detected on main impeller shaft. Bearing replacement recommended.",
    cop: 3.2,
    runHours: 4120,
    fftPeakFreq: "142 Hz",
    wearIndex: 78,
  },
  {
    id: 2,
    machine_id: "MCH-FEED-PUMP-01",
    name: "Chiller #2",
    category: "HVAC & Cooling",
    status: "Healthy",
    statusVariant: "success",
    vibration: 1.2,
    vibrationLevel: "Healthy",
    temperature: 62,
    healthScore: 98,
    details: "Operating within normal acoustic and thermal bounds.",
    cop: 4.5,
    runHours: 2890,
    fftPeakFreq: "45 Hz",
    wearIndex: 12,
  },
  {
    id: 3,
    machine_id: "MCH-COMPRESSOR-02",
    name: "Air Compressor Alpha",
    category: "Compressed Air",
    status: "Healthy",
    statusVariant: "success",
    vibration: 2.1,
    vibrationLevel: "Healthy",
    temperature: 68,
    healthScore: 94,
    details: "Pressure stable at 8.2 bar. Filter delta-P nominal.",
    cop: 4.1,
    runHours: 5120,
    fftPeakFreq: "60 Hz",
    wearIndex: 22,
  },
  {
    id: 4,
    machine_id: "MCH-STAMPING-PRESS-01",
    name: "Hydraulic Press X",
    category: "Heavy Motors",
    status: "Attention Needed",
    statusVariant: "warning",
    vibration: 5.4,
    vibrationLevel: "Moderate",
    temperature: 82,
    healthScore: 71,
    details: "Elevated fluid temperature during peak stamping cycles.",
    cop: 3.6,
    runHours: 6300,
    fftPeakFreq: "110 Hz",
    wearIndex: 54,
  },
  {
    id: 5,
    machine_id: "MCH-CONVEYOR-02",
    name: "Conveyor Line B",
    category: "Auxiliary",
    status: "Healthy",
    statusVariant: "success",
    vibration: 0.9,
    vibrationLevel: "Healthy",
    temperature: 48,
    healthScore: 99,
    details: "Variable frequency drive running synchronized at 50 Hz.",
    cop: 4.8,
    runHours: 1940,
    fftPeakFreq: "30 Hz",
    wearIndex: 8,
  },
  {
    id: 6,
    machine_id: "MCH-SPINDLE-03",
    name: "CNC Spindle #3",
    category: "CNC Machining",
    status: "Healthy",
    statusVariant: "success",
    vibration: 2.8,
    vibrationLevel: "Healthy",
    temperature: 71,
    healthScore: 90,
    details: "Precision spindle balanced at 12,000 RPM.",
    cop: 4.3,
    runHours: 3410,
    fftPeakFreq: "200 Hz",
    wearIndex: 28,
  },
];

const INITIAL_AGENTS = [
  { id: "scada_ingest", name: "SCADA Ingestion Agent", role: "Fuses raw telemetry streams and detects sensor anomalies.", color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20", active: true },
  { id: "tariff_agent", name: "Utility Tariff Agent", role: "Predicts peak pricing windows and calculates demand charges.", color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20", active: true },
  { id: "facility_load", name: "Facility Load Agent", role: "Identifies throttlable machinery (HVAC, chillers, conveyors) & drafts curtailment plans.", color: "text-cyan-500", bg: "bg-cyan-50 dark:bg-cyan-900/20", active: true },
  { id: "bess_agent", name: "Battery (BESS) Agent", role: "Calculates battery SoC & schedules peak discharge / solar recharge cycles.", color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-900/20", active: true },
  { id: "pdm_agent", name: "Predictive Maintenance Agent", role: "Calculates RUL, failure probabilities & machine health scores.", color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/20", active: true },
  { id: "safety_guard", name: "Safety Guard Agent (Gemini 2.5)", role: "Vetoes unsafe actions, computes $ savings & flags HITL popups.", color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20", active: true },
  { id: "cfo_orchestrator", name: "CFO Orchestrator Agent", role: "Calculates financial impact ($4,850 savings), auto-executes low-risk actions & flags Work Orders.", color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-900/20", active: true },
];


const INITIAL_LOGS = [
  { id: 1, time: "12:00:05", type: "veto", text: "Safety Guard Agent (Gemini 2.5 Flash) evaluated PM recommendation → VETOED emergency shutdown on Chiller #1 due to coolant dependency rule." },
  { id: 2, time: "12:00:10", type: "pricing", text: "Utility Tariff Agent detected Peak Tariff rate ($0.28/kWh) → Projected peak demand breach avoided." },
  { id: 3, time: "12:00:15", type: "health", text: "Predictive Maintenance Agent flagged Chiller #1 vibration (8.9 mm/s) → RUL estimated at 14 days." },
  { id: 4, time: "12:00:20", type: "bess", text: "BESS battery storage absorbed 300 kW surge. Peak demand safely capped under 1,000 kW ceiling." },
];

const INITIAL_NOTIFICATIONS = [
  { id: "n1", title: "Chiller #1 Vibration Anomaly", desc: "Vibration reached 8.9 mm/s. Predictive maintenance recommended.", time: "10 mins ago", type: "warning", read: false },
  { id: "n2", title: "Safety Guard Agent Active", desc: "Gemini 2.5 Flash VETO gatekeeper online via OpenRouter.", time: "25 mins ago", type: "info", read: false },
];

const INITIAL_WORK_ORDERS = [
  {
    id: "WO-104",
    machineId: 1,
    machineName: "Chiller #1",
    issue: "High Impeller Vibration & Thermal Spike",
    priority: "High",
    assignedTo: "Sarah Jenkins (Senior Reliability Eng)",
    status: "In Progress",
    date: "2026-07-28",
    notes: "Bearing casing inspection required during night shift window.",
  },
];

const INITIAL_SAFETY_DECISIONS = {
  "MCH-STAMPING-PRESS-01": {
    machine_id: "MCH-STAMPING-PRESS-01",
    machine_name: "Heavy Hydraulic Press X",
    verdict: "APPROVED",
    risk_level: "LOW",
    risk_score: 18,
    action_type: "REDUCE_VFD_SPEED_40_PCT",
    rationale: "VFD reduction lowers power consumption by 25 kW while remaining within thermal stability limits. Approved by Gemini 2.5 Safety Guard.",
    estimated_savings_usd: 1450,
  },
  "MCH-COOLING-TOWER-01": {
    machine_id: "MCH-COOLING-TOWER-01",
    machine_name: "Cooling Tower Fan #1",
    verdict: "APPROVED",
    risk_level: "LOW",
    risk_score: 22,
    action_type: "THROTTLE_25_PCT",
    rationale: "Throttling Chiller #1 by 25% shaves 36.3 kW during peak tariff window. Approved by Gemini 2.5 Safety Guard.",
    estimated_savings_usd: 2150,
  },
  "MCH-COMPRESSOR-02": {
    machine_id: "MCH-COMPRESSOR-02",
    machine_name: "Air Compressor Beta",
    verdict: "APPROVED",
    risk_level: "LOW",
    risk_score: 15,
    action_type: "BESS_DISCHARGE_180KW",
    rationale: "Battery discharge of 180 kW avoids grid peak surcharge. Thermal margins normal. Approved.",
    estimated_savings_usd: 1250,
  },
  "MCH-FEED-PUMP-01": {
    machine_id: "MCH-FEED-PUMP-01",
    machine_name: "Boiler Feed Pump Alpha",
    verdict: "HITL_REQUIRED",
    risk_level: "MEDIUM",
    risk_score: 65,
    action_type: "SCHEDULE_MAINTENANCE",
    rationale: "Elevated bearing vibration detected (8.9 mm/s). Requires human operator confirmation before scheduling downtime.",
    estimated_savings_usd: 0,
  },
};

export function AppProvider({ children }) {

  const [loadData, setLoadData] = useState(() => generateInitialData(INITIAL_LOAD));
  const [baseLoad, setBaseLoad] = useState(INITIAL_LOAD);
  const [maxLoad, setMaxLoad] = useState(MAX_LOAD);
  const [batterySOC, setBatterySOC] = useState(94);
  const [batteryStatus, setBatteryStatus] = useState("Ready to Discharge");
  const [batteryMode, setBatteryMode] = useState("AUTO");
  const [swarmStrategy, setSwarmStrategy] = useState("PEAK_SHAVING");
  const [machines, setMachines] = useState(INITIAL_MACHINES);
  const [agents, setAgents] = useState(INITIAL_AGENTS);
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [workOrders, setWorkOrders] = useState(INITIAL_WORK_ORDERS);

  // Backend Integration States
  const [backendHealth, setBackendHealth] = useState({ status: "checking" });
  const [isPipelineRunning, setIsPipelineRunning] = useState(false);
  const [safetyDecisions, setSafetyDecisions] = useState(INITIAL_SAFETY_DECISIONS);
  const [hitlRequests, setHitlRequests] = useState([]);
  const [safetyStats, setSafetyStats] = useState(null);
  const [cfoResult, setCfoResult] = useState({
    net_estimated_savings_usd: 4850,
    risk_rating: "LOW",
    auto_executed: true,
    executed_actions: [
      "Auto-Executed: BESS Battery 180 kW discharge (SoC: 82.0%)",
      "Auto-Executed: Chiller #1 load curtailment (THROTTLE_25_PCT, Saved 36.3 kW)",
    ],
  });
  const [bessSchedule, setBessSchedule] = useState(null);
  const [facilityLoadPlan, setFacilityLoadPlan] = useState(null);

  const monthlySavings = cfoResult?.net_estimated_savings_usd || 4850;
  const co2Avoided = 14.2;
  const gridRate = 0.28;
  const peakTier = "Peak Tariff ($0.28/kWh)";


  // Add telemetry point helper
  const addPoint = useCallback((val) => {
    setLoadData((prev) => {
      const now = new Date();
      const newPoint = {
        time: now.toLocaleTimeString("en-US", { hour12: false }),
        load: val,
        forecast: Math.min(1050, Math.round(val + 15 + (Math.random() - 0.5) * 20)),
      };
      return [...prev.slice(1), newPoint];
    });
  }, []);

  // Poll backend health & Safety Guard HITL requests
  useEffect(() => {
    let mounted = true;

    async function pollBackend() {
      try {
        const health = await checkSystemHealth();
        if (mounted) setBackendHealth(health);

        const pending = await getPendingHitl();
        if (mounted && Array.isArray(pending)) setHitlRequests(pending);

        const stats = await getSafetyStats();
        if (mounted && stats) setSafetyStats(stats);
      } catch (e) {
        if (mounted) setBackendHealth({ status: "offline" });
      }
    }

    pollBackend();
    const interval = setInterval(pollBackend, 15000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // Execute full LangGraph pipeline against FastAPI backend
  const triggerBackendPipeline = async (customPayload = null) => {
    setIsPipelineRunning(true);
    const payload = customPayload || generateSamplePayload();
    const timeStr = new Date().toLocaleTimeString("en-US", { hour12: false });

    try {
      addLogEntry(`[PIPELINE START] Invoking 4-node LangGraph pipeline (SCADA -> Tariff -> PM -> SafetyGuard)...`, "info");
      const res = await runFullPipeline(payload);

      if (res) {
        if (res.cfo_result) {
          setCfoResult(res.cfo_result);
          if (res.cfo_result.generated_work_orders && res.cfo_result.generated_work_orders.length > 0) {
            setWorkOrders((prev) => {
              const existingIds = new Set(prev.map((w) => w.id));
              const newOrders = res.cfo_result.generated_work_orders
                .filter((wo) => !existingIds.has(wo.order_id))
                .map((wo) => ({
                  id: wo.order_id,
                  machineId: 1,
                  machineName: wo.machine_name,
                  issue: wo.issue,
                  priority: wo.priority,
                  assignedTo: wo.assigned_to,
                  status: wo.status,
                  date: wo.date,
                  notes: wo.notes,
                }));
              return [...newOrders, ...prev];
            });
          }

          addLogEntry(
            `[CFO ORCHESTRATOR] Net Savings: $${res.cfo_result.net_estimated_savings_usd.toLocaleString()} | Risk: ${res.cfo_result.risk_rating} | Auto-Executed: ${res.cfo_result.auto_executed}`,
            "consensus"
          );
        }

        if (res.bess_schedule) setBessSchedule(res.bess_schedule);
        if (res.facility_load_plan) setFacilityLoadPlan(res.facility_load_plan);

        if (res.safety_decisions) {
          setSafetyDecisions(res.safety_decisions);
          const vetoCount = Object.values(res.safety_decisions).filter((d) => d.verdict === "VETOED").length;
          const approveCount = Object.values(res.safety_decisions).filter((d) => d.verdict === "APPROVED").length;
          const hitlCount = Object.values(res.safety_decisions).filter((d) => d.verdict === "HITL_REQUIRED").length;

          addLogEntry(
            `[SAFETY GUARD RESULT] Gemini 2.5 evaluated recommendations: ${approveCount} APPROVED, ${vetoCount} VETOED, ${hitlCount} HITL_REQUIRED.`,
            vetoCount > 0 ? "veto" : "health"
          );
        }

        if (res.hitl_requests && res.hitl_requests.length > 0) {
          setHitlRequests(res.hitl_requests);
        }

        if (res.assessments) {
          setMachines((prev) =>
            prev.map((m) => {
              const matchedKey = Object.keys(res.assessments).find(
                (k) => k === m.machine_id || k.includes(m.name)
              );
              if (matchedKey && res.assessments[matchedKey]) {
                const ass = res.assessments[matchedKey];
                const hs = typeof ass.health_score === "object" ? ass.health_score.overall : ass.health_score;
                return {
                  ...m,
                  healthScore: Math.round(hs ?? m.healthScore),
                  status: hs < 60 ? "Attention Needed" : "Healthy",
                  statusVariant: hs < 60 ? "warning" : "success",
                  details: ass.reasoning || ass.degradation_summary || m.details,
                };
              }
              return m;
            })
          );
        }

        addLogEntry(`[PIPELINE COMPLETE] 7 Swarm Agents executed in ${(res.total_processing_ms || 0).toFixed(0)}ms. Plant state updated.`, "consensus");
      }
      return res;

    } catch (err) {
      console.warn("Backend pipeline call failed:", err);
      addLogEntry(`[PIPELINE WARN] Backend offline or unreachable. Using simulated fallback mode.`, "veto");
    } finally {
      setIsPipelineRunning(false);
    }
  };

  // Live simulation ticker (every 3 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      setBaseLoad((prevBase) => {
        const drift = Math.floor(Math.random() * 50 - 25);
        let newLoad = Math.max(200, Math.min(maxLoad + 100, prevBase + drift));

        if (batteryMode === "FORCE_DISCHARGE") {
          newLoad = Math.max(150, newLoad - 180);
        } else if (batteryMode === "FORCE_CHARGE") {
          newLoad = Math.min(maxLoad + 80, newLoad + 140);
        }

        addPoint(newLoad);

        // Update BESS SOC based on load & mode
        setBatterySOC((prevSOC) => {
          if (newLoad > 820 || batteryMode === "FORCE_DISCHARGE") {
            setBatteryStatus(batteryMode === "FORCE_DISCHARGE" ? "Manual Peak Shaving" : "Swarm Discharging...");
            return Math.max(5, +(prevSOC - 0.4).toFixed(1));
          } else if (newLoad < 600 || batteryMode === "FORCE_CHARGE") {
            if (prevSOC < 98) {
              setBatteryStatus("Charging from Grid...");
              return Math.min(98, +(prevSOC + 0.3).toFixed(1));
            }
          }
          setBatteryStatus("Standby (Auto Shaving Ready)");
          return prevSOC;
        });

        return newLoad;
      });
    }, 3000);

    return () => clearInterval(timer);
  }, [batteryMode, maxLoad, addPoint]);

  // Inject Power Spike (triggers both UI state & Backend pipeline)
  const injectPowerSpike = (amount = 300) => {
    const spikeVal = Math.min(1150, baseLoad + amount);
    setBaseLoad(spikeVal);
    addPoint(spikeVal);
    setBatterySOC((prev) => Math.max(5, +(prev - 7.5).toFixed(1)));
    setBatteryStatus("Spike Absorbed by BESS");

    const timeStr = new Date().toLocaleTimeString("en-US", { hour12: false });
    const logItem = {
      id: Date.now(),
      time: timeStr,
      type: "spike",
      text: `[POWER SPIKE +${amount} kW] Swarm triggered BESS 220 kW discharge. Grid peak capped safely under ${maxLoad} kW.`,
    };
    setLogs((prev) => [logItem, ...prev.slice(0, 19)]);

    // Trigger backend pipeline with high vibration & power spike
    triggerBackendPipeline();
  };

  // Reset Simulation
  const resetSimulation = () => {
    setBaseLoad(INITIAL_LOAD);
    setLoadData(generateInitialData(INITIAL_LOAD));
    setBatterySOC(94);
    setBatteryStatus("Ready to Discharge");
    setBatteryMode("AUTO");
    setSwarmStrategy("PEAK_SHAVING");
    setMachines(INITIAL_MACHINES);
    setSafetyDecisions({});
    setHitlRequests([]);
  };

  // Agent toggle
  const toggleAgentStatus = (agentId) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, active: !a.active } : a))
    );
  };

  // Add Log Entry
  const addLogEntry = (text, type = "custom") => {
    const timeStr = new Date().toLocaleTimeString("en-US", { hour12: false });
    setLogs((prev) => [{ id: Date.now(), time: timeStr, type, text }, ...prev.slice(0, 19)]);
  };

  // Create Work Order
  const addWorkOrder = (order) => {
    const newId = `WO-${Math.floor(100 + Math.random() * 900)}`;
    const newOrder = {
      id: newId,
      date: new Date().toISOString().split("T")[0],
      status: "Pending",
      ...order,
    };
    setWorkOrders((prev) => [newOrder, ...prev]);
    addLogEntry(`[WORK ORDER ${newId}] Created for ${order.machineName} (${order.priority} Priority). Assigned to ${order.assignedTo}.`, "workorder");
  };

  // Resolve Work Order
  const resolveWorkOrder = (id) => {
    setWorkOrders((prev) =>
      prev.map((wo) => {
        if (wo.id === id) {
          setMachines((mMachines) =>
            mMachines.map((m) =>
              m.id === wo.machineId
                ? {
                    ...m,
                    status: "Healthy",
                    statusVariant: "success",
                    vibration: 1.4,
                    temperature: 60,
                    healthScore: 97,
                    details: "Maintenance work order completed. Health restored.",
                  }
                : m
            )
          );
          return { ...wo, status: "Resolved" };
        }
        return wo;
      })
    );
    addLogEntry(`[WORK ORDER ${id}] Marked as RESOLVED by operator. Machine parameters restored to nominal limits.`, "workorder");
  };

  // HITL Approval handlers calling FastAPI backend
  const handleHitlApprove = async (requestId) => {
    try {
      await approveHitl(requestId, "control_room_operator");
      setHitlRequests((prev) => prev.map((r) => (r.request_id === requestId ? { ...r, status: "APPROVED" } : r)));
      addLogEntry(`[HITL APPROVED] Operator approved high-risk maintenance action for request ${requestId.slice(0, 8)}.`, "consensus");
    } catch (e) {
      console.warn("HITL approve error:", e);
    }
  };

  const handleHitlReject = async (requestId) => {
    try {
      await rejectHitl(requestId, "control_room_operator");
      setHitlRequests((prev) => prev.map((r) => (r.request_id === requestId ? { ...r, status: "REJECTED" } : r)));
      addLogEntry(`[HITL REJECTED] Operator rejected high-risk maintenance action for request ${requestId.slice(0, 8)}.`, "veto");
    } catch (e) {
      console.warn("HITL reject error:", e);
    }
  };

  // Trigger Machine Anomaly
  const triggerMachineAnomaly = (machineId, type = "vibration") => {
    setMachines((prev) =>
      prev.map((m) => {
        if (m.id === machineId) {
          const isVib = type === "vibration";
          return {
            ...m,
            status: "Attention Needed",
            statusVariant: "warning",
            vibration: isVib ? 8.4 : m.vibration,
            temperature: !isVib ? 92 : m.temperature,
            healthScore: 55,
            details: isVib ? "Simulated vibration surge detected!" : "Simulated thermal overload!",
          };
        }
        return m;
      })
    );

    const machineName = machines.find((m) => m.id === machineId)?.name || "Machine";
    addLogEntry(`[ANOMALY ALERT] Machine Health Guard flagged ${machineName} with elevated ${type}.`, "health");

    setNotifications((prev) => [
      {
        id: "n_" + Date.now(),
        title: `${machineName} Alert`,
        desc: `${type.toUpperCase()} exceeded threshold. Action recommended.`,
        time: "Just now",
        type: "warning",
        read: false,
      },
      ...prev,
    ]);

    // Trigger backend pipeline with custom anomalous telemetry
    triggerBackendPipeline();
  };

  // Execute Operator Swarm Console Command
  const executeOperatorCommand = (commandStr) => {
    const text = commandStr.toLowerCase();

    if (text.includes("run") || text.includes("pipeline") || text.includes("analyze") || text.includes("swarm")) {
      triggerBackendPipeline();
      return "Triggered full LangGraph AI Swarm pipeline run against FastAPI backend...";
    }

    const res = (text.includes("chiller") || text.includes("vibration"))
      ? `Swarm Decision: Throttled Chiller #1 power by 15%. Discharged BESS by 45 kW to offset cooling loss. Safety Gatekeeper status: APPROVED.`
      : (text.includes("battery") || text.includes("charge") || text.includes("bess"))
      ? (() => { setBatteryMode("FORCE_DISCHARGE"); return `Swarm Decision: Set BESS mode to FORCE_DISCHARGE. Saving estimated $340 in peak demand charges over the next hour.`; })()
      : (text.includes("peak") || text.includes("shave"))
      ? (() => { setSwarmStrategy("PEAK_SHAVING"); return `Swarm Policy updated to PEAK_SHAVING. Ceiling enforced strictly at ${maxLoad} kW.`; })()
      : `Swarm Consensus: Acknowledged command "${commandStr}". All 4 agents adjusted parameter bounds according to current strategy [${swarmStrategy}].`;

    addLogEntry(`[OPERATOR COMMAND] "${commandStr}" → ${res}`, "console");
    return res;
  };

  // Notification helpers
  const dismissNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };
  const clearAllNotifications = () => {
    setNotifications([]);
  };
  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const currentLoad = loadData[loadData.length - 1]?.load || baseLoad;

  return (
    <AppContext.Provider
      value={{
        loadData,
        baseLoad,
        currentLoad,
        maxLoad,
        setMaxLoad,
        batterySOC,
        batteryStatus,
        batteryMode,
        setBatteryMode,
        swarmStrategy,
        setSwarmStrategy,
        monthlySavings,
        co2Avoided,
        gridRate,
        peakTier,
        machines,
        agents,
        logs,
        notifications,
        workOrders,
        backendHealth,
        isPipelineRunning,
        safetyDecisions,
        hitlRequests,
        safetyStats,
        cfoResult,
        bessSchedule,
        facilityLoadPlan,
        triggerBackendPipeline,

        injectPowerSpike,
        resetSimulation,
        toggleAgentStatus,
        addLogEntry,
        addWorkOrder,
        resolveWorkOrder,
        triggerMachineAnomaly,
        executeOperatorCommand,
        dismissNotification,
        clearAllNotifications,
        markAllNotificationsRead,
        handleHitlApprove,
        handleHitlReject,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
