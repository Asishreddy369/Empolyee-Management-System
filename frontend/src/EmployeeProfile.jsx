import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import { apiUrl } from "./api/base.js";

function EmployeeProfile() {
  const { emp_id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [docForm, setDocForm] = useState({
    comp_type: "",
    doc_url: "",
    status: "Pending",
  });
  const [isSavingDoc, setIsSavingDoc] = useState(false);
  const [docMessage, setDocMessage] = useState({ type: "", text: "" });
  const [docErrors, setDocErrors] = useState({});
  const [roleMessage, setRoleMessage] = useState({ type: "", text: "" });
  const [roleErrors, setRoleErrors] = useState({});
  const [addedChanges] = useState([]);
  const [roleForm, setRoleForm] = useState({
    int_title: "",
    ext_title: "",
    main_level: "",
    sub_level: "",
    start_of_ctc: "",
    end_of_ctc: "",
    ctc_amt: "",
  });

  const fetchProfile = useCallback(async () => {
    try {
      const res = await axios.get(apiUrl(`/api/employee-profile/${emp_id}`));
      setData(res.data);
    } catch {
      setError("Failed to load employee profile");
    }
  }, [emp_id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (emp_id) {
        void fetchProfile();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [emp_id, fetchProfile]);

  if (error) return <h2 style={{ padding: "30px" }}>{error}</h2>;
  if (!data) return <h2 style={{ padding: "30px" }}>Loading...</h2>;

  const checklistItems = (data.compliance || []).map((item) => {
    const normalized = (item.status || "").toLowerCase();
    const done = normalized.includes("complete") || normalized.includes("approved") || normalized.includes("done");
    const docMeta = getDocumentMeta(item.doc_url);

    return {
      id: item.emp_compliance_tracker_id,
      title: item.comp_type || "Checklist Item",
      status: item.status || "Pending",
      documentUrl: docMeta.url,
      docReachableInDemo: docMeta.reachableInDemo,
      done,
    };
  });

  const completedCount = checklistItems.filter((item) => item.done).length;
  const totalCount = checklistItems.length;
  const completionPercent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  const ctcTimeline = buildSortedTimeline(data.ctc || [], addedChanges);
  const hasOverlap = hasTimelineOverlap(ctcTimeline);
  const pendingSummary = data.pending_summary || {
    expected_docs: ["PAN", "AADHAAR", "BANK"],
    missing_docs: [],
    pending_verifications: 0,
    total_docs: (data.compliance || []).length,
    completed_docs: 0,
  };

  const addRoleChange = async () => {
    const nextErrors = {};
    if (!roleForm.int_title) nextErrors.int_title = "Internal Title is required.";
    if (!roleForm.main_level) nextErrors.main_level = "Main Level is required.";
    if (!roleForm.sub_level) nextErrors.sub_level = "Sub Level is required.";
    if (!roleForm.start_of_ctc) nextErrors.start_of_ctc = "Start Date is required.";
    if (!roleForm.ctc_amt) nextErrors.ctc_amt = "CTC Amount is required.";

    if (Object.keys(nextErrors).length > 0) {
      setRoleErrors(nextErrors);
      setRoleMessage({
        type: "error",
        text: "Please fill all required fields.",
      });
      return;
    }
    setRoleErrors({});

    try {
      const res = await axios.post(apiUrl(`/api/ctc-change/${emp_id}`), roleForm);
      setRoleMessage({
        type: "success",
        text: res.data?.stored_in_db
          ? `CTC/Role change saved in Team6 DB (ID: ${res.data.emp_ctc_id})`
          : "CTC/Role change added.",
      });
      setRoleForm({
        int_title: "",
        ext_title: "",
        main_level: "",
        sub_level: "",
        start_of_ctc: "",
        end_of_ctc: "",
        ctc_amt: "",
      });
      setRoleErrors({});
      await fetchProfile();
    } catch (err) {
      setRoleMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to add CTC/Role change",
      });
    }
  };

  const addDocumentEntry = async () => {
    const nextErrors = {};
    if (!docForm.comp_type) nextErrors.comp_type = "Document Type is required.";
    if (!docForm.doc_url) nextErrors.doc_url = "Document URL is required.";
    const urlValidation = validateDocumentUrl(docForm.doc_url);
    if (!nextErrors.doc_url && urlValidation.error) nextErrors.doc_url = urlValidation.error;

    if (Object.keys(nextErrors).length > 0) {
      setDocErrors(nextErrors);
      setDocMessage({ type: "error", text: "Please correct the highlighted fields." });
      return;
    }
    setDocErrors({});

    setIsSavingDoc(true);
    try {
      const payload = { ...docForm, doc_url: urlValidation.url };
      const res = await axios.post(apiUrl(`/api/compliance-document/${emp_id}`), payload);
      setDocForm({ comp_type: "", doc_url: "", status: "Pending" });
      setDocErrors({});
      setDocMessage({
        type: "success",
        text: res.data?.stored_in_db
          ? `Document record saved in Team6 DB (ID: ${res.data.emp_compliance_tracker_id})`
          : "Document record added.",
      });
      await fetchProfile();
    } catch (err) {
      setDocMessage({ type: "error", text: err.response?.data?.error || "Failed to add document record" });
    } finally {
      setIsSavingDoc(false);
    }
  };

  const updateVerificationStatus = async (trackerId, status) => {
    try {
      await axios.put(apiUrl(`/api/compliance-document-status/${trackerId}`), { status });
      setDocMessage({ type: "success", text: `Status updated for record ${trackerId}.` });
      await fetchProfile();
    } catch (err) {
      setDocMessage({ type: "error", text: err.response?.data?.error || "Failed to update verification status" });
    }
  };

  return (
    <div style={{ padding: "30px", background: "var(--light-4)", minHeight: "100vh" }}>
      <h1>Unified Employee Profile</h1>

      <Section title="Personal Info">
        <p>Name: {data.master?.first_name} {data.master?.middle_name ? data.master.middle_name : ""} {data.master?.last_name}</p>
        <p>Emp ID: {data.master?.emp_id}</p>
        <p>Start Date: {data.master?.start_date || "-"}</p>
        <p>End Date: {data.master?.end_date || "-"}</p>
      </Section>

      <Section title="Work Contact & Role">
        <p>Email: {data.extra?.email || "-"}</p>
        <p>Phone: {data.extra?.phone || "-"}</p>
        <p>Role: {data.extra?.role || "-"}</p>
      </Section>

      <Section title="Pending Process Status">
        <p style={{ marginTop: 0 }}>
          Pending Verifications: <strong>{pendingSummary.pending_verifications}</strong>
        </p>
        <p>
          Documents Completed: <strong>{pendingSummary.completed_docs}</strong> / {pendingSummary.total_docs}
        </p>
        <p>
          Missing Required Docs:{" "}
          {pendingSummary.missing_docs.length ? pendingSummary.missing_docs.join(", ") : "None"}
        </p>
      </Section>

      <Section title="Bank Details">
        <p>Bank Record ID: {data.bank?.emp_bank_id || "-"}</p>
        <p>Bank: {data.bank?.bank_name || "-"}</p>
        <p>Branch: {data.bank?.branch_name || "-"}</p>
        <p>Account: {data.bank?.bank_acct_no || "-"}</p>
        <p>IFSC: {data.bank?.ifsc_code || "-"}</p>
      </Section>

      <Section title="Compliance">
        {(data.compliance || []).length === 0 ? (
          <p>No compliance records</p>
        ) : (
          (data.compliance || []).map((c) => (
            <p key={c.emp_compliance_tracker_id}>
              {c.comp_type} - {c.status}
              {c.doc_url ? ` - ${c.doc_url}` : ""}
            </p>
          ))
        )}
      </Section>

      <Section title="Onboarding Checklist & Document Collection">
        <p style={{ marginTop: 0 }}>
          Completion Progress: <strong>{completedCount}/{totalCount}</strong> ({completionPercent}%)
        </p>
        <div style={progressTrack}>
          <div style={{ ...progressFill, width: `${completionPercent}%` }} />
        </div>

        {totalCount === 0 ? (
          <p style={{ marginTop: "12px" }}>No onboarding checklist items found.</p>
        ) : (
          <div style={{ marginTop: "12px" }}>
            {checklistItems.map((item) => (
              <div key={item.id} style={checklistRow}>
                <div>
                  <strong>{item.title}</strong>
                  <div style={{ fontSize: "13px", color: "var(--dark-2)" }}>
                    Status: {item.status}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span style={item.done ? badgeDone : badgePending}>
                    {item.done ? "Completed" : "Pending"}
                  </span>
                  {item.documentUrl && item.docReachableInDemo ? (
                    <a href={item.documentUrl} target="_blank" rel="noreferrer">
                      View Document
                    </a>
                  ) : (
                    <span style={{ color: "var(--dark-2)", fontSize: "13px" }}>No document</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Document Upload & Verification">
        <p style={{ marginTop: 0 }}>
          Add document record and update verification status for this employee. Records are stored in Team6 DB.
        </p>
        {docMessage.text ? (
          <p
            style={{
              marginTop: 0,
              color: docMessage.type === "error" ? "var(--error)" : "var(--success)",
              background: docMessage.type === "error" ? "rgba(255, 59, 59, 0.12)" : "rgba(6, 194, 112, 0.12)",
              border: `1px solid ${docMessage.type === "error" ? "rgba(255, 59, 59, 0.35)" : "rgba(6, 194, 112, 0.35)"}`,
              borderRadius: "8px",
              padding: "8px 10px",
            }}
          >
            {docMessage.text}
          </p>
        ) : null}

        <div style={formGrid}>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Document Type <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="PAN, AADHAAR, BANK"
              value={docForm.comp_type}
              onChange={(e) => {
                setDocForm({ ...docForm, comp_type: e.target.value });
                setDocErrors((prev) => ({ ...prev, comp_type: "" }));
              }}
            />
            {docErrors.comp_type ? <div style={errorText}>{docErrors.comp_type}</div> : null}
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Document URL <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="https://example.com/file.pdf"
              value={docForm.doc_url}
              onChange={(e) => {
                setDocForm({ ...docForm, doc_url: e.target.value });
                setDocErrors((prev) => ({ ...prev, doc_url: "" }));
              }}
            />
            {docErrors.doc_url ? <div style={errorText}>{docErrors.doc_url}</div> : null}
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Status</label>
            <select
              style={inputStyle}
              value={docForm.status}
              onChange={(e) => setDocForm({ ...docForm, status: e.target.value })}
            >
              <option value="Pending">Pending</option>
              <option value="Verified">Verified</option>
            </select>
          </div>
        </div>

        <button style={addBtn} onClick={addDocumentEntry} disabled={isSavingDoc}>
          {isSavingDoc ? "Saving..." : "Add Document Entry"}
        </button>

        <h4 style={{ marginTop: "16px" }}>Documents for Employee</h4>
        {(data.compliance || []).length === 0 ? (
          <p>No documents added yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {(data.compliance || []).map((doc) => (
              <div key={doc.emp_compliance_tracker_id} style={timelineItem}>
                <div>
                  <strong>{doc.comp_type || "-"}</strong>
                  <div style={{ fontSize: "13px", color: "var(--dark-2)" }}>
                    ID: {doc.emp_compliance_tracker_id}
                  </div>
                  <div style={{ fontSize: "13px" }}>
                    {doc.doc_url ? (
                      <a href={doc.doc_url} target="_blank" rel="noreferrer">
                        {doc.doc_url}
                      </a>
                    ) : (
                      "No file link (record stored in Team6 DB)"
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <span style={doc.status === "Verified" ? badgeDone : badgePending}>
                    {doc.status || "Pending"}
                  </span>
                  <select
                    style={inputStyle}
                    value={doc.status || "Pending"}
                    onChange={(e) => updateVerificationStatus(doc.emp_compliance_tracker_id, e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Verified">Verified</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Job/Role Change Tracking">
        <p style={{ marginTop: 0 }}>
          Add role and CTC changes, then track complete history in timeline view. Records are stored in Team6 DB.
        </p>
        {roleMessage.text ? (
          <p
            style={{
              marginTop: 0,
              color: roleMessage.type === "error" ? "var(--error)" : "var(--success)",
              background: roleMessage.type === "error" ? "rgba(255, 59, 59, 0.12)" : "rgba(6, 194, 112, 0.12)",
              border: `1px solid ${roleMessage.type === "error" ? "rgba(255, 59, 59, 0.35)" : "rgba(6, 194, 112, 0.35)"}`,
              borderRadius: "8px",
              padding: "8px 10px",
            }}
          >
            {roleMessage.text}
          </p>
        ) : null}

        <div style={formGrid}>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Internal Title <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="Internal Title"
              value={roleForm.int_title}
              onChange={(e) => {
                setRoleForm({ ...roleForm, int_title: e.target.value });
                setRoleErrors((prev) => ({ ...prev, int_title: "" }));
              }}
            />
            {roleErrors.int_title ? <div style={errorText}>{roleErrors.int_title}</div> : null}
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>External Title</label>
            <input
              style={inputStyle}
              placeholder="External Title"
              value={roleForm.ext_title}
              onChange={(e) => setRoleForm({ ...roleForm, ext_title: e.target.value })}
            />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Main Level <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="Main Level"
              type="number"
              value={roleForm.main_level}
              onChange={(e) => {
                setRoleForm({ ...roleForm, main_level: e.target.value });
                setRoleErrors((prev) => ({ ...prev, main_level: "" }));
              }}
            />
            {roleErrors.main_level ? <div style={errorText}>{roleErrors.main_level}</div> : null}
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Sub Level <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="Sub Level"
              value={roleForm.sub_level}
              onChange={(e) => {
                setRoleForm({ ...roleForm, sub_level: e.target.value });
                setRoleErrors((prev) => ({ ...prev, sub_level: "" }));
              }}
            />
            {roleErrors.sub_level ? <div style={errorText}>{roleErrors.sub_level}</div> : null}
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>Start Date <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="Start Date"
              type="date"
              value={roleForm.start_of_ctc}
              onChange={(e) => {
                setRoleForm({ ...roleForm, start_of_ctc: e.target.value });
                setRoleErrors((prev) => ({ ...prev, start_of_ctc: "" }));
              }}
            />
            {roleErrors.start_of_ctc ? <div style={errorText}>{roleErrors.start_of_ctc}</div> : null}
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>End Date</label>
            <input
              style={inputStyle}
              placeholder="End Date"
              type="date"
              value={roleForm.end_of_ctc}
              onChange={(e) => setRoleForm({ ...roleForm, end_of_ctc: e.target.value })}
            />
          </div>
          <div style={fieldWrap}>
            <label style={fieldLabel}>CTC Amount <span style={requiredMark}>*</span></label>
            <input
              style={inputStyle}
              placeholder="CTC Amount"
              type="number"
              value={roleForm.ctc_amt}
              onChange={(e) => {
                setRoleForm({ ...roleForm, ctc_amt: e.target.value });
                setRoleErrors((prev) => ({ ...prev, ctc_amt: "" }));
              }}
            />
            {roleErrors.ctc_amt ? <div style={errorText}>{roleErrors.ctc_amt}</div> : null}
          </div>
        </div>

        <button style={addBtn} onClick={addRoleChange}>
          Add CTC/Role Change
        </button>

        {hasOverlap ? (
          <p style={{ color: "var(--error)", marginTop: "12px" }}>
            Warning: Timeline has overlapping date ranges.
          </p>
        ) : (
          <p style={{ color: "var(--success)", marginTop: "12px" }}>
            Timeline date ranges are valid.
          </p>
        )}

        <h4 style={{ marginTop: "18px" }}>Timeline View</h4>
        {ctcTimeline.length === 0 ? (
          <p>No CTC records</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {ctcTimeline.map((c) => (
              <div key={c.emp_ctc_id} style={timelineItem}>
                <div>
                  <strong>{c.int_title || "-"}</strong>
                  {c.ext_title ? <span> ({c.ext_title})</span> : null}
                  <div style={{ fontSize: "13px", color: "var(--dark-2)" }}>
                    Level: {c.main_level ?? "-"} / {c.sub_level || "-"}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div>{formatDate(c.start_of_ctc)} to {formatDate(c.end_of_ctc) || "Present"}</div>
                  <div style={{ fontWeight: 600 }}>INR {Number(c.ctc_amt || 0).toLocaleString()}</div>
                  {c.isLocal ? <div style={{ fontSize: "12px", color: "var(--primary)" }}>New (not saved to DB)</div> : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div
      style={{
        background: "var(--white)",
        padding: "20px",
        marginBottom: "20px",
        borderRadius: "10px",
        border: "1px solid var(--light-2)",
      }}
    >
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function getDocumentMeta(rawUrl) {
  if (!rawUrl) {
    return { url: "", reachableInDemo: false };
  }

  const trimmed = String(rawUrl).trim();
  if (!trimmed) {
    return { url: "", reachableInDemo: false };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return { url: trimmed, reachableInDemo: true };
  }

  return { url: `https://${trimmed}`, reachableInDemo: true };
}

function validateDocumentUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) {
    return { error: "Document URL is required.", url: "" };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return { error: "Enter a valid URL (e.g., https://site.com/file.pdf).", url: "" };
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return { error: "Only http/https links are allowed.", url: "" };
  }

  const blockedHosts = new Set([
    "example.com",
    "www.example.com",
    "company.in",
    "www.company.in",
    "hr.company.in",
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
  ]);
  const host = parsed.hostname.toLowerCase();
  if (blockedHosts.has(host) || host.endsWith(".local")) {
    return { error: "Use a real reachable document URL, not a placeholder domain.", url: "" };
  }

  return { error: "", url: parsed.toString() };
}

function buildSortedTimeline(serverEntries, localEntries) {
  return [...serverEntries, ...localEntries].sort((a, b) => {
    const aTime = a.start_of_ctc ? new Date(a.start_of_ctc).getTime() : 0;
    const bTime = b.start_of_ctc ? new Date(b.start_of_ctc).getTime() : 0;
    return aTime - bTime;
  });
}

function hasTimelineOverlap(entries) {
  const normalized = entries
    .filter((e) => e.start_of_ctc)
    .map((e) => ({
      start: new Date(e.start_of_ctc).getTime(),
      end: e.end_of_ctc ? new Date(e.end_of_ctc).getTime() : Number.POSITIVE_INFINITY,
    }))
    .sort((a, b) => a.start - b.start);

  for (let i = 1; i < normalized.length; i += 1) {
    if (normalized[i].start < normalized[i - 1].end) {
      return true;
    }
  }
  return false;
}

function formatDate(value) {
  if (!value) return "";
  return value;
}

const progressTrack = {
  height: "10px",
  width: "100%",
  background: "var(--light-2)",
  borderRadius: "10px",
  overflow: "hidden",
};

const progressFill = {
  height: "100%",
  background: "var(--success)",
};

const checklistRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  border: "1px solid var(--light-2)",
  borderRadius: "8px",
  padding: "10px 12px",
  marginBottom: "10px",
  background: "var(--light-4)",
};

const formGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "10px",
};

const inputStyle = {
  border: "1px solid var(--light-2)",
  borderRadius: "8px",
  padding: "8px 10px",
};

const fieldWrap = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
};

const fieldLabel = {
  fontSize: "13px",
  fontWeight: 600,
  color: "var(--dark-1)",
};

const requiredMark = {
  color: "var(--error)",
};

const errorText = {
  color: "var(--error)",
  fontSize: "12px",
  fontWeight: 600,
};

const addBtn = {
  marginTop: "12px",
  background: "var(--primary)",
  color: "var(--white)",
  border: "none",
  borderRadius: "8px",
  padding: "8px 12px",
};

const timelineItem = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  border: "1px solid var(--light-2)",
  borderRadius: "8px",
  padding: "10px 12px",
  background: "var(--light-4)",
};

const badgeDone = {
  background: "rgba(6, 194, 112, 0.12)",
  color: "var(--success)",
  borderRadius: "999px",
  fontSize: "12px",
  padding: "4px 8px",
  fontWeight: 600,
};

const badgePending = {
  background: "rgba(255, 204, 0, 0.18)",
  color: "var(--dark-1)",
  borderRadius: "999px",
  fontSize: "12px",
  padding: "4px 8px",
  fontWeight: 600,
};

export default EmployeeProfile;
