import { FormEvent, useEffect, useState } from "react";
import { api, emitAuthChange, setToken, User } from "./api";
import { LangToggle, useLang } from "./i18n";
import ThemeToggle from "./ThemeToggle";

export default function Auth({ hash }: { hash: string }) {
  const { t } = useLang();
  const inviteMatch = hash.match(/^#\/invite\/([^/?]+)/);
  const inviteToken = inviteMatch ? decodeURIComponent(inviteMatch[1]) : "";
  const isInvite = !!inviteToken;

  const [inviteInfo, setInviteInfo] = useState<{ name: string; email: string } | null>(null);
  const [inviteErr, setInviteErr] = useState("");
  const [accountType, setAccountType] = useState<"client" | "student">("client");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const [createdRole, setCreatedRole] = useState<"client" | "student">("client");
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (!isInvite) return;
    setInviteErr("");
    api<{ name: string; email: string }>(`/invite/${encodeURIComponent(inviteToken)}`)
      .then(setInviteInfo)
      .catch((e: any) => setInviteErr(e?.message || "Invalid or expired invite link."));
  }, [isInvite, inviteToken]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const password = String(data.password ?? "");
    const confirm = String(data.confirm ?? "");
    if (password !== confirm) {
      setErr("Passwords do not match.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      if (isInvite) {
        await api(`/invite/${encodeURIComponent(inviteToken)}`, "POST", { password, confirm });
        setDoneMsg("Password set! You can now sign in.");
      } else {
        const res = await api<{ ok: boolean; token?: string; user?: User }>("/client/register", "POST", {
          accountType,
          name: String(data.name ?? ""),
          email: String(data.email ?? ""),
          phone: String(data.phone ?? ""),
          company: String(data.company ?? ""),
          password,
          confirm,
        });
        if (res.token) {
          setToken(res.token);
          emitAuthChange();
        }
        setCreatedRole(accountType);
        setDoneMsg(
          accountType === "student"
            ? "Student account created! You are signed in and ready to start learning."
            : "Client account created! You are signed in to your portal."
        );
      }
    } catch (e2: any) {
      setErr(e2?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const portalTarget = createdRole === "student" ? "#/student/dashboard" : "#/portal/dashboard";

  return (
    <div className="auth-full">
      <div className="blob blob-1" />
      <div className="blob blob-2" />

      <section className="auth-hero">
        <div className="auth-hero-top">
          <a href="#top" className="logo">
            &lt;Web<span>Learn</span>Shop/&gt;
          </a>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="auth-mobile-hide" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <LangToggle compact />
              <ThemeToggle />
            </span>
            <a href="#top" className="btn ghost sm">
              ← {t("nav.website")}
            </a>
          </div>
        </div>

        <div className="auth-hero-body">
          <div className="kicker">
            {isInvite
              ? "Team Invitation · Account Setup"
              : accountType === "student"
                ? "Student Portal · Academy Registration"
                : "Client Portal · Registration"}
          </div>
          <h1>
            {isInvite ? (
              <>
                Activate your <em>workspace</em> account.
              </>
            ) : accountType === "student" ? (
              <>
                Learn &amp; grow with <em>guided web</em> courses.
              </>
            ) : (
              <>
                Start building with <em>your dedicated</em> web team.
              </>
            )}
          </h1>
          <p className="muted" style={{ maxWidth: "52ch", fontSize: "1rem", margin: 0 }}>
            {isInvite
              ? "Set your password to join your team workspace, manage assigned tasks, and collaborate on live projects."
              : accountType === "student"
                ? "Join the Student Portal to access courses, track leaderboard XP, ask your AI mentor, and place mentorship orders."
                : "Create your Client Portal account to place orders, track milestones, chat with your AI advisor, and manage invoices."}
          </p>

          <div className="auth-feats">
            <div className="auth-feat">
              <span className="auth-feat-ic" aria-hidden="true">
                {accountType === "student" ? "📚" : "⚡"}
              </span>
              <div>
                <strong>{accountType === "student" ? "Courses & Leaderboard" : "Live Project Tracking"}</strong>
                <div className="muted small">
                  {accountType === "student"
                    ? "Step-by-step web tracks with XP progress & cohort rankings."
                    : "Milestones, deliverables, files & team tasks updated in real time."}
                </div>
              </div>
            </div>
            <div className="auth-feat">
              <span className="auth-feat-ic" aria-hidden="true">✨</span>
              <div>
                <strong>AI Assistant Built In</strong>
                <div className="muted small">
                  {accountType === "student"
                    ? "24/7 AI coding mentor inside your student workspace."
                    : "Instant AI project scoping & requirement helper anytime."}
                </div>
              </div>
            </div>
            <div className="auth-feat">
              <span className="auth-feat-ic" aria-hidden="true">🔐</span>
              <div>
                <strong>Role-Based Security</strong>
                <div className="muted small">Dedicated workspaces for clients, students, developers &amp; designers.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card-lg">
          <div className="auth-badge">
            {isInvite ? "INVITE SETUP" : accountType === "student" ? "STUDENT REGISTRATION" : "CLIENT REGISTRATION"}
          </div>

          {doneMsg ? (
            <div className="auth-form-grid">
              <h2 className="auth-card-title">Account Ready 🎉</h2>
              <p className="muted small" style={{ margin: 0 }}>
                {doneMsg}
              </p>
              <a href={isInvite ? "#/admin" : portalTarget} className="btn auth-submit">
                {isInvite ? "Go to Login →" : `Open ${createdRole === "student" ? "Student" : "Client"} Portal →`}
              </a>
              <div className="auth-card-foot">
                <a href="#top" className="btn ghost sm">← Back to website</a>
                <a href="#/admin" className="small muted">Switch account</a>
              </div>
            </div>
          ) : isInvite && inviteErr ? (
            <div className="auth-form-grid">
              <h2 className="auth-card-title">Invite error</h2>
              <p className="msg-err" style={{ margin: 0 }}>
                {inviteErr}
              </p>
              <div className="auth-card-foot">
                <a href="#/admin" className="btn ghost sm">
                  Login
                </a>
                <a href="#top" className="small muted">← Back to website</a>
              </div>
            </div>
          ) : isInvite && !inviteInfo ? (
            <p className="muted" style={{ margin: "12px 0" }}>Loading invitation…</p>
          ) : (
            <>
              <h2 className="auth-card-title">
                {isInvite ? `Welcome, ${inviteInfo?.name}` : "Create your account"}
              </h2>
              <p className="muted small auth-card-sub">
                {isInvite
                  ? `Set a password for ${inviteInfo?.email}`
                  : "Choose your portal type and complete your details below."}
              </p>

              <form className="auth-form-grid" onSubmit={onSubmit}>
                {!isInvite && (
                  <>
                    <div className="field">
                      <label>Account Type</label>
                      <div className="acct-type-grid" role="radiogroup" aria-label="Account Type">
                        <button
                          type="button"
                          className={`acct-type-btn ${accountType === "client" ? "on" : ""}`}
                          onClick={() => setAccountType("client")}
                          aria-pressed={accountType === "client"}
                        >
                          <span>🧑‍💼 Client Portal</span>
                        </button>
                        <button
                          type="button"
                          className={`acct-type-btn ${accountType === "student" ? "on" : ""}`}
                          onClick={() => setAccountType("student")}
                          aria-pressed={accountType === "student"}
                        >
                          <span>🎓 Student Portal</span>
                        </button>
                      </div>
                    </div>

                    <div className="fgrid">
                      <div className="field">
                        <label htmlFor="au-name">Full name</label>
                        <input id="au-name" name="name" placeholder="Your full name" required />
                      </div>
                      <div className="field">
                        <label htmlFor="au-email">Email</label>
                        <input id="au-email" name="email" type="email" placeholder="you@example.com" required />
                      </div>
                    </div>

                    <div className="fgrid">
                      <div className="field">
                        <label htmlFor="au-phone">Phone</label>
                        <input id="au-phone" name="phone" placeholder="+880 1XXX-XXXXXX" required />
                      </div>
                      {accountType === "client" && (
                        <div className="field">
                          <label htmlFor="au-company">Company (optional)</label>
                          <input id="au-company" name="company" placeholder="Company name (optional)" />
                        </div>
                      )}
                    </div>
                  </>
                )}

                <div className="fgrid">
                  <div className="field">
                    <label htmlFor="au-pass">Password (min 8)</label>
                    <div className="pw-wrap">
                      <input
                        id="au-pass"
                        name="password"
                        type={showPw ? "text" : "password"}
                        placeholder="Password"
                        minLength={8}
                        required
                      />
                      <button
                        type="button"
                        className="pw-toggle"
                        onClick={() => setShowPw((s) => !s)}
                        aria-label={showPw ? "Hide password" : "Show password"}
                      >
                        {showPw ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="au-conf">Confirm password</label>
                    <input
                      id="au-conf"
                      name="confirm"
                      type={showPw ? "text" : "password"}
                      placeholder="Confirm"
                      minLength={8}
                      required
                    />
                  </div>
                </div>

                {err && <div className="msg-err">{err}</div>}

                <button type="submit" className="btn auth-submit" disabled={busy}>
                  {busy
                    ? "Please wait…"
                    : isInvite
                      ? "Set password →"
                      : `Create ${accountType === "student" ? "Student" : "Client"} Account →`}
                </button>
              </form>

              <div className="auth-card-foot">
                <a href="#/admin" className="btn ghost sm">
                  Sign in
                </a>
                <a href="#top" className="small muted">← Back to website</a>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
