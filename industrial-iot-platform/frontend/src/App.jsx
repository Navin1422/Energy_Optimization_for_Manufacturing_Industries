import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "./components/ThemeProvider";
import { AppProvider } from "./context/AppContext";
import Layout from "./components/Layout";
import ExecutiveOverview from "./pages/ExecutiveOverview";
import EnergyUsage from "./pages/EnergyUsage";
import Machines from "./pages/Machines";
import AiSwarm from "./pages/AiSwarm";
import SafetyGuard from "./pages/SafetyGuard";
import AnalyticsSettings from "./pages/AnalyticsSettings";

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<ExecutiveOverview />} />
              <Route path="/energy" element={<EnergyUsage />} />
              <Route path="/machines" element={<Machines />} />
              <Route path="/ai-swarm" element={<AiSwarm />} />
              <Route path="/safety" element={<SafetyGuard />} />
              <Route path="/analytics" element={<AnalyticsSettings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ThemeProvider>
  );
}

