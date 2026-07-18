import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import VillagerAlert from "./pages/VillagerAlert.jsx";
import HerderConcept from "./pages/HerderConcept.jsx";
import AlertsLog from "./pages/AlertsLog.jsx";
import SplunkExplorer from "./pages/SplunkExplorer.jsx";
import CiscoStack from "./pages/CiscoStack.jsx";
import About from "./pages/About.jsx";
import DuoLogin from "./components/DuoLogin.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <DuoLogin>
              <Dashboard />
            </DuoLogin>
          }
        />
        <Route
          path="/alerts"
          element={
            <DuoLogin>
              <AlertsLog />
            </DuoLogin>
          }
        />
        <Route path="/villager" element={<VillagerAlert />} />
        <Route path="/herder" element={<HerderConcept />} />
        <Route path="/about" element={<About />} />
        <Route
          path="/splunk"
          element={
            <DuoLogin>
              <SplunkExplorer />
            </DuoLogin>
          }
        />
        <Route
          path="/cisco-stack"
          element={
            <DuoLogin>
              <CiscoStack />
            </DuoLogin>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
