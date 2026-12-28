import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api";

const styles = `
  :root {
    --bg: #050a12;
    --panel: #0d1624;
    --panel-2: #132033;
    --border: rgba(148, 163, 184, 0.16);
    --text: #f1f5f9;
    --muted: #94a3b8;
    --emerald: #14c38e;
    --emerald-dark: #0e9f72;
    --amber: #f59e0b;
    --danger: #fb7185;
  }
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: Inter, system-ui, -apple-system, sans-serif;
  }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 28px;
    background: rgba(5, 10, 18, 0.9);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    font-size: 18px;
  }
  .brand-badge {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    background: var(--emerald);
    color: #04130d;
    display: grid;
    place-items: center;
    font-weight: 800;
  }
  .nav-pills {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .pill {
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    padding: 8px 14px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .pill.active {
    background: var(--emerald);
    color: #04130d;
    border-color: transparent;
  }
  .shell {
    min-height: calc(100vh - 61px);
    padding: 28px 16px 48px;
    display: flex;
    justify-content: center;
    align-items: flex-start;
  }
  .phone-frame {
    width: 100%;
    max-width: 430px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 24px;
    overflow: hidden;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  }
  .phone-body { padding: 20px; }
  .label {
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 8px;
    font-weight: 700;
  }
  .input, .select {
    width: 100%;
    background: var(--bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 10px 12px;
    font-size: 14px;
  }
  .password-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }
  .password-wrap .input {
    padding-right: 40px;
  }
  .eye-btn {
    position: absolute;
    right: 10px;
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    padding: 4px;
    display: grid;
    place-items: center;
  }
  .eye-btn:hover {
    color: var(--text);
  }
  .row { display: flex; gap: 8px; margin-top: 10px; }
  .balance-card {
    margin-top: 16px;
    padding: 18px;
    border-radius: 16px;
    border: 1px solid rgba(20, 195, 142, 0.32);
    background: radial-gradient(circle at 85% 30%, rgba(20, 195, 142, 0.22), rgba(13, 22, 36, 0.95) 65%);
  }
  .balance-amount {
    font-size: 32px;
    font-weight: 800;
    margin: 6px 0;
  }
  .actions-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-top: 10px;
  }
  .action-btn {
    background: var(--panel-2);
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 12px;
    padding: 14px 8px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .action-btn.primary {
    background: var(--emerald);
    color: #04130d;
    border-color: transparent;
  }
  .tx-list { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .tx-item {
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 12px 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .tx-amt { color: var(--emerald); font-weight: 700; font-size: 14px; }
  .bottom-nav {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border-top: 1px solid var(--border);
    background: #09111d;
  }
  .bottom-nav button {
    background: none;
    border: none;
    color: var(--muted);
    padding: 12px 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
  }
  .bottom-nav button.active { color: var(--emerald); }
  .dash-card {
    width: 100%;
    max-width: 960px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 20px;
    padding: 24px;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
    margin: 16px 0;
  }
  .metric {
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 14px;
  }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
  th, td { text-align: left; padding: 10px; border-bottom: 1px solid var(--border); }
  .btn-emerald {
    background: var(--emerald);
    color: #04130d;
    border: none;
    border-radius: 10px;
    padding: 10px 14px;
    font-weight: 700;
    cursor: pointer;
  }
  .error { color: var(--danger); font-size: 13px; margin-top: 8px; }
  .muted { color: var(--muted); font-size: 12px; }
`;

function CardIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  );
}

function BusIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 6v6M16 6v6M2 12h20" />
      <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z" />
      <circle cx="7.5" cy="16.5" r="1" />
      <circle cx="16.5" cy="16.5" r="1" />
    </svg>
  );
}

function ReceiptIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 2V2l-1 2-3-2-3 2-3-2-3 2-3-2z" />
      <line x1="8" y1="8" x2="16" y2="8" />
      <line x1="8" y1="12" x2="16" y2="12" />
      <line x1="8" y1="16" x2="13" y2="16" />
    </svg>
  );
}

function HomeIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
    </svg>
  );
}

function HistoryIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function EyeIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

export default function App() {
  const [section, setSection] = useState("parent"); // "parent" | "school_admin" | "founder" | "login"
  const [appTab, setAppTab] = useState("home"); // "home" | "pay" | "history"

  const [token, setToken] = useState(localStorage.getItem("smartpay_token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("smartpay_user");
    return saved ? JSON.parse(saved) : null;
  });

  // Parent App state
  const [schools, setSchools] = useState([]);
  const [schoolId, setSchoolId] = useState("");
  const [admissionNo, setAdmissionNo] = useState("ADM-2026-001");
  const [lookupResult, setLookupResult] = useState(null);
  const [payAmount, setPayAmount] = useState("5000");
  const [payerPhone, setPayerPhone] = useState("254712345678");
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [parentError, setParentError] = useState("");

  // Auth & dashboards
  const [username, setUsername] = useState("mma_bursar");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [adminData, setAdminData] = useState(null);
  const [founderData, setFounderData] = useState(null);
  const [csvFile, setCsvFile] = useState(null);
  const [csvMsg, setCsvMsg] = useState("");

  const loadVerifiedSchools = async () => {
    try {
      const res = await fetch(`${API_BASE}/schools/`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSchools(data);
        if (data.length && !schoolId) setSchoolId(String(data[0].id));
      }
    } catch {
      setParentError("Backend unreachable at http://127.0.0.1:8000");
    }
  };

  useEffect(() => {
    loadVerifiedSchools();
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    if (user.role === "SCHOOL_ADMIN") fetchSchoolAdmin();
    if (user.role === "FOUNDER") fetchFounderConsole();
  }, [token, user]);

  const handleLookup = async (e) => {
    e?.preventDefault();
    setParentError("");
    setPaymentStatus(null);
    const res = await fetch(
      `${API_BASE}/students/lookup/?school_id=${schoolId}&admission_number=${encodeURIComponent(admissionNo)}`
    );
    const data = await res.json();
    if (!res.ok) return setParentError(data.error || "Student not found.");
    setLookupResult(data);
  };

  const handleInitiatePayment = async (e) => {
    e.preventDefault();
    if (!lookupResult) return;
    setParentError("");
    const res = await fetch(`${API_BASE}/payments/initiate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_id: lookupResult.student.id,
        amount: payAmount,
        payer_phone: payerPhone,
        channel: "MPESA_STK",
      }),
    });
    const data = await res.json();
    if (!res.ok) return setParentError(data.error || "Payment failed.");
    setPaymentStatus(data);
  };

  const handleSimulateWebhook = async () => {
    if (!paymentStatus?.checkout_request_id) return;
    const res = await fetch(`${API_BASE}/payments/webhook/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkout_request_id: paymentStatus.checkout_request_id,
        success: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setPaymentStatus((prev) => ({ ...prev, settled: data }));
      setLookupResult((prev) => ({
        ...prev,
        student: { ...prev.student, fee_balance: data.balance_after },
      }));
      setHistory((prev) => [
        {
          id: data.receipt_number,
          title: `Tuition Payment (${lookupResult.student.full_name})`,
          meta: `${data.receipt_number} • M-Pesa`,
          amount: `+KES ${payAmount}`,
        },
        ...prev,
      ]);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch(`${API_BASE}/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) return setAuthError(data.detail || "Invalid credentials.");
    localStorage.setItem("smartpay_token", data.access);
    localStorage.setItem("smartpay_user", JSON.stringify(data.user));
    setToken(data.access);
    setUser(data.user);
    setSection(data.user.role === "FOUNDER" ? "founder" : "school_admin");
  };

  const handleLogout = () => {
    localStorage.removeItem("smartpay_token");
    localStorage.removeItem("smartpay_user");
    setToken("");
    setUser(null);
    setAdminData(null);
    setFounderData(null);
    setSection("parent");
  };

  const fetchSchoolAdmin = async () => {
    const res = await fetch(`${API_BASE}/school-admin/dashboard/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setAdminData(await res.json());
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) return;
    const formData = new FormData();
    formData.append("file", csvFile);
    const res = await fetch(`${API_BASE}/school-admin/students/upload-csv/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await res.json();
    setCsvMsg(res.ok ? `Created: ${data.created}, Updated: ${data.updated}` : data.error || "Upload failed");
    if (res.ok) fetchSchoolAdmin();
  };

  const fetchFounderConsole = async () => {
    const res = await fetch(`${API_BASE}/founder/console/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setFounderData(await res.json());
  };

  const toggleVerifySchool = async (id, current) => {
    const res = await fetch(`${API_BASE}/founder/schools/${id}/verify/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ is_verified: !current }),
    });
    if (res.ok) {
      fetchFounderConsole();
      loadVerifiedSchools();
    }
  };

  const openStaffSection = (target) => {
    if (!token || !user) return setSection("login");
    setSection(target);
  };

  return (
    <>
      <style>{styles}</style>
      <header className="topbar">
        <div className="brand">
          <span className="brand-badge">S</span>
          <span>SmartPay</span>
        </div>
        <nav className="nav-pills">
          <button className={`pill ${section === "parent" ? "active" : ""}`} onClick={() => setSection("parent")}>
            Parent App
          </button>
          <button
            className={`pill ${section === "school_admin" ? "active" : ""}`}
            onClick={() => openStaffSection("school_admin")}
          >
            School Admin
          </button>
          <button
            className={`pill ${section === "founder" ? "active" : ""}`}
            onClick={() => openStaffSection("founder")}
          >
            Founder Console
          </button>
          {user && (
            <button className="pill" onClick={handleLogout}>
              Logout ({user.username})
            </button>
          )}
        </nav>
      </header>

      <main className="shell">
        {section === "parent" && (
          <div className="phone-frame">
            <div className="phone-body">
              <div className="label">Select Child & School</div>
              <form onSubmit={handleLookup}>
                <select className="select" value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} • Paybill {s.mpesa_paybill}
                    </option>
                  ))}
                </select>
                <div className="row">
                  <input
                    className="input"
                    value={admissionNo}
                    onChange={(e) => setAdmissionNo(e.target.value)}
                    placeholder="Admission No (e.g. ADM-2026-001)"
                  />
                  <button className="btn-emerald" type="submit">Lookup</button>
                </div>
              </form>
              {parentError && <div className="error">{parentError}</div>}

              {appTab === "home" && (
                <>
                  <div className="balance-card">
                    <div className="label" style={{ color: "#6ee7b7", marginBottom: 4 }}>Outstanding Balance</div>
                    <div className="balance-amount">
                      KES {lookupResult ? lookupResult.student.fee_balance : "0.00"}
                    </div>
                    <div className="muted">
                      {lookupResult
                        ? `${lookupResult.student.full_name} • ${lookupResult.student.grade_level} • Bank ${lookupResult.settlement.settlement_account_number}`
                        : "Lookup an admission number to view balance"}
                    </div>
                  </div>

                  <div className="label" style={{ marginTop: 18 }}>Quick Actions</div>
                  <div className="actions-grid">
                    <button className="action-btn primary" onClick={() => setAppTab("pay")}>
                      <CardIcon size={18} />
                      <span>Pay Tuition</span>
                    </button>
                    <button className="action-btn" onClick={() => setAppTab("pay")}>
                      <BusIcon size={18} />
                      <span>Transport</span>
                    </button>
                    <button className="action-btn" onClick={() => setAppTab("history")}>
                      <ReceiptIcon size={18} />
                      <span>Receipts</span>
                    </button>
                  </div>

                  <div className="label" style={{ marginTop: 18 }}>Recent Transactions</div>
                  <div className="tx-list">
                    {history.length === 0 ? (
                      <div className="tx-item">
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>No settled payments yet</div>
                          <div className="muted">Initiate an M-Pesa STK push in Pay tab</div>
                        </div>
                      </div>
                    ) : (
                      history.map((item) => (
                        <div className="tx-item" key={item.id}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{item.title}</div>
                            <div className="muted">{item.meta}</div>
                          </div>
                          <div className="tx-amt">{item.amount}</div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {appTab === "pay" && (
                <form onSubmit={handleInitiatePayment} style={{ marginTop: 16 }}>
                  <div className="label">M-Pesa STK Push</div>
                  <input className="input" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="Amount (KES)" required />
                  <div className="row">
                    <input className="input" value={payerPhone} onChange={(e) => setPayerPhone(e.target.value)} placeholder="2547..." required />
                    <button className="btn-emerald" type="submit" disabled={!lookupResult}>Pay</button>
                  </div>
                  {paymentStatus && (
                    <div className="tx-item" style={{ marginTop: 12, flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
                      <div className="muted">Checkout: {paymentStatus.checkout_request_id}</div>
                      {!paymentStatus.settled ? (
                        <button type="button" className="btn-emerald" onClick={handleSimulateWebhook}>
                          Confirm M-Pesa Callback
                        </button>
                      ) : (
                        <div className="tx-amt">Settled • Receipt {paymentStatus.settled.receipt_number}</div>
                      )}
                    </div>
                  )}
                </form>
              )}

              {appTab === "history" && (
                <div className="tx-list" style={{ marginTop: 16 }}>
                  {history.length === 0 ? (
                    <div className="muted">No receipts issued in this session.</div>
                  ) : (
                    history.map((item) => (
                      <div className="tx-item" key={item.id}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{item.id}</div>
                          <div className="muted">{item.title}</div>
                        </div>
                        <div className="tx-amt">{item.amount}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="bottom-nav">
              <button className={appTab === "home" ? "active" : ""} onClick={() => setAppTab("home")}>
                <HomeIcon size={15} />
                <span>Home</span>
              </button>
              <button className={appTab === "pay" ? "active" : ""} onClick={() => setAppTab("pay")}>
                <CardIcon size={15} />
                <span>Pay</span>
              </button>
              <button className={appTab === "history" ? "active" : ""} onClick={() => setAppTab("history")}>
                <HistoryIcon size={15} />
                <span>History</span>
              </button>
            </div>
          </div>
        )}

        {section === "login" && (
          <form className="phone-frame phone-body" onSubmit={handleLogin}>
            <h3 style={{ marginTop: 0 }}>Staff Sign In</h3>
            <div className="label">Username</div>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} required />
            <div className="label" style={{ marginTop: 12 }}>Password</div>
            <div className="password-wrap">
              <input
                className="input"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            <button className="btn-emerald" style={{ width: "100%", marginTop: 16 }} type="submit">Sign In</button>
            {authError && <div className="error">{authError}</div>}
          </form>
        )}

        {section === "school_admin" && adminData && (
          <div className="dash-card">
            <h3 style={{ marginTop: 0 }}>{adminData.school.name} — Bursar Dashboard</h3>
            <div className="metrics">
              <div className="metric"><div className="label">Students</div><strong>{adminData.metrics.student_count}</strong></div>
              <div className="metric"><div className="label">Collected</div><strong>KES {adminData.metrics.total_collected}</strong></div>
              <div className="metric"><div className="label">Outstanding</div><strong>KES {adminData.metrics.total_outstanding}</strong></div>
            </div>
            <form onSubmit={handleCsvUpload} className="row">
              <input className="input" type="file" accept=".csv" onChange={(e) => setCsvFile(e.target.files[0])} />
              <button className="btn-emerald" type="submit">Upload CSV</button>
            </form>
            {csvMsg && <div className="muted" style={{ marginTop: 8 }}>{csvMsg}</div>}
            <table>
              <thead><tr><th>Adm No</th><th>Name</th><th>Grade</th><th>Balance (KES)</th></tr></thead>
              <tbody>
                {adminData.students.map((s) => (
                  <tr key={s.id}><td>{s.admission_number}</td><td>{s.full_name}</td><td>{s.grade_level}</td><td>{s.fee_balance}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {section === "founder" && founderData && (
          <div className="dash-card">
            <h3 style={{ marginTop: 0 }}>Founder Console</h3>
            <div className="metrics">
              <div className="metric"><div className="label">Schools</div><strong>{founderData.platform_metrics.total_schools}</strong></div>
              <div className="metric"><div className="label">Verified</div><strong>{founderData.platform_metrics.verified_schools}</strong></div>
              <div className="metric"><div className="label">Pending</div><strong>{founderData.platform_metrics.pending_verification}</strong></div>
              <div className="metric"><div className="label">Volume</div><strong>KES {founderData.platform_metrics.total_settled_volume}</strong></div>
            </div>
            <table>
              <thead><tr><th>School</th><th>Code</th><th>Paybill</th><th>Students</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {founderData.schools.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td><td>{s.code}</td><td>{s.mpesa_paybill}</td><td>{s.student_count}</td>
                    <td>{s.is_verified ? "Verified" : "Pending"}</td>
                    <td><button className="pill" onClick={() => toggleVerifySchool(s.id, s.is_verified)}>{s.is_verified ? "Unverify" : "Verify"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}