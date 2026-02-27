import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { exportCsv } from "../utils/csv.js";
import { apiUrl } from "../api/base.js";

function JoinersLeaversReport() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchReport = async (start, end) => {
    try {
      const params = {};
      if (start) params.start_date = start;
      if (end) params.end_date = end;
      const res = await axios.get(apiUrl("/api/joiners-leavers-report"), { params });
      setData(res.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load joiners/leavers report");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReport("", "");
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const rows = data?.rows || [];
  const summary = data?.summary || {};
  const exportJoinersLeaversCsv = () => {
    exportCsv(
      "joiners_leavers_report.csv",
      [
        { key: "month", label: "Month" },
        { key: "joiners_count", label: "Joiners" },
        { key: "leavers_count", label: "Leavers" },
      ],
      rows
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.pageTitle}>Joiners & Leavers Report</h1>
        <Link to="/home" style={styles.navLink}>Back to Home</Link>
      </div>

      <div style={styles.filters}>
        <div>
          <label>Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={styles.input} />
        </div>
        <div>
          <label>End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={styles.input} />
        </div>
        <button style={styles.btn} onClick={() => fetchReport(startDate, endDate)}>
          Apply Range
        </button>
        <button style={styles.btn} onClick={exportJoinersLeaversCsv}>
          Export CSV
        </button>
      </div>

      {error ? <p style={styles.errorText}>{error}</p> : null}

      <div style={styles.cards}>
        <Card title="Total Joiners" value={summary.total_joiners || 0} color="var(--success)" />
        <Card title="Total Leavers" value={summary.total_leavers || 0} color="var(--error)" />
        <Card title="Months in Report" value={summary.months_count || 0} color="var(--primary)" />
      </div>

      <div style={styles.panel}>
        <h3>Month-wise Counts</h3>
        <div className="responsive-table">
          <table width="100%">
            <thead style={styles.thead}>
              <tr>
                <th>Month</th>
                <th>Joiners</th>
                <th>Leavers</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.month}>
                  <td>{r.month}</td>
                  <td>{r.joiners_count}</td>
                  <td>{r.leavers_count}</td>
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
  errorText: { color: "var(--error)", fontWeight: 700 },
  navLink: {
    color: "var(--primary-dark)",
    fontWeight: 700,
    textDecoration: "none",
    alignSelf: "center",
  },
};

export default JoinersLeaversReport;
