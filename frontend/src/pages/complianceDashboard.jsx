import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { exportCsv } from "../utils/csv.js";
import { apiUrl } from "../api/base.js";

function ComplianceDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await axios.get(apiUrl("/api/compliance-dashboard"));
        setData(res.data);
      } catch {
        setError("Failed to load compliance dashboard");
      }
    }
    fetchDashboard();
  }, []);

  if (error) return <h2 style={{ padding: "30px" }}>{error}</h2>;
  if (!data) return <h2 style={{ padding: "30px" }}>Loading...</h2>;

  const metrics = data.metrics || {};
  const list = data.employee_compliance_list || [];
  const gapList = list.filter((row) => row.missing_docs.length > 0 || row.pending_verifications > 0);
  const exportDashboardCsv = () => {
    exportCsv(
      "compliance_dashboard_gaps.csv",
      [
        { key: "emp_id", label: "Emp ID" },
        { key: "name", label: "Name" },
        { key: "is_active", label: "Status" },
        { key: "missing_docs", label: "Missing Docs" },
        { key: "pending_verifications", label: "Pending Verifications" },
        { key: "total_docs", label: "Total Docs" },
      ],
      gapList.map((row) => ({
        ...row,
        is_active: row.is_active ? "ACTIVE" : "INACTIVE",
        missing_docs: row.missing_docs.join(", "),
      }))
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.pageTitle}>Compliance Dashboard</h1>
        <div style={styles.actionGroup}>
          <button style={styles.actionBtn} onClick={exportDashboardCsv}>
            Export CSV
          </button>
          <Link to="/alerts-reminders" style={styles.navLink}>Alerts & Reminders</Link>
          <Link to="/home" style={styles.navLink}>Back to Home</Link>
        </div>
      </div>

      <div style={styles.cards}>
        <MetricCard title="Total Employees" value={metrics.total_employees || 0} color="var(--primary)" />
        <MetricCard title="Missing Documents" value={metrics.employees_with_missing_docs || 0} color="var(--warning)" />
        <MetricCard title="Pending Verifications" value={metrics.pending_verification_count || 0} color="var(--error)" />
        <MetricCard title="Fully Compliant" value={metrics.employees_fully_compliant || 0} color="var(--success)" />
      </div>

      <div style={styles.panel}>
        <h3>Employees With Compliance Gaps</h3>
        {gapList.length === 0 ? (
          <p>No compliance gaps found.</p>
        ) : (
          <div className="responsive-table">
            <table width="100%">
              <thead style={styles.thead}>
                <tr>
                  <th>Emp ID</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Missing Docs</th>
                  <th>Pending Verifications</th>
                  <th>Total Docs</th>
                </tr>
              </thead>
              <tbody>
                {gapList.map((row) => (
                  <tr key={row.emp_id}>
                    <td>{row.emp_id}</td>
                    <td>{row.name || "-"}</td>
                    <td>
                      <span style={row.is_active ? styles.active : styles.inactive}>
                        {row.is_active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>{row.missing_docs.length ? row.missing_docs.join(", ") : "-"}</td>
                    <td>{row.pending_verifications}</td>
                    <td>{row.total_docs}</td>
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
  active: { background: "var(--success)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  inactive: { background: "var(--error)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  actionBtn: {
    background: "var(--dark-1)",
    color: "var(--white)",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  navLink: {
    color: "var(--primary-dark)",
    fontWeight: 700,
    textDecoration: "none",
    alignSelf: "center",
  },
};

export default ComplianceDashboard;
