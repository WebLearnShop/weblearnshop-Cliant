import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { api, Application, can, Contact, emitAuthChange, Notice, Row, safeHref, Settings, toastErr, toastOk, useLoad, User } from "./api";
import { DEPARTMENTS, ROLE_LABEL, STAFF_ROLES } from "./roles";

export const fd = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
};

export const fmt = (d?: string) => {
  if (!d) return "—";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString();
};

export const err = (e: unknown) => {
  const msg = e instanceof Error ? e.message : "Something went wrong.";
  toastErr(msg);
};

export const ok = (msg: string) => {
  toastOk(msg);
};

export const money = (n: unknown) => "৳" + Number(n || 0).toLocaleString();

export function Avatar({ user, size = 38 }: { user?: { name?: string; photo?: string } | null; size?: number }) {
  const name = user?.name || "U";
  const init = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div className="av" style={{ width: size, height: size }}>
      {user?.photo ? <img src={user.photo} alt={name} /> : <span>{init || "U"}</span>}
    </div>
  );
}

export function Pill({ value }: { value?: string }) {
  const v = String(value || "unknown");
  const slug = v.toLowerCase().replace(/\s+/g, "_");
  return <span className={`pill s-${slug}`}>{v.replace(/_/g, " ")}</span>;
}

export async function resize(file: File, max = 480): Promise<string> {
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
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")?.drawImage(img, 0, 0, w, h);
    return c.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Stat({ icon, value, label }: { icon: string; value: string | number; label: string }) {
  return (
    <div className="card" style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div className="dept-ic" aria-hidden="true">
        {icon}
      </div>
      <div>
        <strong className="num" style={{ fontSize: "1.45rem", display: "block" }}>
          {value}
        </strong>
        <span className="muted small">{label}</span>
      </div>
    </div>
  );
}

export function Bars({ data }: { data: { month?: string; label?: string; ym?: string; income: number; expense: number }[] }) {
  const items = data ?? [];
  const maxVal = Math.max(1, ...items.flatMap((d) => [Number(d.income || 0), Number(d.expense || 0)]));
  return (
    <div>
      <div className="bars">
        {items.length === 0 ? (
          <div className="muted small">No monthly data yet.</div>
        ) : (
          items.map((d, idx) => {
            const monthLabel = d.month || d.label || d.ym || `M${idx + 1}`;
            return (
              <div key={d.ym || `${monthLabel}-${idx}`} className="bar-col">
                <div className="bar-pair">
                  <div
                    className="bar-in"
                    title={`Income: ${money(d.income)}`}
                    style={{ height: `${Math.max(4, (Number(d.income || 0) / maxVal) * 100)}%` }}
                  />
                  <div
                    className="bar-ex"
                    title={`Expense: ${money(d.expense)}`}
                    style={{ height: `${Math.max(4, (Number(d.expense || 0) / maxVal) * 100)}%` }}
                  />
                </div>
                <small className="muted">{monthLabel}</small>
              </div>
            );
          })
        )}
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 10 }} className="small muted">
        <span><i style={{ display: "inline-block", width: 10, height: 10, background: "#22c55e", borderRadius: 2, marginRight: 6 }} />Income</span>
        <span><i style={{ display: "inline-block", width: 10, height: 10, background: "var(--ac)", borderRadius: 2, marginRight: 6 }} />Expense</span>
      </div>
    </div>
  );
}

function MemberForm({
  me,
  editing,
  activeSuperCount,
  onCancel,
  onSaved,
}: {
  me: User;
  editing: User | null;
  activeSuperCount: number;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [photo, setPhoto] = useState(editing?.photo ?? "");
  const [dept, setDept] = useState(editing?.department || "Development Team");
  const [role, setRole] = useState(editing?.role || "member");
  const [showPass, setShowPass] = useState(false);
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);

  const isAdmin = can(me, "members", "u");
  const isSuperAdmin = me.role === "super_admin";
  const isLastActiveSuper = Boolean(
    editing && editing.role === "super_admin" && editing.status === "active" && activeSuperCount <= 1
  );

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setPhoto(await resize(f, 480));
    } catch {
      // ignore
    }
  };

  const genPass = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    let out = "";
    for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setPass(out);
    setShowPass(true);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    const raw = fd(e);
    const body: Row = {
      name: raw.name,
      email: raw.email,
      phone: raw.phone,
      photo,
      department: dept,
      position: raw.position,
      skills: String(raw.skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      experience: raw.experience,
      bio: raw.bio,
      portfolio: raw.portfolio,
      social: {
        facebook: raw.facebook || "",
        linkedin: raw.linkedin || "",
        github: raw.github || "",
        twitter: raw.twitter || "",
      },
    };
    if (isAdmin) {
      body.joined = raw.joined;
      body.status = raw.status;
      body.showOnSite = raw.showOnSite === "on";
      if (isSuperAdmin && !isLastActiveSuper && role) {
        body.role = role;
      }
      if (pass) body.password = pass;
    }

    setBusy(true);
    try {
      if (editing) {
        await api(`/members/${editing.id}`, "PUT", body);
        ok("Team member updated ✔");
        if (editing.id === me.id) emitAuthChange();
      } else {
        await api("/members", "POST", body);
        ok("Team member added ✔");
      }
      onSaved();
    } catch (e2) {
      err(e2);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card fgrid" onSubmit={submit}>
      <div className="full" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3>{editing ? `Edit member: ${editing.name}` : "Add New Member"}</h3>
        <button type="button" className="btn ghost sm" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <div className="field full">
        <label>Photo</label>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar user={{ name: editing?.name || "New", photo }} size={52} />
          <input type="file" accept="image/*" onChange={onFile} />
        </div>
      </div>

      <div className="field">
        <label>Name *</label>
        <input name="name" defaultValue={editing?.name ?? ""} required />
      </div>
      <div className="field">
        <label>Email *</label>
        <input name="email" type="email" defaultValue={editing?.email ?? ""} required />
      </div>
      <div className="field">
        <label>Phone</label>
        <input name="phone" defaultValue={editing?.phone ?? ""} />
      </div>
      <div className="field">
        <label>Department</label>
        <select value={dept} onChange={(e) => setDept(e.target.value)}>
          {Object.keys(DEPARTMENTS).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Role</label>
        <select name="position" key={dept} defaultValue={editing?.position ?? (DEPARTMENTS[dept]?.[0] || "")}>
          {(DEPARTMENTS[dept] ?? []).map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Skills (comma separated)</label>
        <input name="skills" defaultValue={(editing?.skills ?? []).join(", ")} placeholder="React, TypeScript, Figma" />
      </div>
      <div className="field">
        <label>Experience</label>
        <input name="experience" defaultValue={editing?.experience ?? ""} placeholder="e.g. 2 years" />
      </div>
      <div className="field">
        <label>Portfolio URL</label>
        <input name="portfolio" defaultValue={editing?.portfolio ?? ""} />
      </div>
      <div className="field full">
        <label>Bio (max 1500 chars)</label>
        <textarea name="bio" rows={3} maxLength={1500} defaultValue={editing?.bio ?? ""} />
      </div>
      <div className="field">
        <label>Facebook</label>
        <input name="facebook" defaultValue={editing?.social?.facebook ?? ""} />
      </div>
      <div className="field">
        <label>LinkedIn</label>
        <input name="linkedin" defaultValue={editing?.social?.linkedin ?? ""} />
      </div>
      <div className="field">
        <label>GitHub</label>
        <input name="github" defaultValue={editing?.social?.github ?? ""} />
      </div>
      <div className="field">
        <label>Twitter / X</label>
        <input name="twitter" defaultValue={editing?.social?.twitter ?? ""} />
      </div>

      {isAdmin && (
        <>
          <div className="field">
            <label>Joining date</label>
            <input name="joined" type="date" defaultValue={editing?.joined ? editing.joined.slice(0, 10) : ""} />
          </div>
          <div className="field">
            <label>Status</label>
            <select name="status" defaultValue={editing?.status ?? "active"}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="field">
            <label>Access level</label>
            <select
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={!isSuperAdmin || isLastActiveSuper}
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r] ?? r}
                </option>
              ))}
            </select>
            {isLastActiveSuper && (
              <small className="muted">At least one active Super Admin is required.</small>
            )}
          </div>
          <div className="field">
            <label>Password (empty = public profile only)</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                type={showPass ? "text" : "password"}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder={editing ? "Leave blank to keep current" : "Optional login password"}
              />
              <button type="button" className="btn ghost sm" onClick={() => setShowPass((s) => !s)}>
                {showPass ? "Hide" : "Show"}
              </button>
              <button type="button" className="btn ghost sm" onClick={genPass}>
                Generate
              </button>
            </div>
            <small className="muted">Passwords are securely hashed before storage on the server.</small>
          </div>
          <label className="full" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input type="checkbox" name="showOnSite" defaultChecked={editing ? editing.showOnSite !== false : true} />
            <span>Show this person on the public website</span>
          </label>
        </>
      )}

      <div className="full">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Saving…" : editing ? "Save member" : "Create member"}
        </button>
      </div>
    </form>
  );
}

export function Members({ me, onOpenPage }: { me: User; onOpenPage?: () => void }) {
  const [list, reload] = useLoad<User[]>("/members", []);
  const [dept, setDept] = useState("All");
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const canEdit = can(me, "members", "u");
  const canCreate = can(me, "members", "c") || canEdit;
  const canDel = can(me, "members", "d");

  const deptCounts = useMemo(() => {
    const m: Record<string, number> = { All: list.length };
    for (const d of Object.keys(DEPARTMENTS)) m[d] = 0;
    for (const u of list) m[u.department] = (m[u.department] ?? 0) + 1;
    return m;
  }, [list]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter((u) => {
      if (dept !== "All" && u.department !== dept) return false;
      if (!s) return true;
      const hay = [u.name, u.position, ...(u.skills ?? [])].join(" ").toLowerCase();
      return hay.includes(s);
    });
  }, [list, dept, q]);

  const visibilityText = (m: User) => {
    if (m.role === "super_admin") return "Not shown (Super Admin)";
    if (m.status !== "active") return "Hidden (inactive account)";
    if (m.showOnSite !== false) return "Shown in “Meet the team”";
    return "Hidden from the website";
  };

  const toggleSite = async (m: User) => {
    try {
      await api(`/members/${m.id}`, "PUT", { showOnSite: !(m.showOnSite !== false) });
      reload();
    } catch (e) {
      err(e);
    }
  };

  const toggleStatus = async (m: User) => {
    try {
      await api(`/members/${m.id}`, "PUT", { status: m.status === "active" ? "inactive" : "active" });
      reload();
    } catch (e) {
      err(e);
    }
  };

  const [confirmMemberId, setConfirmMemberId] = useState("");

  const remove = async (m: User) => {
    try {
      await api(`/members/${m.id}`, "DELETE");
      setConfirmMemberId("");
      ok(`Deleted team member "${m.name}"`);
      reload();
    } catch (e) {
      err(e);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>Team Members</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Manage staff accounts, roles, and public team visibility.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setEditing(null);
              setShowForm((s) => !s);
            }}
          >
            + Add New Member
          </button>
        )}
      </div>

      {showForm && (
        <MemberForm
          key={editing?.id ?? "new"}
          me={me}
          editing={editing}
          activeSuperCount={list.filter((u) => u.role === "super_admin" && u.status === "active").length}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditing(null);
            reload();
          }}
        />
      )}

      <div className="tabs" style={{ marginBottom: 0 }}>
        {Object.entries(deptCounts).map(([d, n]) => (
          <button key={d} type="button" className={dept === d ? "on" : ""} onClick={() => setDept(d)}>
            {d} ({n})
          </button>
        ))}
      </div>

      <div className="field" style={{ maxWidth: 340 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, role, or skills…" />
      </div>

      <div className="grid-3">
        {filtered.map((m) => (
          <article key={m.id} className="card" style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar user={m} size={48} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <h4 style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</h4>
                <div className="muted small">{m.position}</div>
                <div className="muted small">{m.department}</div>
              </div>
              <Pill value={m.status} />
            </div>

            <div className="small muted" style={{ display: "grid", gap: 4 }}>
              <div>🛡️ Access: <strong>{ROLE_LABEL[m.role] ?? m.role}</strong></div>
              <div>📧 {m.email}</div>
              {m.phone && <div>📞 {m.phone}</div>}
              <div>📅 Joined: {fmt(m.joined)}</div>
              <div>🌐 {visibilityText(m)}</div>
            </div>

            {m.skills && m.skills.length > 0 && (
              <div className="chips">
                {m.skills.map((sk) => (
                  <span key={sk} className="chip">
                    {sk}
                  </span>
                ))}
              </div>
            )}

            {m.experience && <div className="small">Experience: <strong>{m.experience}</strong></div>}

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }} className="small">
              {safeHref(m.portfolio) && (
                <a href={safeHref(m.portfolio)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>
                  Portfolio
                </a>
              )}
              {safeHref(m.social?.github) && (
                <a href={safeHref(m.social?.github)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>
                  GitHub
                </a>
              )}
              {safeHref(m.social?.linkedin) && (
                <a href={safeHref(m.social?.linkedin)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>
                  LinkedIn
                </a>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: "auto" }}>
              {canEdit && (m.role !== "super_admin" || me.role === "super_admin") && (
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => {
                    setEditing(m);
                    setShowForm(true);
                  }}
                >
                  Edit
                </button>
              )}
              {m.id === me.id && onOpenPage ? (
                <button type="button" className="btn ghost sm" onClick={onOpenPage}>
                  Public page
                </button>
              ) : (
                m.role !== "super_admin" &&
                m.status === "active" &&
                m.showOnSite !== false && (
                  <a href={`#/team/${m.id}`} target="_blank" rel="noopener noreferrer" className="btn ghost sm">
                    Public page
                  </a>
                )
              )}
              {canEdit && m.role !== "super_admin" && (
                <>
                  <button type="button" className="btn ghost sm" onClick={() => toggleSite(m)}>
                    {m.showOnSite !== false ? "Hide from site" : "Show on site"}
                  </button>
                  <button type="button" className="btn ghost sm" onClick={() => toggleStatus(m)}>
                    {m.status === "active" ? "Deactivate" : "Activate"}
                  </button>
                </>
              )}
              {canDel && m.id !== me.id && m.role !== "super_admin" && (
                confirmMemberId === m.id ? (
                  <>
                    <button type="button" className="btn danger sm" onClick={() => remove(m)}>
                      Confirm Delete
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => setConfirmMemberId("")}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn danger sm" onClick={() => setConfirmMemberId(m.id)}>
                    Delete
                  </button>
                )
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function Applications({ me }: { me: User }) {
  const [list, reload] = useLoad<Application[]>("/applications", []);
  const [tab, setTab] = useState("pending");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [credBanner, setCredBanner] = useState<{ name: string; username: string; password: string } | null>(null);

  const canApprove = can(me, "recruitment", "a") || can(me, "recruitment", "u");

  const counts = useMemo(
    () => ({
      pending: list.filter((a) => a.status === "pending").length,
      shortlisted: list.filter((a) => a.status === "shortlisted").length,
      approved: list.filter((a) => a.status === "approved").length,
      rejected: list.filter((a) => a.status === "rejected").length,
      all: list.length,
    }),
    [list]
  );

  const filtered = tab === "all" ? list : list.filter((a) => a.status === tab);

  const act = async (a: Application, kind: "shortlist" | "approve" | "reject") => {
    try {
      const res = await api<Row>(`/applications/${a.id}/${kind}`, "POST", {});
      if (kind === "approve") {
        setCredBanner({
          name: a.name,
          username: String(res.username || a.email),
          password: String(res.password || "—"),
        });
        ok(`Approved ${a.name} & created staff account ✔`);
      } else {
        ok(kind === "shortlist" ? `${a.name} shortlisted` : `${a.name} marked rejected`);
      }
      reload();
    } catch (e) {
      err(e);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Recruitment Applications</h2>

      {credBanner && (
        <div className="callout" style={{ display: "grid", gap: 8 }}>
          <strong>Staff account created for {credBanner.name} (share securely):</strong>
          <div className="small mono">
            Username / Email: <strong>{credBanner.username}</strong> · Temporary Password: <strong>{credBanner.password}</strong>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                navigator.clipboard?.writeText(`Username: ${credBanner.username}\nPassword: ${credBanner.password}`);
                ok("Credentials copied ✔");
              }}
            >
              Copy credentials
            </button>
            <button type="button" className="btn ghost sm" onClick={() => setCredBanner(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}
      <div className="tabs" style={{ marginBottom: 0 }}>
        {[
          ["pending", "New"],
          ["shortlisted", "Shortlisted"],
          ["approved", "Approved"],
          ["rejected", "Rejected"],
          ["all", "All"],
        ].map(([k, lbl]) => (
          <button key={k} type="button" className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {lbl} ({(counts as Row)[k] ?? 0})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card muted">No applications in this tab.</div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {filtered.map((a) => {
            const open = !!expanded[a.id];
            return (
              <div key={a.id} className="card" style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <Avatar user={{ name: a.name, photo: a.photo }} size={44} />
                    <div>
                      <strong>{a.name}</strong>
                      <div className="muted small">
                        {a.position} · {a.department} {a.ref ? `· ${a.ref}` : ""}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Pill value={a.status} />
                    <span className="muted small">{fmt(a.date)}</span>
                  </div>
                </div>

                <div className="small muted" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                  <span>📧 {a.email}</span>
                  <span>📞 {a.phone}</span>
                  {a.city && <span>📍 {a.city}</span>}
                  {a.jobType && <span>💼 {a.jobType}</span>}
                  {a.availability && <span>⏱ {a.availability}</span>}
                  {a.expectedSalary && <span>💰 {a.expectedSalary}</span>}
                  <span>🧪 {a.experience}</span>
                </div>

                <div className="small">
                  <strong>Skills:</strong> {a.skills}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }} className="small">
                  {safeHref(a.cv) && (
                    <a href={safeHref(a.cv)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)", fontWeight: 600 }}>
                      View CV
                    </a>
                  )}
                  {safeHref(a.portfolio) && <a href={safeHref(a.portfolio)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>Portfolio</a>}
                  {safeHref(a.github) && <a href={safeHref(a.github)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>GitHub</a>}
                  {safeHref(a.linkedin) && <a href={safeHref(a.linkedin)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>LinkedIn</a>}
                  {safeHref(a.facebook) && <a href={safeHref(a.facebook)} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>Facebook</a>}
                </div>

                {open && (
                  <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", display: "grid", gap: 6 }} className="small">
                    {a.education && <div><strong>Education:</strong> {a.education}</div>}
                    {a.lastCompany && <div><strong>Last company:</strong> {a.lastCompany}</div>}
                    {a.gender && <div><strong>Gender:</strong> {a.gender}</div>}
                    <div><strong>Why join:</strong> {a.why}</div>
                    {a.message && <div><strong>Other notes:</strong> {a.message}</div>}
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() => setExpanded((p) => ({ ...p, [a.id]: !p[a.id] }))}
                  >
                    {open ? "Hide details" : "View details"}
                  </button>
                  {canApprove && a.status === "pending" && (
                    <button type="button" className="btn ghost sm" onClick={() => act(a, "shortlist")}>
                      Shortlist
                    </button>
                  )}
                  {canApprove && (a.status === "pending" || a.status === "shortlisted") && (
                    <>
                      <button type="button" className="btn ok sm" onClick={() => act(a, "approve")}>
                        Approve &amp; create account
                      </button>
                      <button type="button" className="btn danger sm" onClick={() => act(a, "reject")}>
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Notices({ me }: { me: User }) {
  const [list, reload] = useLoad<Notice[]>("/notices", []);
  const [editing, setEditing] = useState<string | null>(null);
  const canCreate = can(me, "notices", "c");
  const canEdit = can(me, "notices", "u");
  const canDel = can(me, "notices", "d");

  const create = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/notices", "POST", { ...raw, pinned: raw.pinned === "on" });
      form.reset();
      ok("Notice posted ✔");
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const saveEdit = async (e: FormEvent<HTMLFormElement>, id: string) => {
    const raw = fd(e);
    try {
      await api(`/notices/${id}`, "PUT", { ...raw, pinned: raw.pinned === "on" });
      setEditing(null);
      ok("Notice updated ✔");
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const [confirmNoticeId, setConfirmNoticeId] = useState("");

  const remove = async (id: string) => {
    try {
      await api(`/notices/${id}`, "DELETE");
      setConfirmNoticeId("");
      ok("Notice deleted");
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Notice Board</h2>
      {canCreate && (
        <form className="card fgrid" onSubmit={create}>
          <div className="field">
            <label>Title</label>
            <input name="title" required />
          </div>
          <div className="field">
            <label>Kind</label>
            <select name="kind" defaultValue="notice">
              <option value="notice">Notice</option>
              <option value="announcement">Announcement</option>
            </select>
          </div>
          <div className="field full">
            <label>Details</label>
            <textarea name="body" rows={3} required />
          </div>
          <label className="full" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input type="checkbox" name="pinned" />
            <span>Pin this notice to the top</span>
          </label>
          <div className="full">
            <button type="submit" className="btn">
              Post notice
            </button>
          </div>
        </form>
      )}

      {list.length === 0 ? (
        <div className="card muted">No notices posted yet.</div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {list.map((n) => (
            <div key={n.id} className="card">
              {editing === n.id ? (
                <form className="fgrid" onSubmit={(e) => saveEdit(e, n.id)}>
                  <div className="field">
                    <label>Title</label>
                    <input name="title" defaultValue={n.title} required />
                  </div>
                  <div className="field">
                    <label>Kind</label>
                    <select name="kind" defaultValue={n.kind}>
                      <option value="notice">Notice</option>
                      <option value="announcement">Announcement</option>
                    </select>
                  </div>
                  <div className="field full">
                    <label>Details</label>
                    <textarea name="body" rows={3} defaultValue={n.body} required />
                  </div>
                  <label className="full" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input type="checkbox" name="pinned" defaultChecked={!!n.pinned} />
                    <span>Pin to top</span>
                  </label>
                  <div className="full" style={{ display: "flex", gap: 8 }}>
                    <button type="submit" className="btn sm">Save</button>
                    <button type="button" className="btn ghost sm" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      {n.pinned && <span className="pill s-approved">📌 Pinned</span>}
                      <h4>{n.title}</h4>
                      <Pill value={n.kind} />
                    </div>
                    <span className="muted small">{fmt(n.date)} · {n.author}</span>
                  </div>
                  <p className="muted" style={{ margin: 0 }}>{n.body}</p>
                  {(canEdit || canDel) && (
                    <div style={{ display: "flex", gap: 8 }}>
                      {canEdit && (
                        <button type="button" className="btn ghost sm" onClick={() => setEditing(n.id)}>
                          Edit
                        </button>
                      )}
                      {canDel && (
                        confirmNoticeId === n.id ? (
                          <>
                            <button type="button" className="btn danger sm" onClick={() => remove(n.id)}>
                              Confirm Delete
                            </button>
                            <button type="button" className="btn ghost sm" onClick={() => setConfirmNoticeId("")}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button type="button" className="btn danger sm" onClick={() => setConfirmNoticeId(n.id)}>
                            Delete
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Inbox({ me }: { me: User }) {
  const [list, reload] = useLoad<Contact[]>("/contacts", []);
  const [inviteBanner, setInviteBanner] = useState<{ name: string; link: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string>("");
  const [deletingId, setDeletingId] = useState<string>("");
  const canDel = can(me, "settings", "d");
  const canCreateClient = can(me, "clients", "c");

  const convertClient = async (c: Contact) => {
    try {
      const res = await api<{ ok: boolean; clientId: string; invite: string }>(`/contacts/${c.id}/convert`, "POST", {});
      if (res.invite) {
        setInviteBanner({ name: c.name, link: window.location.origin + res.invite });
        ok(`Client account & invite created for ${c.name} ✔`);
      } else {
        ok(`${c.name} already has a client account ✔`);
      }
    } catch (e) {
      err(e);
    }
  };

  const remove = async (id: string) => {
    setDeletingId(id);
    try {
      await api(`/contacts/${id}`, "DELETE");
      setConfirmDeleteId("");
      ok("Message deleted ✔");
      reload();
    } catch (e) {
      err(e);
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Contact Inbox</h2>

      {inviteBanner && (
        <div className="callout" style={{ display: "grid", gap: 8 }}>
          <strong>Client invite link generated for {inviteBanner.name}:</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              readOnly
              value={inviteBanner.link}
              onFocus={(e) => e.target.select()}
              style={{ flex: 1, minWidth: 220, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)" }}
            />
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                navigator.clipboard?.writeText(inviteBanner.link);
                ok("Invite link copied ✔");
              }}
            >
              Copy
            </button>
            <button type="button" className="btn ghost sm" onClick={() => setInviteBanner(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {list.length === 0 ? (
        <div className="card muted">No contact messages yet.</div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {list.map((c) => (
            <div key={c.id} className="card" style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <strong>{c.name}</strong>{" "}
                  <a href={`mailto:${c.email}`} className="small" style={{ color: "var(--ac)" }}>
                    {c.email}
                  </a>
                </div>
                <span className="muted small">{fmt(c.date)}</span>
              </div>
              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{c.message}</p>
              {(canCreateClient || canDel) && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {canCreateClient && (
                    <button type="button" className="btn ok sm" onClick={() => convertClient(c)}>
                      Convert to client &amp; invite
                    </button>
                  )}
                  {canDel &&
                    (confirmDeleteId === c.id ? (
                      <>
                        <button
                          type="button"
                          className="btn danger sm"
                          disabled={deletingId === c.id}
                          onClick={() => remove(c.id)}
                        >
                          {deletingId === c.id ? "Deleting…" : "Confirm Delete"}
                        </button>
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled={deletingId === c.id}
                          onClick={() => setConfirmDeleteId("")}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn danger sm"
                        onClick={() => setConfirmDeleteId(c.id)}
                      >
                        Delete
                      </button>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage({ me }: { me: User }) {
  const [cfg, reload] = useLoad<Partial<Settings>>("/settings", {});
  const [busy, setBusy] = useState(false);
  const canEdit = can(me, "settings", "u");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    const raw = fd(e);
    setBusy(true);
    try {
      await api("/settings", "PUT", raw);
      ok("Website settings saved ✔");
      reload();
    } catch (e2) {
      err(e2);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Website Settings</h2>
      <form key={JSON.stringify(cfg)} className="card fgrid" onSubmit={submit}>
        <div className="field">
          <label>Site name</label>
          <input name="siteName" defaultValue={cfg.siteName ?? "Web Learn Shop"} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>Tagline</label>
          <input name="tagline" defaultValue={cfg.tagline ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>Email</label>
          <input name="email" type="email" defaultValue={cfg.email ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>Phone</label>
          <input name="phone" defaultValue={cfg.phone ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>Address</label>
          <input name="address" defaultValue={cfg.address ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>Working hours</label>
          <input name="hours" defaultValue={cfg.hours ?? ""} placeholder="Sat – Thu · 10:00 AM – 7:00 PM" disabled={!canEdit} />
        </div>
        <div className="field">
          <label>WhatsApp</label>
          <input name="whatsapp" defaultValue={cfg.whatsapp ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>Facebook URL</label>
          <input name="facebook" defaultValue={cfg.facebook ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>LinkedIn URL</label>
          <input name="linkedin" defaultValue={cfg.linkedin ?? ""} disabled={!canEdit} />
        </div>
        <div className="field">
          <label>GitHub URL</label>
          <input name="github" defaultValue={cfg.github ?? ""} disabled={!canEdit} />
        </div>
        {canEdit && (
          <div className="full">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Saving…" : "Save settings"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
