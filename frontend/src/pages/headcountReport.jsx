import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { exportCsv } from "../utils/csv.js";
import { apiUrl } from "../api/base.js";

function HeadcountReport() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const fetchReport = async () => {
    try {
      const res = await axios.get(apiUrl("/api/headcount-report"));
      setData(res.data);
    } catch {
      setError("Failed to load headcount report");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReport();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (error) return <h2 style={{ padding: "30px" }}>{error}</h2>;
  if (!data) return <h2 style={{ padding: "30px" }}>Loading...</h2>;

  const metrics = data.metrics || {};
  const rows = data.report_rows || [];
  const exportHeadcountCsv = () => {
    exportCsv(
      "headcount_report.csv",
      [
        { key: "emp_id", label: "Emp ID" },
        { key: "name", label: "Name" },
        { key: "status", label: "Status" },
        { key: "start_date", label: "Start Date" },
        { key: "end_date", label: "Exit Date" },
      ],
      rows
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.pageTitle}>Headcount Report</h1>
        <div style={styles.actionGroup}>
          <button style={styles.refreshBtn} onClick={fetchReport}>
            Refresh
          </button>
          <button style={styles.refreshBtn} onClick={exportHeadcountCsv}>
            Export CSV
          </button>
          <Link to="/home" style={styles.navLink}>Back to Home</Link>
        </div>
      </div>

      <div style={styles.cards}>
        <MetricCard title="Total Employees" value={metrics.total_count || 0} color="var(--primary)" />
        <MetricCard title="Active Employees" value={metrics.active_count || 0} color="var(--success)" />
        <MetricCard title="Exited Employees" value={metrics.exited_count || 0} color="var(--error)" />
      </div>

      <div style={styles.panel}>
        <h3>Headcount Details</h3>
        <div className="responsive-table">
          <table width="100%">
            <thead style={styles.thead}>
              <tr>
                <th>Emp ID</th>
                <th>Name</th>
                <th>Status</th>
                <th>Start Date</th>
                <th>Exit Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.emp_id}>
                  <td>{row.emp_id}</td>
                  <td>{row.name || "-"}</td>
                  <td>
                    <span style={row.status === "ACTIVE" ? styles.active : styles.exited}>
                      {row.status}
                    </span>
                  </td>
                  <td>{row.start_date || "-"}</td>
                  <td>{row.end_date || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
  active: { background: "var(--success)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  exited: { background: "var(--error)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  navLink: {
    color: "var(--primary-dark)",
    fontWeight: 700,
    textDecoration: "none",
    alignSelf: "center",
  },
};

export default HeadcountReport;
