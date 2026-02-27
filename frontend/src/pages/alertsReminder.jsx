import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { exportCsv } from "../utils/csv.js";
import { apiUrl } from "../api/base.js";

function AlertsReminder() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const fetchAlerts = async () => {
    try {
      const res = await axios.get(apiUrl("/api/alerts-reminders"));
      setData(res.data);
    } catch {
      setError("Failed to load alerts");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAlerts();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (error) return <h2 style={{ padding: "30px" }}>{error}</h2>;
  if (!data) return <h2 style={{ padding: "30px" }}>Loading...</h2>;

  const metrics = data.metrics || {};
  const alerts = data.alerts || [];
  const exportAlertsCsv = () => {
    exportCsv(
      "alerts_reminders.csv",
      [
        { key: "emp_id", label: "Emp ID" },
        { key: "name", label: "Name" },
        { key: "type", label: "Type" },
        { key: "severity", label: "Severity" },
        { key: "count", label: "Count" },
        { key: "message", label: "Message" },
      ],
      alerts
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.pageTitle}>Alerts & Reminder System</h1>
        <div style={styles.actionGroup}>
          <button style={styles.refreshBtn} onClick={fetchAlerts}>
            Refresh
          </button>
          <button style={styles.refreshBtn} onClick={exportAlertsCsv}>
            Export CSV
          </button>
          <Link to="/home" style={styles.navLink}>Back to Home</Link>
        </div>
      </div>

      <div style={styles.cards}>
        <MetricCard title="Total Alerts" value={metrics.total_alerts || 0} color="var(--primary)" />
        <MetricCard title="High Alerts" value={metrics.high_alerts || 0} color="var(--error)" />
        <MetricCard title="Medium Alerts" value={metrics.medium_alerts || 0} color="var(--warning)" />
      </div>

      <div style={styles.panel}>
        <h3>Employee-wise Alerts</h3>
        {alerts.length === 0 ? (
          <p>No alerts. All clear.</p>
        ) : (
          <div className="responsive-table">
            <table width="100%">
              <thead style={styles.thead}>
                <tr>
                  <th>Emp ID</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Severity</th>
                  <th>Count</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((row, idx) => (
                  <tr key={`${row.emp_id}-${row.type}-${idx}`}>
                    <td>{row.emp_id}</td>
                    <td>{row.name || "-"}</td>
                    <td>{row.type}</td>
                    <td>
                      <span style={row.severity === "HIGH" ? styles.high : styles.medium}>
                        {row.severity}
                      </span>
                    </td>
                    <td>{row.count}</td>
                    <td>{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ title, value, color }) {
  return (
    <div style={{ ...styles.card, borderTop: `4px solid ${color}` }}>
      <h4>{title}</h4>
      <h2>{value}</h2>
    </div>
  );
}

const styles = {
  page: { padding: "30px", background: "var(--light-4)", minHeight: "100vh" },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "20px" },
  actionGroup: { display: "flex", gap: "12px", flexWrap: "wrap" },
  pageTitle: { margin: 0, color: "var(--dark-1)", fontFamily: "'Inter', sans-serif" },
  cards: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" },
  card: {
    background: "var(--white)",
    padding: "16px",
    borderRadius: "10px",
    border: "1px solid var(--light-2)",
    boxShadow: "0 8px 20px rgba(58, 58, 60, 0.08)",
  },
  panel: {
    background: "var(--white)",
    borderRadius: "10px",
    padding: "20px",
    marginTop: "20px",
    border: "1px solid var(--light-2)",
  },
  thead: { background: "var(--primary)", color: "var(--white)" },
  refreshBtn: {
    background: "var(--dark-1)",
    color: "var(--white)",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  high: { background: "var(--error)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  medium: { background: "var(--warning)", color: "var(--dark-1)", padding: "4px 8px", borderRadius: "10px" },
  navLink: {
    color: "var(--primary-dark)",
    fontWeight: 700,
    textDecoration: "none",
    alignSelf: "center",
  },
};

export default AlertsReminder;
