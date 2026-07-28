/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from "react";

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
  { id: "spike_mon", name: "Power Spike Monitor", role: "Watches for sudden surges in factory load and alerts the swarm.", color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-900/20", active: true },
  { id: "price_track", name: "Price Tracker", role: "Checks real-time electricity pricing to shift load to cheapest hours.", color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20", active: true },
  { id: "machine_guard", name: "Machine Health Guard", role: "Monitors vibration & temperature to prevent equipment breakdown.", color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-900/20", active: true },
  { id: "safety_gate", name: "Safety Gatekeeper", role: "Vetoes any energy-saving action that risks equipment safety.", color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20", active: true },
  { id: "load_bal", name: "Load Balancer", role: "Distributes power smoothly across feeder circuits.", color: "text-cyan-500", bg: "bg-cyan-50 dark:bg-cyan-900/20", active: true },
  { id: "alert_dispatch", name: "Alert Dispatcher", role: "Sends immediate notifications when human intervention is needed.", color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20", active: true },
  { id: "bess_opt", name: "Battery Optimizer", role: "Controls BESS storage bank charging & peak discharge cycles.", color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-900/20", active: true },
];

const INITIAL_LOGS = [
  { id: 1, time: "12:00:05", type: "veto", text: "Power spike detected → Safety Gatekeeper vetoed shedding Chiller #1 load to prevent compressor stall → Discharged BESS battery instead." },
  { id: 2, time: "12:00:10", type: "pricing", text: "Price Tracker detected Peak Tariff rate ($0.28/kWh) → Battery Optimizer initiated 150 kW peak discharge." },
  { id: 3, time: "12:00:15", type: "health", text: "Machine Health Guard flagged Chiller #1 vibration spike (7.8 mm/s) → Alert Dispatcher queued work order." },
  { id: 4, time: "12:00:20", type: "bess", text: "BESS battery storage absorbed 300 kW surge. Peak demand safely capped under 1,000 kW ceiling." },
  { id: 5, time: "12:00:25", type: "consensus", text: "Swarm Consensus: Grid load stabilized at 720 kW. All 7 agents operating in optimal state." },
];

const INITIAL_NOTIFICATIONS = [
  { id: "n1", title: "Chiller #1 High Vibration", desc: "Vibration reached 7.8 mm/s. Maintenance recommended.", time: "10 mins ago", type: "warning", read: false },
  { id: "n2", title: "Peak Shaving Triggered", desc: "BESS discharged 8% to absorb 300 kW spike.", time: "25 mins ago", type: "info", read: false },
  { id: "n3", title: "Monthly Savings Target Met", desc: "Target of $4,500 surpassed ($4,850 achieved).", time: "2 hours ago", type: "success", read: true },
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
  {
    id: "WO-102",
    machineId: 4,
    machineName: "Hydraulic Press X",
    issue: "Fluid Heat Exchanger Flush",
    priority: "Medium",
    assignedTo: "Marcus Vance",
    status: "Pending",
    date: "2026-07-29",
    notes: "Inspect hydraulic oil cooler fan relay.",
  },
];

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

  const monthlySavings = 4850;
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

  // Live simulation ticker (every 2.5 seconds)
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
    }, 2500);

    return () => clearInterval(timer);
  }, [batteryMode, maxLoad, addPoint]);

  // Inject Power Spike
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

    // Add alert notification
    const notifItem = {
      id: "n_" + Date.now(),
      title: "Power Surge Capped",
      desc: `300 kW spike detected. BESS discharged reserve to protect grid ceiling.`,
      time: "Just now",
      type: "warning",
      read: false,
    };
    setNotifications((prev) => [notifItem, ...prev]);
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
          // If machine was in warning, improve machine health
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

  // Trigger Machine Anomaly (For testing)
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
  };

  // Execute Operator Swarm Console Command
  const executeOperatorCommand = (commandStr) => {
    const text = commandStr.toLowerCase();

    const res = (text.includes("chiller") || text.includes("vibration"))
      ? `Swarm Decision: Throttled Chiller #1 power by 15%. Discharged BESS by 45 kW to offset cooling loss. Safety Gatekeeper status: APPROVED.`
      : (text.includes("battery") || text.includes("charge") || text.includes("bess"))
      ? (() => { setBatteryMode("FORCE_DISCHARGE"); return `Swarm Decision: Set BESS mode to FORCE_DISCHARGE. Saving estimated $340 in peak demand charges over the next hour.`; })()
      : (text.includes("peak") || text.includes("shave"))
      ? (() => { setSwarmStrategy("PEAK_SHAVING"); return `Swarm Policy updated to PEAK_SHAVING. Ceiling enforced strictly at ${maxLoad} kW.`; })()
      : `Swarm Consensus: Acknowledged command "${commandStr}". All 7 agents adjusted parameter bounds according to current strategy [${swarmStrategy}].`;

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
