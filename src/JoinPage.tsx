import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { api, Settings, toastOk } from "./api";
import NavAccount from "./NavAccount";
import { DEPARTMENTS } from "./roles";
import ThemeToggle from "./ThemeToggle";

async function resizePhoto(file: File, max = 320): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function JoinPage() {
  const [settings, setSettings] = useState<Partial<Settings>>({
    siteName: "Web Learn Shop",
    email: "hello@yourteam.com",
  });
  const [dept, setDept] = useState("Development Team");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [done, setDone] = useState<{ ref: string; email: string } | null>(null);

  const [trackMode, setTrackMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [trackRef, setTrackRef] = useState("");
  const [trackEmail, setTrackEmail] = useState("");
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackErr, setTrackErr] = useState("");
  const [trackRes, setTrackRes] = useState<{ ref: string; name: string; position: string; department: string; status: string; date: string } | null>(null);

  useEffect(() => {
    api<Partial<Settings>>("/settings")
      .then((res) => {
        if (res && typeof res === "object") setSettings((p) => ({ ...p, ...res }));
      })
      .catch(() => {});
  }, []);

  const siteName = settings.siteName || "Web Learn Shop";

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await resizePhoto(f, 320);
      setPhoto(dataUrl);
    } catch {
      // ignore invalid image
    }
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    setBusy(true);
    setErrMsg("");
    try {
      const res = await api<{ ok: boolean; ref: string }>("/apply", "POST", {
        ...raw,
        department: dept,
        photo,
      });
      setDone({ ref: res.ref, email: String(raw.email ?? "") });
      toastOk("Application submitted ✔");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setErrMsg(err?.message || "Something went wrong.");
      window.setTimeout(() => {
        document.getElementById("jp-err")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 40);
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTrackBusy(true);
    setTrackErr("");
    setTrackRes(null);
    try {
      const res = await api<any>(`/apply/status?ref=${encodeURIComponent(trackRef.trim())}&email=${encodeURIComponent(trackEmail.trim())}`);
      setTrackRes(res);
    } catch (e2: any) {
      setTrackErr(e2?.message || "Application not found.");
    } finally {
      setTrackBusy(false);
    }
  };

  return (
    <div>
      <header className="nav">
        <div className="wrap nav-in">
          <a href="#top" className="logo">
            &lt;Web<span>Learn</span>Shop/&gt;
          </a>

          <button
            type="button"
            className="nav-toggle"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? "✕" : "☰"}
          </button>

          <nav
            className={`nav-links ${menuOpen ? "open" : ""}`}
            style={{ gap: 10 }}
            onClick={() => setMenuOpen(false)}
          >
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                setDone(null);
                setTrackMode((m) => !m);
              }}
            >
              {trackMode ? "← Back to application form" : "🔎 Track application"}
            </button>
            <NavAccount />
            <div onClick={(e) => e.stopPropagation()} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <ThemeToggle />
            </div>
            <a href="#top" className="btn ghost sm">
              ← Website
            </a>
          </nav>
        </div>
      </header>

      {trackMode ? (
        <main className="sec">
          <div className="wrap" style={{ maxWidth: 560 }}>
            <div className="card" style={{ display: "grid", gap: 16 }}>
              <div>
                <h2>Track Application Status</h2>
                <p className="muted small" style={{ margin: "4px 0 0" }}>
                  Enter your reference number (e.g. APP-482910) and email address.
                </p>
              </div>
              <form className="fgrid" onSubmit={checkStatus}>
                <div className="field">
                  <label htmlFor="tr-ref">Reference number *</label>
                  <input
                    id="tr-ref"
                    value={trackRef}
                    onChange={(e) => setTrackRef(e.target.value)}
                    placeholder="APP-123456"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="tr-email">Email address *</label>
                  <input
                    id="tr-email"
                    type="email"
                    value={trackEmail}
                    onChange={(e) => setTrackEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                {trackErr && <div className="msg-err full">{trackErr}</div>}
                <div className="full">
                  <button type="submit" className="btn" disabled={trackBusy}>
                    {trackBusy ? "Checking…" : "Check status"}
                  </button>
                </div>
              </form>

              {trackRes && (
                <div className="callout" style={{ display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <strong>{trackRes.name}</strong>
                    <span className={`pill s-${String(trackRes.status).toLowerCase()}`}>{trackRes.status}</span>
                  </div>
                  <div className="small muted">
                    {trackRes.position} · {trackRes.department}
                  </div>
                  <div className="small muted">
                    Ref: <span className="mono">{trackRes.ref}</span> · Submitted {new Date(trackRes.date).toLocaleDateString()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      ) : done ? (
        <main className="sec">
          <div className="wrap" style={{ maxWidth: 620 }}>
            <div className="card" style={{ textAlign: "center", padding: 36, display: "grid", gap: 14 }}>
              <h1 style={{ fontSize: "2rem" }}>✅ Application received!</h1>
              <p className="muted" style={{ margin: 0 }}>
                Thank you for applying to {siteName}. Our HR team will review your application carefully.
              </p>
              <div style={{ padding: 18, borderRadius: 14, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                <div className="muted small">Your reference number</div>
                <strong className="mono" style={{ fontSize: "1.65rem", color: "var(--ac)" }}>
                  {done.ref}
                </strong>
              </div>
              <p className="muted small" style={{ margin: 0 }}>
                Save this reference number{done.email ? ` (${done.email})` : ""} — you can track your review progress anytime.
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setTrackRef(done.ref);
                    setTrackEmail(done.email);
                    setTrackMode(true);
                  }}
                >
                  Track status
                </button>
                <a href="#top" className="btn">
                  Back to website
                </a>
              </div>
            </div>
          </div>
        </main>
      ) : (
        <>
          <section className="sec sec-alt" style={{ padding: "52px 0" }}>
            <div className="wrap">
              <div className="kicker">Job Portal · We are hiring</div>
              <h1 style={{ fontSize: "clamp(2rem, 3.8vw, 3rem)", marginBottom: 12 }}>Job Portal</h1>
              <p className="muted" style={{ maxWidth: "62ch", margin: "0 0 18px" }}>
                Apply for open roles on real client projects, grow your skills, and track your application status live.
              </p>
              <div className="chips">
                <span className="chip">🌍 Remote-friendly</span>
                <span className="chip">🚀 Real client projects</span>
                <span className="chip">📚 Learning &amp; growth</span>
                <span className="chip">🤝 Friendly team</span>
              </div>
            </div>
          </section>

          <main className="sec">
            <div className="wrap jp-grid">
              <form style={{ display: "grid", gap: 20 }} onSubmit={onSubmit}>
                {/* 1. Personal */}
                <div className="card fgrid">
                  <h3 className="full">1. Personal information</h3>
                  <div className="field full">
                    <label htmlFor="jp-photo">Photo (optional)</label>
                    <input id="jp-photo" type="file" accept="image/*" onChange={onPhoto} />
                    {photo && (
                      <img
                        src={photo}
                        alt="Applicant preview"
                        style={{ width: 68, height: 68, borderRadius: "50%", objectFit: "cover", marginTop: 6 }}
                      />
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="jp-name">Full name *</label>
                    <input id="jp-name" name="name" required />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-email">Email *</label>
                    <input id="jp-email" name="email" type="email" required />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-phone">Phone / WhatsApp *</label>
                    <input id="jp-phone" name="phone" required />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-city">City / Location</label>
                    <input id="jp-city" name="city" />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-gender">Gender</label>
                    <select id="jp-gender" name="gender" defaultValue="Prefer not to say">
                      <option value="Prefer not to say">Prefer not to say</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* 2. Role */}
                <div className="card fgrid">
                  <h3 className="full">2. Role &amp; availability</h3>
                  <div className="field">
                    <label htmlFor="jp-dept">Department *</label>
                    <select id="jp-dept" value={dept} onChange={(e) => setDept(e.target.value)} required>
                      {Object.keys(DEPARTMENTS).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="jp-pos">Position *</label>
                    <select id="jp-pos" name="position" key={dept} required>
                      {(DEPARTMENTS[dept] ?? []).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="jp-job">Job type *</label>
                    <select id="jp-job" name="jobType" required>
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Freelance / Project-based">Freelance / Project-based</option>
                      <option value="Internship / Trainee">Internship / Trainee</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="jp-avail">Availability *</label>
                    <select id="jp-avail" name="availability" required>
                      <option value="Immediately">Immediately</option>
                      <option value="Within 1 week">Within 1 week</option>
                      <option value="Within 1 month">Within 1 month</option>
                      <option value="After 1 month">After 1 month</option>
                    </select>
                  </div>
                  <div className="field full">
                    <label htmlFor="jp-sal">Expected salary (BDT / month)</label>
                    <input id="jp-sal" name="expectedSalary" placeholder="e.g. 25,000 BDT" />
                  </div>
                </div>

                {/* 3. Experience */}
                <div className="card fgrid">
                  <h3 className="full">3. Experience &amp; skills</h3>
                  <div className="field">
                    <label htmlFor="jp-exp">Experience *</label>
                    <select id="jp-exp" name="experience" required>
                      <option value="Fresher (no experience)">Fresher (no experience)</option>
                      <option value="Less than 1 year">Less than 1 year</option>
                      <option value="1–2 years">1–2 years</option>
                      <option value="3–5 years">3–5 years</option>
                      <option value="5+ years">5+ years</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="jp-last">Last company / organization</label>
                    <input id="jp-last" name="lastCompany" />
                  </div>
                  <div className="field full">
                    <label htmlFor="jp-edu">Education</label>
                    <input id="jp-edu" name="education" />
                  </div>
                  <div className="field full">
                    <label htmlFor="jp-skills">Skills *</label>
                    <input id="jp-skills" name="skills" required placeholder="e.g. React, TypeScript, Figma, Node.js" />
                  </div>
                </div>

                {/* 4. CV & links */}
                <div className="card fgrid">
                  <h3 className="full">4. CV &amp; links</h3>
                  <div className="field full">
                    <label htmlFor="jp-cv">CV / Resume link *</label>
                    <input id="jp-cv" name="cv" type="url" required placeholder="https://drive.google.com/..." />
                    <small className="muted">Make sure link sharing is set to &ldquo;Anyone with the link can view&rdquo;.</small>
                  </div>
                  <div className="field">
                    <label htmlFor="jp-port">Portfolio URL</label>
                    <input id="jp-port" name="portfolio" type="url" placeholder="https://..." />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-gh">GitHub URL</label>
                    <input id="jp-gh" name="github" type="url" placeholder="https://github.com/..." />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-li">LinkedIn URL</label>
                    <input id="jp-li" name="linkedin" type="url" placeholder="https://linkedin.com/in/..." />
                  </div>
                  <div className="field">
                    <label htmlFor="jp-fb">Facebook URL</label>
                    <input id="jp-fb" name="facebook" type="url" placeholder="https://facebook.com/..." />
                  </div>
                </div>

                {/* 5. About */}
                <div className="card fgrid">
                  <h3 className="full">5. Tell us about yourself</h3>
                  <div className="field full">
                    <label htmlFor="jp-why">Why do you want to join {siteName}? *</label>
                    <textarea id="jp-why" name="why" rows={4} maxLength={1500} required />
                  </div>
                  <div className="field full">
                    <label htmlFor="jp-msg">Anything else you want to share</label>
                    <textarea id="jp-msg" name="message" rows={3} maxLength={1500} />
                  </div>

                  <input type="text" name="website" className="hp" tabIndex={-1} aria-hidden="true" autoComplete="off" />

                  <label className="full" style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "0.9rem" }}>
                    <input type="checkbox" name="agree" required style={{ marginTop: 4 }} />
                    <span>
                      I confirm the information provided is accurate and agree that {siteName} may contact me regarding my application.
                    </span>
                  </label>

                  {errMsg && (
                    <div id="jp-err" className="msg-err full">
                      {errMsg}
                    </div>
                  )}

                  <div className="full">
                    <button type="submit" className="btn" disabled={busy}>
                      {busy ? "Submitting…" : "Submit application"}
                    </button>
                  </div>
                </div>
              </form>

              <aside className="card" style={{ position: "sticky", top: 88, display: "grid", gap: 16 }}>
                <h3>What happens next</h3>
                <div style={{ display: "grid", gap: 12 }}>
                  <div>
                    <strong>📝 We review your application</strong>
                    <div className="muted small">Usually within 3–5 working days.</div>
                  </div>
                  <div>
                    <strong>📞 Shortlisting</strong>
                    <div className="muted small">We contact you by phone, WhatsApp or email.</div>
                  </div>
                  <div>
                    <strong>💻 Interview &amp; small task</strong>
                    <div className="muted small">A short talk and a practical task for your role.</div>
                  </div>
                  <div>
                    <strong>🎉 Welcome aboard</strong>
                    <div className="muted small">You get your team login and join your first project.</div>
                  </div>
                </div>
                <div className="muted small" style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}>
                  Questions? Email <a href={`mailto:${settings.email}`} style={{ color: "var(--ac)", fontWeight: 600 }}>{settings.email}</a>
                </div>
              </aside>
            </div>
          </main>
        </>
      )}
    </div>
  );
}
