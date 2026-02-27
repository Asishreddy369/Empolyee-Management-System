import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { exportCsv } from "../utils/csv.js";
import { apiUrl } from "../api/base.js";

function CtcLevelAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get(apiUrl("/api/ctc-level-distribution"));
      setData(res.data);
      setError("");
    } catch {
      setError("Failed to load CTC analytics");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAnalytics();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (error) return <h2 style={{ padding: "30px" }}>{error}</h2>;
  if (!data) return <h2 style={{ padding: "30px" }}>Loading...</h2>;

  const metrics = data.metrics || {};
  const salaryBands = data.salary_band_distribution || [];
  const levels = data.level_distribution || [];
  const maxBand = Math.max(1, ...salaryBands.map((b) => b.count));
  const exportBandsCsv = () => {
    exportCsv(
      "ctc_salary_bands.csv",
      [
        { key: "band", label: "Salary Band" },
        { key: "count", label: "Employee Count" },
      ],
      salaryBands
    );
  };
  const exportLevelsCsv = () => {
    exportCsv(
      "ctc_levels.csv",
      [
        { key: "level", label: "Level" },
        { key: "count", label: "Employee Count" },
      ],
      levels
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <h1 style={styles.pageTitle}>CTC & Level Distribution Analytics</h1>
        <div style={styles.actionGroup}>
          <button style={styles.refreshBtn} onClick={fetchAnalytics}>
            Refresh
          </button>
          <button style={styles.refreshBtn} onClick={exportBandsCsv}>
            Export Bands
          </button>
          <button style={styles.refreshBtn} onClick={exportLevelsCsv}>
            Export Levels
          </button>
          <Link to="/home" style={styles.navLink}>Back to Home</Link>
        </div>
      </div>

      <div style={styles.cards}>
        <Card title="Employees With CTC" value={metrics.employees_with_ctc || 0} color="var(--primary)" />
        <Card title="Average CTC" value={`INR ${(metrics.avg_ctc || 0).toLocaleString()}`} color="var(--success)" />
        <Card title="Salary Bands" value={metrics.salary_bands_count || 0} color="var(--primary-dark)" />
      </div>

      <div style={styles.grid}>
        <div style={styles.panel}>
          <h3>Salary Band Distribution</h3>
          {salaryBands.map((band) => (
            <div key={band.band} style={{ marginBottom: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{band.band}</span>
                <strong>{band.count}</strong>
              </div>
              <div style={styles.track}>
                <div style={{ ...styles.fill, width: `${(band.count / maxBand) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div style={styles.panel}>
          <h3>Level-wise Employee Count</h3>
          <div className="responsive-table">
            <table width="100%">
              <thead style={styles.thead}>
                <tr>
                  <th>Level</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {levels.map((row) => (
                  <tr key={row.level}>
                    <td>{row.level}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
  actionGroup: { display: "flex", gap: "12px", flexWrap: "wrap" },
  pageTitle: { margin: 0, color: "var(--dark-1)", fontFamily: "'Inter', sans-serif" },
  refreshBtn: {
    background: "var(--dark-1)",
    color: "var(--white)",
    border: "none",
    borderRadius: "6px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  cards: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" },
  card: {
    background: "var(--white)",
    padding: "16px",
    borderRadius: "10px",
    border: "1px solid var(--light-2)",
    boxShadow: "0 8px 20px rgba(58, 58, 60, 0.08)",
  },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px", marginTop: "20px" },
  panel: { background: "var(--white)", borderRadius: "10px", padding: "20px", border: "1px solid var(--light-2)" },
  thead: { background: "var(--primary)", color: "var(--white)" },
  track: { height: "10px", background: "var(--light-2)", borderRadius: "10px", marginTop: "4px" },
  fill: { height: "10px", background: "var(--primary)", borderRadius: "10px" },
  navLink: {
    color: "var(--primary-dark)",
    fontWeight: 700,
    textDecoration: "none",
    alignSelf: "center",
  },
};

export default CtcLevelAnalytics;
