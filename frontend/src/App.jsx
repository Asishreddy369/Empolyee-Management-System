import { Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/home.jsx";
import EmployeeProfile from "./EmployeeProfile.jsx";
import ComplianceDashboard from "./pages/complianceDashboard.jsx";
import AlertsReminder from "./pages/alertsReminder.jsx";
import HeadcountReport from "./pages/headcountReport.jsx";
import JoinersLeaversReport from "./pages/joinersLeaversReport.jsx";
import CtcLevelAnalytics from "./pages/ctcLevelAnalytics.jsx";
import ComplianceStatusReport from "./pages/complianceStatusReport.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/employee/:emp_id" element={<EmployeeProfile />} />
      <Route path="/compliance-dashboard" element={<ComplianceDashboard />} />
      <Route path="/alerts-reminders" element={<AlertsReminder />} />
      <Route path="/headcount-report" element={<HeadcountReport />} />
      <Route path="/joiners-leavers-report" element={<JoinersLeaversReport />} />
      <Route path="/ctc-level-analytics" element={<CtcLevelAnalytics />} />
      <Route path="/compliance-status-report" element={<ComplianceStatusReport />} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

export default App;
