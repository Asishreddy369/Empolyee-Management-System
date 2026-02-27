import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import "../styles/homeAdvanced.css";
import { apiUrl } from "../api/base.js";

const BASE_EMP_ID = 210001;

function getNumericEmpId(value) {
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

function compareByEmpId(a, b) {
  const left = getNumericEmpId(a?.emp_id);
  const right = getNumericEmpId(b?.emp_id);
  if (left !== null && right !== null) return left - right;
  if (left !== null) return -1;
  if (right !== null) return 1;
  return String(a?.emp_id || "").localeCompare(String(b?.emp_id || ""));
}

function buildNextEmpId(rows) {
  const ids = rows
    .map((row) => getNumericEmpId(row?.emp_id))
    .filter((id) => id !== null && id > 0);
  const maxId = ids.length ? Math.max(...ids) : BASE_EMP_ID - 1;
  return String(maxId + 1);
}

function Home() {
  const [employees, setEmployees] = useState([]);
  const [nextEmpId, setNextEmpId] = useState(String(BASE_EMP_ID));
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [exitDate, setExitDate] = useState("");
  const [exitError, setExitError] = useState("");
  const [editError, setEditError] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });

  const [form, setForm] = useState({
    emp_id: "",
    first_name: "",
    middle_name: "",
    last_name: "",
    role: "",
    email: "",
    phone: "",
  });
  const [editForm, setEditForm] = useState({
    emp_id: "",
    first_name: "",
    middle_name: "",
    last_name: "",
    role: "",
    email: "",
    phone: "",
  });

  const MASTER_API = apiUrl("/api/emp-master");
  const ADD_API = apiUrl("/api/add-employee");
  const DEACTIVATE_API = apiUrl("/api/deactivate-employee");
  const UPDATE_API = apiUrl("/api/update-employee");

  const fetchData = async () => {
    const res = await axios.get(MASTER_API);
    const data = Array.isArray(res.data) ? [...res.data].sort(compareByEmpId) : [];
    setEmployees(data);
    setNextEmpId(buildNextEmpId(data));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchData();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const showBanner = (type, text) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner({ type: "", text: "" }), 3500);
  };

  const openAddModal = () => {
    setForm((prev) => ({
      ...prev,
      emp_id: nextEmpId,
    }));
    setShowAddModal(true);
  };

  const addEmployee = async () => {
    if (!form.emp_id || !form.first_name || !form.last_name) {
      showBanner("error", "Emp ID, First Name and Last Name are required.");
      return;
    }

    if (form.phone && form.phone.length !== 10) {
      showBanner("error", "Phone must be 10 digits.");
      return;
    }

    try {
      await axios.post(ADD_API, form);
      setShowAddModal(false);
      await fetchData();
      showBanner("success", "Employee added successfully.");
      setForm({
        emp_id: "",
        first_name: "",
        middle_name: "",
        last_name: "",
        role: "",
        email: "",
        phone: "",
      });
    } catch (err) {
      showBanner("error", err.response?.data?.error || "Failed to add employee.");
    }
  };

  const openExitModal = (empId) => {
    setSelectedEmpId(empId);
    setExitDate("");
    setExitError("");
    setShowExitModal(true);
  };

  const openEditModal = async (emp) => {
    try {
      const res = await axios.get(apiUrl(`/api/employee-profile/${emp.emp_id}`));
      const profile = res.data || {};
      setSelectedEmpId(emp.emp_id);
      setEditError("");
      setEditForm({
        emp_id: emp.emp_id || "",
        first_name: emp.first_name || "",
        middle_name: emp.middle_name || "",
        last_name: emp.last_name || "",
        role: profile?.extra?.role || "",
        email: profile?.extra?.email || "",
        phone: profile?.extra?.phone || "",
      });
      setShowEditModal(true);
    } catch {
      showBanner("error", "Failed to load employee details for edit.");
    }
  };

  const deactivateEmployee = async () => {
    if (!selectedEmpId) return;
    if (!exitDate) {
      setExitError("Please select last working day.");
      return;
    }

    try {
      await axios.delete(`${DEACTIVATE_API}/${selectedEmpId}`, {
        data: { end_date: exitDate },
      });
      setShowExitModal(false);
      setSelectedEmpId("");
      setExitDate("");
      setExitError("");
      await fetchData();
      showBanner("success", "Employee marked as inactive.");
    } catch (err) {
      setExitError(err.response?.data?.error || "Failed to deactivate employee.");
    }
  };

  const updateEmployee = async () => {
    if (!selectedEmpId) return;
    if (!editForm.first_name || !editForm.last_name) {
      setEditError("First Name and Last Name are required.");
      return;
    }
    if (editForm.phone && editForm.phone.length !== 10) {
      setEditError("Phone must be 10 digits.");
      return;
    }

    try {
      await axios.put(`${UPDATE_API}/${selectedEmpId}`, {
        first_name: editForm.first_name,
        middle_name: editForm.middle_name,
        last_name: editForm.last_name,
        role: editForm.role,
        email: editForm.email,
        phone: editForm.phone,
      });
      setShowEditModal(false);
      setSelectedEmpId("");
      setEditError("");
      await fetchData();
      showBanner("success", "Employee updated successfully.");
    } catch (err) {
      setEditError(err.response?.data?.error || "Failed to update employee.");
    }
  };

  let filtered = employees.filter((e) => {
    const searchMatch =
      e.emp_id?.toString().includes(search) ||
      e.first_name?.toLowerCase().includes(search.toLowerCase()) ||
      e.last_name?.toLowerCase().includes(search.toLowerCase());

    const active = !e.end_date;
    if (statusFilter === "ACTIVE") return searchMatch && active;
    if (statusFilter === "INACTIVE") return searchMatch && !active;
    return searchMatch;
  });

  filtered.sort(compareByEmpId);
  if (sortBy === "name") {
    filtered.sort((a, b) => a.first_name.localeCompare(b.first_name));
  }
  if (sortBy === "date") {
    filtered.sort((a, b) => new Date(a.start_date) - new Date(b.start_date));
  }

  const total = employees.length;
  const active = employees.filter((e) => !e.end_date).length;
  const inactive = total - active;

  return (
    <div style={styles.layout} className="home-advanced-shell">
      <div className="ambient-orb orb-one" />
      <div className="ambient-orb orb-two" />
      <div className="ambient-orb orb-three" />
      <div style={styles.sidebar} className="home-advanced-sidebar">
        <h2 style={{ color: "var(--white)", marginTop: 0 }}>HR PANEL</h2>
        <p style={styles.sideSub}>Smart Workforce Command Center</p>
      </div>

      <div style={styles.main} className="home-advanced-main">
        <div className="premium-strip">
          <div>
            <div className="premium-kicker">WORKFORCE INTELLIGENCE</div>
            <div className="premium-title">Operations Snapshot</div>
          </div>
          <div className="premium-metrics">
            <span><strong>{active}</strong> Active</span>
            <span><strong>{inactive}</strong> Inactive</span>
            <span><strong>{total}</strong> Total</span>
          </div>
        </div>

        <div style={styles.headingWrap}>
          <h1 style={styles.title}>Employee Directory</h1>
          <p style={styles.tagline}>One view for people, compliance, exits, analytics, and reports.</p>
          <p style={styles.tagline2}>Track workforce health in real time with clean operational visibility.</p>
        </div>

        <div style={styles.insightStrip}>
          <span style={styles.insightPill}>People Pulse: Keep active workforce visible in one glance.</span>
          <span style={styles.insightPill}>Compliance Focus: Spot pending and non-compliant records early.</span>
          <span style={styles.insightPill}>Decision Ready: Convert employee data into actionable insights.</span>
        </div>

        <div className="quick-actions-grid">
          <Link to="/compliance-dashboard" className="qa-tile">
            <i className="bi bi-shield-check" />
            <span>Compliance Pulse</span>
          </Link>
          <Link to="/alerts-reminders" className="qa-tile">
            <i className="bi bi-bell" />
            <span>Alert Center</span>
          </Link>
          <Link to="/headcount-report" className="qa-tile">
            <i className="bi bi-bar-chart" />
            <span>Headcount Trends</span>
          </Link>
        </div>

        {banner.text ? (
          <div style={banner.type === "success" ? styles.successBanner : styles.errorBanner}>{banner.text}</div>
        ) : null}

        <div style={styles.cards}>
          <Card title="Total" value={total} color="var(--primary)" />
          <Card title="Active" value={active} color="var(--success)" />
          <Card title="Inactive" value={inactive} color="var(--error)" />
        </div>

        <div style={styles.controls} className="home-controls">
          <input
            placeholder="Search employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.search}
          />

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={styles.select}>
            <option value="ALL">All</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={styles.select}>
            <option value="">Sort</option>
            <option value="name">Name</option>
            <option value="date">Start Date</option>
          </select>

          <button style={styles.addBtn} onClick={openAddModal}>
            + Add Employee
          </button>
          <Link to="/compliance-dashboard" style={styles.navLinkBtn}>Compliance Dashboard</Link>
          <Link to="/alerts-reminders" style={styles.navLinkBtn}>Alerts</Link>
          <Link to="/headcount-report" style={styles.navLinkBtn}>Headcount</Link>
          <Link to="/joiners-leavers-report" style={styles.navLinkBtn}>Joiners/Leavers</Link>
          <Link to="/ctc-level-analytics" style={styles.navLinkBtn}>CTC Analytics</Link>
          <Link to="/compliance-status-report" style={styles.navLinkBtn}>Compliance Report</Link>
        </div>

        <div style={styles.tableWrapper}>
          <div className="table-headline">
            <span>Employee List</span>
            <span>{filtered.length} records</span>
          </div>
          <div className="responsive-table">
            <table width="100%">
              <thead style={styles.thead}>
                <tr>
                  <th style={styles.thCell}>Emp ID</th>
                  <th style={styles.thCell}>First</th>
                  <th style={styles.thCell}>Middle</th>
                  <th style={styles.thCell}>Last</th>
                  <th style={styles.thCell}>Status</th>
                  <th style={styles.thCell}>Profile</th>
                  <th style={styles.thCell}>Edit</th>
                  <th style={styles.thCell} title="Exit action for active employees or last working day for inactive employees">
                    Exit
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: "26px 12px", textAlign: "center", color: "var(--dark-2)" }}>
                      No employees found for current filters.
                    </td>
                  </tr>
                ) : null}
                {filtered.map((emp) => (
                  <tr key={emp.emp_id} style={styles.tableRow} className="emp-row">
                    <td style={styles.tdCell}>{emp.emp_id}</td>
                    <td style={styles.tdCell}>{emp.first_name}</td>
                    <td style={styles.tdCell}>{emp.middle_name || "-"}</td>
                    <td style={styles.tdCell}>{emp.last_name}</td>
                    <td style={styles.tdCell}>
                      {!emp.end_date ? (
                        <span style={styles.active}>ACTIVE</span>
                      ) : (
                        <span style={styles.inactive}>INACTIVE</span>
                      )}
                    </td>
                    <td style={styles.tdCell}>
                      <Link to={`/employee/${emp.emp_id}`}>View Profile</Link>
                    </td>
                    <td style={styles.tdCell}>
                      <button
                        style={styles.editBtn}
                        onClick={() => openEditModal(emp)}
                      >
                        Edit
                      </button>
                    </td>
                    <td
                      style={styles.tdCell}
                      title={!emp.end_date ? "Click to mark exit and set last working day" : `Employee exited on ${emp.end_date}`}
                    >
                      {!emp.end_date ? (
                        <button
                          style={styles.exitBtn}
                          title="Mark employee as exited by setting last working day"
                          onClick={() => openExitModal(emp.emp_id)}
                        >
                          Exit
                        </button>
                      ) : (
                        <span
                          style={styles.exitArrow}
                          title={`Recorded last working day: ${emp.end_date}`}
                          aria-label={`Exited on ${emp.end_date}`}
                        >
                          -&gt;
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div style={modalStyle}>
          <div style={styles.addModalCard}>
            <div style={styles.modalHeader}>
              <h2 style={{ margin: 0 }}>Add Employee</h2>
              <p style={styles.modalSubText}>Create employee profile with master and contact details.</p>
            </div>

            <div style={styles.formGrid}>
              <label style={styles.fieldLabel}>
                Employee ID
                <input
                  style={styles.fieldInput}
                  placeholder="Auto-generated serial ID"
                  value={form.emp_id}
                  readOnly
                  title="Auto-suggested next serial ID"
                />
              </label>
              <label style={styles.fieldLabel}>
                First Name
                <input
                  style={styles.fieldInput}
                  placeholder="e.g. Aarav"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Middle Name
                <input
                  style={styles.fieldInput}
                  placeholder="Optional"
                  value={form.middle_name}
                  onChange={(e) => setForm({ ...form, middle_name: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Last Name
                <input
                  style={styles.fieldInput}
                  placeholder="e.g. Sharma"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Role
                <input
                  style={styles.fieldInput}
                  placeholder="e.g. Software Engineer"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Email
                <input
                  style={styles.fieldInput}
                  type="email"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Phone
                <input
                  style={styles.fieldInput}
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
            </div>

            <div style={styles.modalActions}>
              <button
                style={styles.secondaryBtn}
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
              <button style={styles.addBtn} onClick={addEmployee}>Save Employee</button>
            </div>
          </div>
        </div>
      )}

      {showExitModal && (
        <div style={modalStyle}>
          <div style={modalContent}>
            <h2>Exit Workflow</h2>
            <p style={{ margin: 0 }}>Emp ID: <strong>{selectedEmpId}</strong></p>
            <label htmlFor="exitDate">Last Working Day</label>
            <input
              id="exitDate"
              type="date"
              value={exitDate}
              onChange={(e) => {
                setExitDate(e.target.value);
                setExitError("");
              }}
            />
            {exitError ? <p style={styles.inlineError}>{exitError}</p> : null}
            <button style={styles.exitBtn} onClick={deactivateEmployee}>Confirm Exit</button>
            <button
              onClick={() => {
                setShowExitModal(false);
                setSelectedEmpId("");
                setExitDate("");
                setExitError("");
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showEditModal && (
        <div style={modalStyle}>
          <div style={styles.addModalCard}>
            <div style={styles.modalHeader}>
              <h2 style={{ margin: 0 }}>Edit Employee</h2>
              <p style={styles.modalSubText}>Update basic details for Emp ID {selectedEmpId}.</p>
            </div>

            <div style={styles.formGrid}>
              <label style={styles.fieldLabel}>
                Employee ID
                <input style={styles.fieldInput} value={editForm.emp_id} readOnly />
              </label>
              <label style={styles.fieldLabel}>
                First Name
                <input
                  style={styles.fieldInput}
                  value={editForm.first_name}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Middle Name
                <input
                  style={styles.fieldInput}
                  value={editForm.middle_name}
                  onChange={(e) => setEditForm({ ...editForm, middle_name: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Last Name
                <input
                  style={styles.fieldInput}
                  value={editForm.last_name}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Role
                <input
                  style={styles.fieldInput}
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Email
                <input
                  type="email"
                  style={styles.fieldInput}
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </label>
              <label style={styles.fieldLabel}>
                Phone
                <input
                  style={styles.fieldInput}
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </label>
            </div>

            {editError ? <p style={styles.inlineError}>{editError}</p> : null}

            <div style={styles.modalActions}>
              <button
                style={styles.secondaryBtn}
                onClick={() => {
                  setShowEditModal(false);
                  setSelectedEmpId("");
                  setEditError("");
                }}
              >
                Cancel
              </button>
              <button style={styles.addBtn} onClick={updateEmployee}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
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
  layout: { display: "flex", minHeight: "100vh", background: "linear-gradient(145deg,var(--light-3),var(--light-4))" },
  sidebar: {
    width: "230px",
    background: "linear-gradient(180deg,var(--dark-1),#2f3743)",
    padding: "22px",
    boxShadow: "6px 0 20px rgba(15,23,42,.25)",
  },
  sideSub: { color: "var(--light-1)", fontSize: "13px", marginTop: 0 },
  main: { flex: 1, padding: "28px" },
  headingWrap: { marginBottom: "16px" },
  title: { color: "var(--dark-1)", marginBottom: "8px", fontSize: "34px", fontWeight: 800 },
  tagline: { margin: "0 0 4px", color: "var(--dark-2)", fontWeight: 600 },
  tagline2: { margin: 0, color: "var(--dark-3)", fontSize: "14px" },
  insightStrip: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
    marginBottom: "14px",
  },
  insightPill: {
    background: "var(--primary-subtle)",
    color: "var(--primary-dark)",
    border: "1px solid var(--primary-light)",
    borderRadius: "999px",
    padding: "6px 10px",
    fontSize: "12px",
    fontWeight: 700,
  },
  cards: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "18px", marginBottom: "20px" },
  card: {
    background: "rgba(255,255,255,.8)",
    backdropFilter: "blur(8px)",
    padding: "20px",
    borderRadius: "14px",
    flex: 1,
    boxShadow: "0 10px 26px rgba(15,23,42,.08)",
  },
  controls: { display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" },
  search: { padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--light-2)" },
  select: { padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--light-2)" },
  addBtn: {
    background: "var(--primary)",
    color: "var(--white)",
    border: "none",
    padding: "10px 12px",
    borderRadius: "10px",
  },
  navLinkBtn: {
    background: "var(--dark-1)",
    color: "var(--white)",
    textDecoration: "none",
    padding: "10px 11px",
    borderRadius: "10px",
    display: "inline-flex",
    alignItems: "center",
  },
  exitBtn: {
    background: "var(--error)",
    color: "var(--white)",
    border: "none",
    borderRadius: "8px",
    padding: "6px 10px",
    cursor: "pointer",
  },
  editBtn: {
    background: "var(--dark-2)",
    color: "var(--white)",
    border: "none",
    borderRadius: "8px",
    padding: "6px 10px",
    cursor: "pointer",
  },
  exitArrow: {
    color: "var(--dark-2)",
    fontSize: "14px",
    fontWeight: 700,
  },
  dateText: { color: "var(--dark-2)", fontSize: "12px" },
  tableWrapper: {
    background: "rgba(255,255,255,.85)",
    backdropFilter: "blur(8px)",
    padding: "18px",
    borderRadius: "14px",
    boxShadow: "0 10px 26px rgba(15,23,42,.08)",
  },
  thCell: {
    borderRight: "1px solid rgba(255,255,255,.25)",
    padding: "8px 10px",
    textAlign: "left",
  },
  tdCell: {
    borderRight: "1px solid var(--light-2)",
    borderBottom: "1px solid var(--light-2)",
    padding: "8px 10px",
  },
  tableRow: { borderBottom: "1px solid var(--light-3)" },
  thead: { background: "var(--primary)", color: "var(--white)" },
  active: { background: "var(--success)", color: "var(--white)", padding: "4px 8px", borderRadius: "999px" },
  inactive: { background: "var(--error)", color: "var(--white)", padding: "4px 8px", borderRadius: "999px" },
  successBanner: {
    marginBottom: "14px",
    padding: "10px 12px",
    borderRadius: "10px",
    background: "rgba(6, 194, 112, 0.12)",
    color: "var(--success)",
    border: "1px solid rgba(6, 194, 112, 0.35)",
  },
  errorBanner: {
    marginBottom: "14px",
    padding: "10px 12px",
    borderRadius: "10px",
    background: "rgba(255, 59, 59, 0.12)",
    color: "var(--error)",
    border: "1px solid rgba(255, 59, 59, 0.35)",
  },
  inlineError: { margin: 0, color: "var(--error)", fontSize: "13px", fontWeight: 600 },
  addModalCard: {
    background: "linear-gradient(180deg,var(--white),var(--light-4))",
    padding: "22px",
    width: "min(760px, 92vw)",
    borderRadius: "16px",
    boxShadow: "0 24px 50px rgba(2,6,23,.25)",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  modalHeader: {
    borderBottom: "1px solid var(--light-2)",
    paddingBottom: "8px",
  },
  modalSubText: {
    margin: "4px 0 0",
    color: "var(--dark-2)",
    fontSize: "13px",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
  },
  fieldLabel: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontSize: "13px",
    fontWeight: 700,
    color: "var(--dark-1)",
  },
  fieldInput: {
    border: "1px solid var(--light-2)",
    borderRadius: "10px",
    padding: "10px 12px",
    fontSize: "14px",
    outline: "none",
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    borderTop: "1px solid var(--light-2)",
    paddingTop: "12px",
  },
  secondaryBtn: {
    background: "var(--light-2)",
    color: "var(--dark-1)",
    border: "none",
    borderRadius: "10px",
    padding: "10px 12px",
    fontWeight: 600,
  },
};

const modalStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "rgba(2,6,23,.45)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};

const modalContent = {
  background: "var(--white)",
  padding: "20px",
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  width: "340px",
  borderRadius: "12px",
};

export default Home;
