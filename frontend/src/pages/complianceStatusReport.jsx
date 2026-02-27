import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { exportCsv } from "../utils/csv.js";
import { apiUrl } from "../api/base.js";

function ComplianceStatusReport() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const fetchReport = async (statusValue, typeValue) => {
    try {
      const params = {};
      if (statusValue && statusValue !== "ALL") params.status = statusValue;
      if (typeValue && typeValue !== "ALL") params.comp_type = typeValue;
      const res = await axios.get(apiUrl("/api/compliance-status-report"), { params });
      setData(res.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load compliance status report");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReport("ALL", "ALL");
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const rows = data?.rows || [];
  const summary = data?.summary || {};
  const statuses = data?.available_statuses || [];
  const compTypes = data?.available_comp_types || [];
  const exportComplianceCsv = () => {
    exportCsv(
      "compliance_status_report.csv",
      [
        { key: "emp_id", label: "Emp ID" },
        { key: "employee_name", label: "Name" },
        { key: "comp_type", label: "Doc Type" },
        { key: "status", label: "Status" },
        { key: "is_pending_or_non_compliant", label: "Needs Attention" },
        { key: "doc_url", label: "Document URL" },
      ],
      rows.map((r) => ({
        ...r,
        is_pending_or_non_compliant: r.is_pending_or_non_compliant ? "Yes" : "No",
      }))
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.pageTitle}>Compliance Status Report</h1>
        <Link to="/home" style={styles.navLink}>Back to Home</Link>
      </div>

      <div style={styles.filters}>
        <div>
          <label>Status</label>
          <select
            style={styles.input}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">ALL</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Document Type</label>
          <select
            style={styles.input}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">ALL</option>
            {compTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button style={styles.btn} onClick={() => fetchReport(statusFilter, typeFilter)}>
          Apply Filters
        </button>
        <button style={styles.btn} onClick={exportComplianceCsv}>
          Export CSV
        </button>
      </div>

      {error ? <p style={styles.errorText}>{error}</p> : null}

      <div style={styles.cards}>
        <Card title="Records Shown" value={summary.total_records || 0} color="var(--primary)" />
        <Card title="Pending/Non-compliant" value={summary.pending_or_non_compliant_count || 0} color="var(--error)" />
      </div>

      <div style={styles.panel}>
        <h3>Employee-wise Compliance Records</h3>
        <div className="responsive-table">
          <table width="100%">
            <thead style={styles.thead}>
              <tr>
                <th>Emp ID</th>
                <th>Name</th>
                <th>Doc Type</th>
                <th>Status</th>
                <th>Indicator</th>
                <th>Document</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.tracker_id}>
                  <td>{row.emp_id}</td>
                  <td>{row.employee_name || "-"}</td>
                  <td>{row.comp_type}</td>
                  <td>{row.status}</td>
                  <td>
                    <span style={row.is_pending_or_non_compliant ? styles.bad : styles.good}>
                      {row.is_pending_or_non_compliant ? "Attention" : "OK"}
                    </span>
                  </td>
                  <td>
                    {row.doc_url ? (
                      <a href={row.doc_url} target="_blank" rel="noreferrer">
                        Open
                      </a>
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Card({ title, value, color }) {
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
  pageTitle: { margin: 0, color: "var(--dark-1)", fontFamily: "'Inter', sans-serif" },
  filters: { display: "flex", gap: "12px", alignItems: "end", marginBottom: "16px", flexWrap: "wrap" },
  input: { border: "1px solid var(--light-2)", borderRadius: "8px", padding: "8px 10px", display: "block", color: "var(--dark-1)" },
  btn: { background: "var(--dark-1)", color: "var(--white)", border: "none", borderRadius: "6px", padding: "9px 12px" },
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
  good: { background: "var(--success)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  bad: { background: "var(--error)", color: "var(--white)", padding: "4px 8px", borderRadius: "10px" },
  errorText: { color: "var(--error)", fontWeight: 700 },
  navLink: {
    color: "var(--primary-dark)",
    fontWeight: 700,
    textDecoration: "none",
    alignSelf: "center",
  },
};

export default ComplianceStatusReport;
