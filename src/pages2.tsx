import { ChangeEvent, FormEvent, Fragment, useEffect, useMemo, useState } from "react";
import { api, can, emitAuthChange, Row, safeHref, useLoad, User } from "./api";
import { Avatar, Bars, err, fd, fmt, money, ok, Pill, resize, Stat } from "./pages";
import { OrderDetailsModal } from "./OrderDetailsModal";
import { CATEGORIES, MODULE_LABEL, MODULES, ROLE_LABEL, STAFF_ROLES } from "./roles";

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

type PrintDoc = {
  kind: "invoice" | "receipt";
  title: string;
  number: string;
  client: string;
  project?: string;
  issued?: string;
  dueDate?: string;
  status?: string;
  description?: string;
  amount: number;
  paid?: number;
  due?: number;
  method?: string;
  txn?: string;
  date?: string;
};

function PrintDocModal({ doc, onClose }: { doc: PrintDoc | null; onClose: () => void }) {
  if (!doc) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="card modal-card print-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <strong>{doc.kind === "invoice" ? "Invoice Preview" : "Payment Receipt"}</strong>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn sm" onClick={() => window.print()}>
              🖨 Print / Save PDF
            </button>
            <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close">
              ✕
            </button>
          </div>
        </div>

        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 16, display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div className="logo">&lt;Web<span>Learn</span>Shop/&gt;</div>
              <div className="muted small">Dhaka, Bangladesh</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <h2 className="mono">{doc.title}</h2>
              {doc.status && <Pill value={doc.status} />}
            </div>
          </div>

          <div className="fgrid small" style={{ padding: 14, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--line)" }}>
            <div><strong>Client:</strong> {doc.client}</div>
            <div><strong>{doc.kind === "invoice" ? "Invoice #:" : "Receipt for:"}</strong> <span className="mono">{doc.number}</span></div>
            {doc.project && <div><strong>Project:</strong> {doc.project}</div>}
            {doc.issued && <div><strong>Issued:</strong> {fmt(doc.issued)}</div>}
            {doc.dueDate && <div><strong>Due date:</strong> {fmt(doc.dueDate)}</div>}
            {doc.date && <div><strong>Payment date:</strong> {fmt(doc.date)}</div>}
            {doc.method && <div><strong>Method:</strong> {doc.method}</div>}
            {doc.txn && <div><strong>Transaction ID:</strong> <span className="mono">{doc.txn}</span></div>}
          </div>

          <div className="tablewrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Amount</th>
                  {doc.kind === "invoice" && (
                    <>
                      <th>Paid</th>
                      <th>Due</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{doc.description || doc.project || "Web Development Services"}</td>
                  <td className="num">{money(doc.amount)}</td>
                  {doc.kind === "invoice" && (
                    <>
                      <td className="num">{money(doc.paid)}</td>
                      <td className="num">{money(doc.due)}</td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ textAlign: "right", fontSize: "1.15rem", fontWeight: 800 }} className="num">
            {doc.kind === "invoice" ? `Total Due: ${money(doc.due)}` : `Amount Paid: ${money(doc.amount)}`}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaffDashboard({ me }: { me: User }) {
  const [stats] = useLoad<Row>("/stats", {});

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <h2>Welcome back, {me.name} 👋</h2>

      <div className="grid-4">
        <Stat icon="👥" value={stats.totalMembers ?? 0} label="Total Members" />
        <Stat icon="🧑‍💼" value={stats.totalClients ?? 0} label="Total Clients" />
        <Stat icon="📁" value={stats.totalProjects ?? 0} label="Total Projects" />
        <Stat icon="⚡" value={stats.activeProjects ?? 0} label="Active Projects" />
        <Stat icon="✅" value={stats.completedProjects ?? 0} label="Completed Projects" />
        <Stat icon="📋" value={stats.pendingTasks ?? 0} label="Pending Tasks" />
        <Stat icon="🪪" value={stats.pendingPublicProfiles ?? 0} label="Public Profile Requests" />
        {stats.totalRevenue !== undefined && <Stat icon="💰" value={money(stats.totalRevenue)} label="Total Revenue" />}
        {stats.pendingPayments !== undefined && <Stat icon="⏳" value={money(stats.pendingPayments)} label="Pending Payments" />}
        {stats.pendingApplications !== undefined && <Stat icon="📝" value={stats.pendingApplications} label="Pending Applications" />}
        {stats.pendingTickets !== undefined && <Stat icon="🎫" value={stats.pendingTickets} label="Pending Tickets" />}
        {stats.pendingClients !== undefined && <Stat icon="🕒" value={stats.pendingClients} label="Clients awaiting approval" />}
      </div>

      <div className="fgrid">
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>Revenue vs expense (6 months)</h3>
          <Bars data={stats.monthly ?? []} />
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 10 }}>Recent activities</h3>
          {(stats.activities ?? []).length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}>No recent activity.</p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {(Array.isArray(stats.activities) ? (stats.activities as Row[]) : []).slice(0, 8).map((a, i) => (
                <div key={i} className="small" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 6 }}>
                  <div>{a.text || a.action || a.message}</div>
                  <div className="muted">{fmt(a.date)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ClientOverview({ me, onOpenProject }: { me: User; onOpenProject: (id: string) => void }) {
  const [portal, reload] = useLoad<Row>("/portal", { total: 0, active: 0, completed: 0, pendingPayments: 0, projects: [], upcoming: [] });
  const [reqOpen, setReqOpen] = useState(false);

  const requestProject = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/projects/request", "POST", {
        title: raw.title,
        category: raw.category,
        priority: raw.priority,
        budget: Number(raw.budget || 0),
        deadline: raw.deadline,
        description: raw.description,
      });
      form.reset();
      setReqOpen(false);
      ok("Project request submitted ✔ Our team will review it shortly.");
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2>Hello, {me.name} 👋</h2>
        <button type="button" className="btn sm" onClick={() => setReqOpen((s) => !s)}>
          {reqOpen ? "Close brief" : "+ Request new project"}
        </button>
      </div>

      {reqOpen && (
        <form className="card fgrid" onSubmit={requestProject}>
          <h3 className="full">Request a New Project</h3>
          <div className="field">
            <label>Project title *</label>
            <input name="title" required placeholder="e.g. Company Website Redesign" />
          </div>
          <div className="field">
            <label>Category</label>
            <select name="category">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Estimated budget (৳)</label>
            <input name="budget" type="number" min={0} placeholder="Optional" />
          </div>
          <div className="field">
            <label>Target deadline</label>
            <input name="deadline" type="date" />
          </div>
          <div className="field full">
            <label>Project brief &amp; goals *</label>
            <textarea name="description" rows={3} required placeholder="Describe features, pages, and goals..." />
          </div>
          <div className="full">
            <button type="submit" className="btn">Submit request</button>
          </div>
        </form>
      )}

      <div className="grid-4">
        <Stat icon="📁" value={portal.total ?? 0} label="Total Projects" />
        <Stat icon="⚡" value={portal.active ?? 0} label="Active Projects" />
        <Stat icon="✅" value={portal.completed ?? 0} label="Completed Projects" />
        <Stat icon="💳" value={money(portal.pendingPayments)} label="Pending Payments" />
      </div>

      <div className="fgrid">
        <div className="card" style={{ display: "grid", gap: 12 }}>
          <h3>Active projects</h3>
          {(portal.projects ?? []).length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}>No active projects right now.</p>
          ) : (
            (portal.projects as Row[]).map((p) => (
              <div key={p.id} style={{ padding: 12, borderRadius: 12, background: "var(--bg2)", display: "grid", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <strong>{p.title}</strong>
                  <Pill value={p.status} />
                </div>
                <div style={{ height: 7, borderRadius: 999, background: "var(--line)", overflow: "hidden" }}>
                  <div style={{ width: `${Number(p.progress || 0)}%`, height: "100%", background: "var(--grad)" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="muted small num">{p.progress ?? 0}% complete</span>
                  <button type="button" className="btn ghost sm" onClick={() => onOpenProject(p.id)}>
                    View Details
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card" style={{ display: "grid", gap: 10, alignContent: "start" }}>
          <h3>Upcoming deadlines</h3>
          {(portal.upcoming ?? []).length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}>No upcoming deadlines.</p>
          ) : (
            (portal.upcoming as Row[]).map((u, i) => (
              <div key={i} className="small" style={{ display: "flex", justifyContent: "space-between", paddingBottom: 8, borderBottom: "1px solid var(--line)" }}>
                <span>{u.title}</span>
                <span className="muted">{fmt(u.deadline || u.due)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function Clients({ me }: { me: User }) {
  const [list, reload] = useLoad<Row[]>("/clients", []);
  const [members] = useLoad<User[]>("/members", []);
  const [projects] = useLoad<Row[]>("/projects", []);
  const [invoices] = useLoad<Row[]>("/invoices", []);
  const [editing, setEditing] = useState<Row | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const canCreate = can(me, "clients", "c");
  const canEdit = can(me, "clients", "u");
  const canDel = can(me, "clients", "d");
  const canApprove = can(me, "clients", "a") || canEdit;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    const raw = fd(e);
    try {
      if (editing) {
        await api(`/clients/${editing.id}`, "PUT", {
          name: raw.name,
          phone: raw.phone,
          company: raw.company,
          address: raw.address,
          managerId: raw.managerId,
        });
      } else {
        const res = await api<Row>("/clients", "POST", raw);
        if (res.invite) setInviteLink(window.location.origin + res.invite);
      }
      setShowForm(false);
      setEditing(null);
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const act = async (id: string, kind: "approve" | "reject" | "reset") => {
    try {
      const res = await api<Row>(`/clients/${id}/${kind}`, "POST", {});
      if (res.invite) setInviteLink(window.location.origin + res.invite);
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const toggleBlock = async (c: Row) => {
    try {
      await api(`/clients/${c.id}`, "PUT", { status: c.status === "blocked" ? "active" : "blocked" });
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const [confirmClientId, setConfirmClientId] = useState("");

  const remove = async (c: Row) => {
    try {
      await api(`/clients/${c.id}`, "DELETE");
      setConfirmClientId("");
      ok(`Deleted client "${c.name}"`);
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <h2>Clients</h2>
        {canCreate && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setEditing(null);
              setShowForm((s) => !s);
            }}
          >
            + Add Client
          </button>
        )}
      </div>

      {inviteLink && (
        <div className="callout" style={{ display: "grid", gap: 8 }}>
          <strong>Invitation link generated (share with client):</strong>
          <div style={{ display: "flex", gap: 8 }}>
            <input readOnly value={inviteLink} onFocus={(e) => e.target.select()} style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)" }} />
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                navigator.clipboard?.writeText(inviteLink);
              }}
            >
              Copy
            </button>
            <button type="button" className="btn ghost sm" onClick={() => setInviteLink("")}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form key={editing?.id ?? "new"} className="card fgrid" onSubmit={submit}>
          <h3 className="full">{editing ? `Edit client: ${editing.name}` : "New Client"}</h3>
          <div className="field">
            <label>Name *</label>
            <input name="name" defaultValue={editing?.name ?? ""} required />
          </div>
          {!editing && (
            <div className="field">
              <label>Email *</label>
              <input name="email" type="email" required />
            </div>
          )}
          <div className="field">
            <label>Phone</label>
            <input name="phone" defaultValue={editing?.phone ?? ""} />
          </div>
          <div className="field">
            <label>Company</label>
            <input name="company" defaultValue={editing?.company ?? ""} />
          </div>
          <div className="field">
            <label>Address</label>
            <input name="address" defaultValue={editing?.address ?? ""} />
          </div>
          <div className="field">
            <label>Project Manager</label>
            <select name="managerId" defaultValue={editing?.managerId ?? ""}>
              <option value="">— Select manager —</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.position})
                </option>
              ))}
            </select>
          </div>
          <div className="full" style={{ display: "flex", gap: 8 }}>
            <button type="submit" className="btn">Save</button>
            <button type="button" className="btn ghost" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Client</th>
              <th>Company</th>
              <th>Manager</th>
              <th>Projects / Due</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">No clients found.</td>
              </tr>
            ) : (
              list.map((c) => {
                const open = !!expanded[c.id];
                const cProjs = projects.filter((p) => p.clientId === c.id);
                const cInvs = invoices.filter((inv) => inv.clientId === c.id);
                return (
                  <Fragment key={c.id}>
                    <tr>
                      <td>
                        <strong>{c.name}</strong>
                        <div className="muted small">{c.email} · {c.phone || "—"}</div>
                      </td>
                      <td>{c.company || "—"}</td>
                      <td>{c.managerName || "—"}</td>
                      <td className="num">
                        {c.projects ?? cProjs.length} projects · {money(c.due)}
                      </td>
                      <td><Pill value={c.status} /></td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          <button type="button" className="btn ghost sm" onClick={() => setExpanded((p) => ({ ...p, [c.id]: !p[c.id] }))}>
                            {open ? "Hide" : "Details"}
                          </button>
                          {canApprove && c.status === "pending" && (
                            <>
                              <button type="button" className="btn ok sm" onClick={() => act(c.id, "approve")}>Approve</button>
                              <button type="button" className="btn danger sm" onClick={() => act(c.id, "reject")}>Reject</button>
                            </>
                          )}
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                className="btn ghost sm"
                                onClick={() => {
                                  setEditing(c);
                                  setShowForm(true);
                                }}
                              >
                                Edit
                              </button>
                              <button type="button" className="btn ghost sm" onClick={() => toggleBlock(c)}>
                                {c.status === "blocked" ? "Unblock" : "Block"}
                              </button>
                              <button type="button" className="btn ghost sm" onClick={() => act(c.id, "reset")}>
                                Reset password
                              </button>
                            </>
                          )}
                          {canDel && (
                            confirmClientId === c.id ? (
                              <>
                                <button type="button" className="btn danger sm" onClick={() => remove(c)}>
                                  Confirm
                                </button>
                                <button type="button" className="btn ghost sm" onClick={() => setConfirmClientId("")}>
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button type="button" className="btn danger sm" onClick={() => setConfirmClientId(c.id)}>
                                Delete
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                    {open && (
                      <tr>
                        <td colSpan={6} style={{ background: "var(--bg2)" }}>
                          <div className="fgrid">
                            <div>
                              <strong>Projects ({cProjs.length})</strong>
                              {cProjs.map((p) => (
                                <div key={p.id} className="small">{p.title} — {p.status} ({p.progress ?? 0}%)</div>
                              ))}
                              {cProjs.length === 0 && <div className="muted small">None</div>}
                            </div>
                            <div>
                              <strong>Invoices ({cInvs.length})</strong>
                              {cInvs.map((inv) => (
                                <div key={inv.id} className="small num">{inv.number} — {money(inv.amount)} ({inv.status})</div>
                              ))}
                              {cInvs.length === 0 && <div className="muted small">None</div>}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProjectDetail({
  p,
  me,
  files,
  onReload,
  onReloadFiles,
}: {
  p: Row;
  me: User;
  files: Row[];
  onReload: () => void;
  onReloadFiles: () => void;
}) {
  const isClient = me.role === "client";
  const canEdit = !isClient && can(me, "projects", "u");
  const canDel = !isClient && can(me, "projects", "d");
  const [progress, setProgress] = useState(Number(p.progress || 0));
  const [comments, setComments] = useLoad<Row[]>(`/projects/${p.id}/comments`, []);
  const [timelogs, reloadTimelogs] = useLoad<Row[]>(isClient ? "" : `/projects/${p.id}/timelogs`, []);
  const [revText, setRevText] = useState("");
  const [showRevBox, setShowRevBox] = useState(false);

  useEffect(() => {
    setProgress(Number(p.progress || 0));
  }, [p.progress]);

  const update = async (patch: Row) => {
    try {
      await api(`/projects/${p.id}`, "PUT", patch);
      onReload();
    } catch (e) {
      err(e);
    }
  };

  const toggleMilestone = (mId: string) => {
    const next = (p.milestones ?? []).map((m: Row) => (m.id === mId ? { ...m, done: !m.done } : m));
    update({ milestones: next });
  };

  const addMilestone = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    const next = [...(p.milestones ?? []), { id: String(Date.now()), title: raw.title, due: raw.due, done: false }];
    await update({ milestones: next });
    form.reset();
  };

  const submitRevision = async () => {
    if (!revText.trim()) return;
    try {
      await api(`/projects/${p.id}/revision`, "POST", { text: revText });
      setRevText("");
      setShowRevBox(false);
      onReload();
    } catch (e) {
      err(e);
    }
  };

  const markRevisionDone = (revId: string) => {
    const next = (p.revisions ?? []).map((r: Row) => (r.id === revId ? { ...r, status: "done" } : r));
    update({ revisions: next });
  };

  const approveWork = async () => {
    try {
      await api(`/projects/${p.id}/approve`, "POST", {});
      onReload();
    } catch (e) {
      err(e);
    }
  };

  const addFile = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api(`/projects/${p.id}/files`, "POST", {
        name: raw.name,
        url: raw.url,
        type: raw.type,
        visible: raw.visible === "on",
      });
      form.reset();
      onReloadFiles();
    } catch (e2) {
      err(e2);
    }
  };

  const [confirmFileId, setConfirmFileId] = useState("");

  const delFile = async (fid: string) => {
    try {
      await api(`/files/${fid}`, "DELETE");
      setConfirmFileId("");
      ok("File deleted");
      onReloadFiles();
    } catch (e2) {
      err(e2);
    }
  };

  const postComment = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api(`/projects/${p.id}/comments`, "POST", { text: raw.text });
      form.reset();
      setComments();
    } catch (e2) {
      err(e2);
    }
  };

  const postTimeLog = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api(`/projects/${p.id}/timelogs`, "POST", { hours: Number(raw.hours), note: raw.note, date: raw.date });
      form.reset();
      ok("Time logged ✔");
      reloadTimelogs();
    } catch (e2) {
      err(e2);
    }
  };

  const [confirmDel, setConfirmDel] = useState(false);

  const delProject = async () => {
    try {
      await api(`/projects/${p.id}`, "DELETE");
      ok("Project deleted");
      onReload();
    } catch (e2) {
      err(e2);
    }
  };

  const pFiles = files.filter((f) => f.projectId === p.id);
  const totalHours = timelogs.reduce((s, t) => s + Number(t.hours || 0), 0);
  const deliveryLinks = [
    { label: "Live Website", url: String(p.liveUrl || ""), icon: "🌐" },
    { label: "Staging / Preview", url: String(p.previewUrl || ""), icon: "👀" },
    { label: "UI/UX / Figma", url: String(p.figmaUrl || ""), icon: "🎨" },
    { label: "Admin Panel / Demo", url: String(p.adminPanelUrl || ""), icon: "🔐" },
    { label: "Source / Drive", url: String(p.repoUrl || ""), icon: "📦" },
    ...(Array.isArray(p.extraLinks)
      ? p.extraLinks.map((l: Row) => ({
          label: String(l.label || "Link"),
          url: String(l.url || ""),
          icon: "🔗",
        }))
      : []),
  ].filter((x) => Boolean(safeHref(x.url)));

  return (
    <div style={{ display: "grid", gap: 18, padding: 10 }}>
      <div className="fgrid small">
        <div><strong>Category:</strong> {p.category}</div>
        <div><strong>Client:</strong> {p.clientName}</div>
        <div><strong>Manager:</strong> {p.managerName || "—"}</div>
        <div><strong>Budget:</strong> <span className="num">{money(p.budget)}</span></div>
        <div><strong>Start:</strong> {fmt(p.startDate)}</div>
        <div><strong>Deadline:</strong> {fmt(p.deadline)}</div>
        {p.orderNumber && <div><strong>Linked Order:</strong> <span className="mono">{p.orderNumber}</span></div>}
        {p.orderStage && <div><strong>Stage:</strong> {p.orderStage}</div>}
        <div className="full"><strong>Team:</strong> {(p.memberNames ?? []).join(", ") || "—"}</div>
        {p.description && <div className="full"><strong>Description:</strong> {p.description}</div>}
      </div>

      {(deliveryLinks.length > 0 || p.adminDescription) && (
        <div className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
          <h4 style={{ margin: 0 }}>🔗 Shared Website Links &amp; Delivery Notes</h4>
          {deliveryLinks.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {deliveryLinks.map((lnk, idx) => (
                <a
                  key={`${lnk.label}_${idx}`}
                  href={safeHref(lnk.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn sm"
                  style={{ textDecoration: "none" }}
                >
                  {lnk.icon} {lnk.label} ↗
                </a>
              ))}
            </div>
          )}
          {p.adminDescription && (
            <div className="small" style={{ whiteSpace: "pre-wrap", lineHeight: 1.55 }}>
              {p.adminDescription}
            </div>
          )}
        </div>
      )}

      {canEdit && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <label className="small">
            Status:{" "}
            <select value={p.status} onChange={(e) => update({ status: e.target.value })}>
              {["pending", "in_progress", "review", "completed", "on_hold"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="small">
            Priority:{" "}
            <select value={p.priority} onChange={(e) => update({ priority: e.target.value })}>
              {["Low", "Medium", "High", "Urgent"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="small" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            Progress ({progress}%):
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              onPointerUp={() => update({ progress })}
              onKeyUp={() => update({ progress })}
            />
          </label>
          <button type="button" className="btn ghost sm" onClick={() => update({ archived: !p.archived })}>
            {p.archived ? "Unarchive" : "Archive"}
          </button>
          {canDel &&
            (confirmDel ? (
              <>
                <button type="button" className="btn danger sm" onClick={delProject}>
                  Confirm Delete
                </button>
                <button type="button" className="btn ghost sm" onClick={() => setConfirmDel(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="btn danger sm" onClick={() => setConfirmDel(true)}>
                Delete
              </button>
            ))}
        </div>
      )}

      {isClient && p.status === "review" && (
        <div className="callout" style={{ display: "grid", gap: 10 }}>
          <strong>Ready for your review!</strong>
          <p className="small muted" style={{ margin: 0 }}>
            Please review the deliverables. You can approve the work or request a revision.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn ok sm" onClick={approveWork}>
              Approve work
            </button>
            <button type="button" className="btn ghost sm" onClick={() => setShowRevBox((s) => !s)}>
              Request revision
            </button>
          </div>
          {showRevBox && (
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={revText}
                onChange={(e) => setRevText(e.target.value)}
                placeholder="Describe what needs to be changed..."
                style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}
              />
              <button type="button" className="btn sm" onClick={submitRevision}>
                Send
              </button>
            </div>
          )}
        </div>
      )}

      {/* Milestones */}
      <div className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
        <h4>Milestones</h4>
        {(p.milestones ?? []).map((m: Row) => (
          <label key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }} className="small">
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={!!m.done}
                disabled={!canEdit}
                onChange={() => toggleMilestone(m.id)}
              />
              <span style={{ textDecoration: m.done ? "line-through" : "none" }}>{m.title}</span>
            </span>
            <span className="muted">{fmt(m.due)}</span>
          </label>
        ))}
        {canEdit && (
          <form style={{ display: "flex", flexWrap: "wrap", gap: 8 }} onSubmit={addMilestone}>
            <input name="title" required placeholder="New milestone title" style={{ flex: 1, minWidth: 180, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
            <input name="due" type="date" style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
            <button type="submit" className="btn sm">Add</button>
          </form>
        )}
      </div>

      {/* Revisions */}
      <div className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
        <h4>Revision requests</h4>
        {(p.revisions ?? []).length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>No revision requests.</p>
        ) : (
          (p.revisions ?? []).map((r: Row) => (
            <div key={r.id} className="small" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div>
                <span>{r.text}</span> <span className="muted">({fmt(r.date)})</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Pill value={r.status} />
                {canEdit && r.status !== "done" && (
                  <button type="button" className="btn ok sm" onClick={() => markRevisionDone(r.id)}>
                    Mark done
                  </button>
                )}
              </div>
            </div>
          ))
        )}
        {isClient && p.status !== "review" && (
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={revText}
              onChange={(e) => setRevText(e.target.value)}
              placeholder="Request a revision..."
              style={{ flex: 1, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}
            />
            <button type="button" className="btn sm" onClick={submitRevision}>
              Submit revision
            </button>
          </div>
        )}
      </div>

      {/* Files */}
      <div className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
        <h4>Files &amp; deliverables</h4>
        {pFiles.map((f) => (
          <div key={f.id} className="small" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div>
              <strong>{f.name}</strong> <span className="muted">({f.type})</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {safeHref(f.url) && (
                <a href={safeHref(f.url)} target="_blank" rel="noopener noreferrer" className="btn ghost sm">
                  Download
                </a>
              )}
              {canEdit && (
                confirmFileId === f.id ? (
                  <>
                    <button type="button" className="btn danger sm" onClick={() => delFile(f.id)}>
                      Confirm
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => setConfirmFileId("")}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn danger sm" onClick={() => setConfirmFileId(f.id)}>
                    Delete
                  </button>
                )
              )}
            </div>
          </div>
        ))}
        {canEdit && (
          <form style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }} onSubmit={addFile}>
            <input name="name" required placeholder="File name" style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
            <input name="url" type="url" required placeholder="https://..." style={{ flex: 1, minWidth: 180, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
            <select name="type" style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}>
              <option value="Design">Design</option>
              <option value="Document">Document</option>
              <option value="Build">Build</option>
              <option value="Other">Other</option>
            </select>
            <label className="small" style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <input type="checkbox" name="visible" defaultChecked /> Visible to client
            </label>
            <button type="submit" className="btn sm">Add file</button>
          </form>
        )}
      </div>

      {/* Time Tracker & Team Discussion (staff only) */}
      {!isClient && (
        <div className="fgrid">
          <div className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4>Time Tracker</h4>
              <span className="pill s-in_progress num">{totalHours.toFixed(1)} hrs total</span>
            </div>
            {timelogs.map((tl) => (
              <div key={tl.id} className="small" style={{ paddingBottom: 6, borderBottom: "1px solid var(--line)", display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <strong>{tl.userName}</strong>: {tl.note}
                </div>
                <span className="muted num" style={{ whiteSpace: "nowrap" }}>{tl.hours}h · {fmt(tl.date)}</span>
              </div>
            ))}
            <form style={{ display: "flex", flexWrap: "wrap", gap: 8 }} onSubmit={postTimeLog}>
              <input name="hours" type="number" step="0.5" min="0.5" max="24" required placeholder="Hours" style={{ width: 84, padding: "7px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
              <input name="note" required placeholder="Work completed..." style={{ flex: 1, minWidth: 150, padding: "7px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
              <button type="submit" className="btn sm">Log time</button>
            </form>
          </div>

          <div className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
            <h4>Team discussion</h4>
            {comments.map((c) => (
              <div key={c.id} className="small" style={{ paddingBottom: 6, borderBottom: "1px solid var(--line)" }}>
                <strong>{c.authorName || c.name}</strong> <span className="muted">{fmt(c.date)}</span>
                <div>{c.text}</div>
              </div>
            ))}
            <form style={{ display: "flex", gap: 8 }} onSubmit={postComment}>
              <input name="text" required placeholder="Write a team note..." style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
              <button type="submit" className="btn sm">Post</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function Projects({ me, initialOpenId }: { me: User; initialOpenId?: string }) {
  const isClient = me.role === "client";
  const [list, reload] = useLoad<Row[]>("/projects", []);
  const [clients] = useLoad<Row[]>(isClient ? "" : "/clients", []);
  const [members] = useLoad<User[]>(isClient ? "" : "/members", []);
  const [files, reloadFiles] = useLoad<Row[]>("/files", []);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(initialOpenId ?? null);
  const [linkedOrderModal, setLinkedOrderModal] = useState<Row | null>(null);

  const canCreate = !isClient && can(me, "projects", "c");

  const openLinkedOrder = async (orderId: string) => {
    try {
      const ord = await api<Row>(`/orders/${orderId}`);
      setLinkedOrderModal(ord);
    } catch (e2) {
      err(e2);
    }
  };

  useEffect(() => {
    if (initialOpenId) setOpenId(initialOpenId);
  }, [initialOpenId]);

  const filtered = useMemo(() => {
    return list.filter((p) => {
      if (!showArchived && p.archived) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      return true;
    });
  }, [list, showArchived, statusFilter]);

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const chosenMembers = data.getAll("members").map(String);
    try {
      await api("/projects", "POST", {
        title: data.get("title"),
        clientId: data.get("clientId"),
        managerId: data.get("managerId"),
        category: data.get("category"),
        priority: data.get("priority"),
        budget: Number(data.get("budget") || 0),
        startDate: data.get("startDate"),
        deadline: data.get("deadline"),
        description: data.get("description"),
        members: chosenMembers,
      });
      form.reset();
      setShowForm(false);
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 style={{ margin: 0 }}>{isClient ? "My Projects" : "Projects"}</h2>
          {isClient && (
            <p className="muted small" style={{ margin: "4px 0 0" }}>
              Track live progress, milestones, website/preview links, deliverables, revisions, and approval for all your approved orders.
            </p>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button type="button" className="btn ghost sm" onClick={reload}>
            ↻ Refresh
          </button>
          {canCreate && (
            <button type="button" className="btn" onClick={() => setShowForm((s) => !s)}>
              + New Project
            </button>
          )}
        </div>
      </div>

      {showForm && canCreate && (
        <form className="card fgrid" onSubmit={create}>
          <div className="field">
            <label>Title *</label>
            <input name="title" required />
          </div>
          <div className="field">
            <label>Client *</label>
            <select name="clientId" required>
              <option value="">— Select client —</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.company || c.email})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Project Manager</label>
            <select name="managerId">
              <option value="">— Select manager —</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Category</label>
            <select name="category">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select name="priority" defaultValue="Medium">
              {["Low", "Medium", "High", "Urgent"].map((pr) => (
                <option key={pr} value={pr}>{pr}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Budget (৳)</label>
            <input name="budget" type="number" min={0} />
          </div>
          <div className="field">
            <label>Start date</label>
            <input name="startDate" type="date" />
          </div>
          <div className="field">
            <label>Deadline</label>
            <input name="deadline" type="date" />
          </div>
          <div className="field full">
            <label>Description</label>
            <textarea name="description" rows={3} />
          </div>
          <div className="full">
            <label className="small" style={{ fontWeight: 600, display: "block", marginBottom: 6 }}>Assign team members</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {members.map((m) => (
                <label key={m.id} className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input type="checkbox" name="members" value={m.id} /> {m.name}
                </label>
              ))}
            </div>
          </div>
          <div className="full">
            <button type="submit" className="btn">Create project</button>
          </div>
        </form>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}>
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="review">Review</option>
          <option value="completed">Completed</option>
          <option value="on_hold">On Hold</option>
        </select>
        {!isClient && (
          <label className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
        )}
      </div>

      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Project</th>
              <th>Client</th>
              <th>Priority</th>
              <th>Progress</th>
              <th>Deadline</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="muted">No projects found.</td></tr>
            ) : (
              filtered.map((p) => (
                <Fragment key={p.id}>
                  <tr>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <strong>{p.title}</strong>
                        {p.orderNumber && (
                          <span className="mono small" style={{ color: "var(--ac)" }}>
                            ({p.orderNumber})
                          </span>
                        )}
                      </div>
                      <div className="muted small">
                        {p.category}
                        {p.orderStage ? ` · ${p.orderStage}` : ""}
                      </div>
                    </td>
                    <td>{p.clientName}</td>
                    <td>{p.priority}</td>
                    <td className="num">
                      <div>{p.progress ?? 0}%</div>
                      <div style={{ width: 68, height: 5, borderRadius: 999, background: "var(--line)", overflow: "hidden", marginTop: 3 }}>
                        <div style={{ width: `${Math.min(100, Math.max(0, Number(p.progress || 0)))}%`, height: "100%", background: "var(--grad)" }} />
                      </div>
                    </td>
                    <td>{fmt(p.deadline)}</td>
                    <td><Pill value={p.status} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => setOpenId((cur) => (cur === p.id ? null : p.id))}
                        >
                          {openId === p.id ? "Close" : "Open"}
                        </button>
                        {p.orderId && (
                          <button
                            type="button"
                            className="btn sm"
                            onClick={() => openLinkedOrder(p.orderId)}
                          >
                            📄 Brief &amp; Chat{Number(p.orderMessagesCount || 0) > 0 ? ` (${p.orderMessagesCount}💬)` : ""}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {openId === p.id && (
                    <tr>
                      <td colSpan={7} style={{ background: "var(--bg2)" }}>
                        <ProjectDetail p={p} me={me} files={files} onReload={reload} onReloadFiles={reloadFiles} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {linkedOrderModal && (
        <OrderDetailsModal
          order={linkedOrderModal}
          me={me}
          onClose={() => setLinkedOrderModal(null)}
          onUpdated={() => reload()}
        />
      )}
    </div>
  );
}

export function Files() {
  const [list] = useLoad<Row[]>("/files", []);
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Files &amp; Documents</h2>
      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>File name</th>
              <th>Project</th>
              <th>Type</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={5} className="muted">No files available.</td></tr>
            ) : (
              list.map((f) => (
                <tr key={f.id}>
                  <td><strong>{f.name}</strong></td>
                  <td>{f.projectTitle || "—"}</td>
                  <td>{f.type || "Document"}</td>
                  <td>{fmt(f.date)}</td>
                  <td>
                    {safeHref(f.url) && (
                      <a href={safeHref(f.url)} target="_blank" rel="noopener noreferrer" className="btn ghost sm">
                        Download
                      </a>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Tasks({ me }: { me: User }) {
  const [list, reload] = useLoad<Row[]>("/tasks", []);
  const [projects] = useLoad<Row[]>("/projects", []);
  const [members] = useLoad<User[]>("/members", []);
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [prioFilter, setPrioFilter] = useState("All");

  const canCreate = can(me, "tasks", "c");
  const canEdit = can(me, "tasks", "u");
  const canDel = can(me, "tasks", "d");

  const create = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/tasks", "POST", raw);
      form.reset();
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const update = async (id: string, patch: Row) => {
    try {
      await api(`/tasks/${id}`, "PUT", patch);
      setEditing(null);
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const [confirmTaskId, setConfirmTaskId] = useState("");

  const remove = async (id: string) => {
    try {
      await api(`/tasks/${id}`, "DELETE");
      setConfirmTaskId("");
      ok("Task deleted");
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const cols = [
    ["todo", "To Do"],
    ["in_progress", "In Progress"],
    ["review", "Review"],
    ["completed", "Completed"],
  ];

  const isOverdue = (t: Row) => t.deadline && t.status !== "completed" && new Date(t.deadline).getTime() < Date.now();

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Tasks</h2>

      {canCreate && (
        <form className="card fgrid" onSubmit={create}>
          <div className="field">
            <label>Task title *</label>
            <input name="title" required />
          </div>
          <div className="field">
            <label>Project</label>
            <select name="projectId">
              <option value="">— Optional project —</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Assignee</label>
            <select name="assignee">
              <option value="">— Select member —</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select name="priority" defaultValue="Medium">
              {["Low", "Medium", "High", "Urgent"].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Deadline</label>
            <input name="deadline" type="date" />
          </div>
          <div className="field full">
            <label>Description</label>
            <textarea name="description" rows={2} />
          </div>
          <div className="full">
            <button type="submit" className="btn">Assign task</button>
          </div>
        </form>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter tasks by title, project, or assignee…"
          style={{ flex: 1, minWidth: 220, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg2)" }}
        />
        <select
          value={prioFilter}
          onChange={(e) => setPrioFilter(e.target.value)}
          style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg2)" }}
        >
          <option value="All">All priorities</option>
          {["Low", "Medium", "High", "Urgent"].map((pr) => (
            <option key={pr} value={pr}>{pr}</option>
          ))}
        </select>
      </div>

      <div className="kanban">
        {cols.map(([key, label]) => {
          const items = list.filter((t) => {
            if (t.status !== key) return false;
            if (prioFilter !== "All" && t.priority !== prioFilter) return false;
            const s = q.trim().toLowerCase();
            if (!s) return true;
            return [t.title, t.projectTitle, t.assigneeName].join(" ").toLowerCase().includes(s);
          });
          return (
            <div key={key} className="col">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{label}</strong>
                <span className="pill">{items.length}</span>
              </div>
              {items.map((t) => (
                <div key={t.id} className="card" style={{ padding: 12, display: "grid", gap: 8 }}>
                  {editing === t.id ? (
                    <form
                      style={{ display: "grid", gap: 8 }}
                      onSubmit={(e) => {
                        const raw = fd(e);
                        update(t.id, raw);
                      }}
                    >
                      <input name="title" defaultValue={t.title} required style={{ padding: 6, borderRadius: 6, border: "1px solid var(--line)", background: "var(--bg2)" }} />
                      <textarea name="description" rows={2} defaultValue={t.description ?? ""} style={{ padding: 6, borderRadius: 6, border: "1px solid var(--line)", background: "var(--bg2)" }} />
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="submit" className="btn sm">Save</button>
                        <button type="button" className="btn ghost sm" onClick={() => setEditing(null)}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <strong>{t.title}</strong>
                      {t.description && <div className="muted small">{t.description}</div>}
                      <div className="small muted">
                        {t.projectTitle && <div>📁 {t.projectTitle}</div>}
                        {t.assigneeName && <div>👤 {t.assigneeName}</div>}
                        <div>
                          🚩 {t.priority} {t.deadline ? `· ${fmt(t.deadline)}` : ""}
                          {isOverdue(t) && <span className="msg-err"> · Overdue</span>}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {canEdit && (
                          <>
                            <select
                              value={t.status}
                              onChange={(e) => update(t.id, { status: e.target.value })}
                              style={{ padding: "4px 6px", borderRadius: 6, border: "1px solid var(--line)", background: "var(--bg2)", fontSize: "0.8rem" }}
                            >
                              {cols.map(([ck, cl]) => (
                                <option key={ck} value={ck}>{cl}</option>
                              ))}
                            </select>
                            <button type="button" className="btn ghost sm" onClick={() => setEditing(t.id)}>Edit</button>
                          </>
                        )}
                        {canDel && (
                          confirmTaskId === t.id ? (
                            <>
                              <button type="button" className="btn danger sm" onClick={() => remove(t.id)}>Confirm</button>
                              <button type="button" className="btn ghost sm" onClick={() => setConfirmTaskId("")}>Cancel</button>
                            </>
                          ) : (
                            <button type="button" className="btn danger sm" onClick={() => setConfirmTaskId(t.id)}>Delete</button>
                          )
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Chat({ me }: { me: User }) {
  const [users] = useLoad<Row[]>("/chat/users", []);
  const [unread, reloadUnread] = useLoad<Record<string, number>>("/unread", {});
  const [activeId, setActiveId] = useState<string>("");
  const [msgs, setMsgs] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [text, setText] = useState("");

  const visibleUsers = users.filter((u) => u.role !== "super_admin");
  useEffect(() => {
    if ((!activeId || !visibleUsers.some((u) => u.id === activeId)) && visibleUsers.length > 0) {
      setActiveId(visibleUsers[0].id);
    }
  }, [users, activeId]);

  useEffect(() => {
    if (!activeId) return;
    const load = () => {
      api<Row[]>(`/dm/${activeId}`).then(setMsgs).catch(() => {});
      reloadUnread();
    };
    load();
    const id = window.setInterval(load, 4000);
    return () => window.clearInterval(id);
  }, [activeId, reloadUnread]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !text.trim()) return;
    try {
      await api("/dm", "POST", { to: activeId, text: text.trim() });
      setText("");
      const updated = await api<Row[]>(`/dm/${activeId}`);
      setMsgs(updated);
    } catch (e2) {
      err(e2);
    }
  };

  const filtered = visibleUsers.filter((u) => u.name.toLowerCase().includes(q.trim().toLowerCase()));
  const activeUser = visibleUsers.find((u) => u.id === activeId);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Messages</h2>
      <div className="chat-grid">
        <div className="card" style={{ padding: 12, display: "grid", gap: 10, alignContent: "start" }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search contacts…"
            style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}
          />
          <div style={{ display: "grid", gap: 4 }}>
            {filtered.map((u) => (
              <button
                key={u.id}
                type="button"
                className={`side-btn ${activeId === u.id ? "on" : ""}`}
                onClick={() => setActiveId(u.id)}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Avatar user={u} size={28} />
                  <span>{u.name}</span>
                </span>
                {(unread[u.id] ?? 0) > 0 && <span className="side-dot" />}
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
          <div style={{ borderBottom: "1px solid var(--line)", paddingBottom: 10 }}>
            <strong>{activeUser ? activeUser.name : "Select a conversation"}</strong>
            {activeUser && <span className="muted small"> · {activeUser.position || activeUser.role}</span>}
          </div>

          <div className="chat-bubbles">
            {msgs.map((m, i) => {
              const mine = m.from === me.id || m.senderId === me.id;
              return (
                <div key={m.id ?? i} className={`bubble ${mine ? "me" : ""}`}>
                  <div>{m.text}</div>
                  <div style={{ fontSize: "0.72rem", opacity: 0.78, marginTop: 4, textAlign: "right" }}>
                    {fmt(m.date)} {mine ? (m.read ? "✓✓" : "✓") : ""}
                  </div>
                </div>
              );
            })}
          </div>

          <form style={{ display: "flex", gap: 8 }} onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              placeholder="Write a message..."
              style={{ flex: 1, padding: "10px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg2)" }}
            />
            <button type="submit" className="btn" disabled={!activeId}>
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function Finance({ me }: { me: User }) {
  const [summary, reloadSum] = useLoad<Row>("/finance/summary", { income: 0, expense: 0, profit: 0, due: 0, monthly: [] });
  const [invoices, reloadInv] = useLoad<Row[]>("/invoices", []);
  const [payments, reloadPay] = useLoad<Row[]>("/payments", []);
  const [expenses, reloadExp] = useLoad<Row[]>("/expenses", []);
  const [clients] = useLoad<Row[]>("/clients", []);
  const [projects] = useLoad<Row[]>("/projects", []);
  const [tab, setTab] = useState<"overview" | "invoices" | "payments" | "expenses">("overview");
  const [printDoc, setPrintDoc] = useState<PrintDoc | null>(null);
  const [confirmInvId, setConfirmInvId] = useState("");
  const [confirmExpId, setConfirmExpId] = useState("");

  const canCreate = can(me, "finance", "c");
  const canApprove = can(me, "finance", "a") || can(me, "finance", "u");
  const canDel = can(me, "finance", "d");

  const reloadAll = () => {
    reloadSum();
    reloadInv();
    reloadPay();
    reloadExp();
  };

  const createInvoice = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/invoices", "POST", { ...raw, amount: Number(raw.amount) });
      form.reset();
      ok("Invoice created ✔");
      reloadAll();
    } catch (e2) {
      err(e2);
    }
  };

  const recordPayment = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/payments", "POST", { ...raw, amount: Number(raw.amount) });
      form.reset();
      ok("Payment recorded ✔");
      reloadAll();
    } catch (e2) {
      err(e2);
    }
  };

  const actPay = async (id: string, action: "verify" | "reject" | "refund") => {
    try {
      await api(`/payments/${id}/${action}`, "POST", {});
      ok(`Payment ${action === "verify" ? "verified" : action === "reject" ? "rejected" : "refunded"} ✔`);
      reloadAll();
    } catch (e2) {
      err(e2);
    }
  };

  const addExpense = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/expenses", "POST", { ...raw, amount: Number(raw.amount) });
      form.reset();
      ok("Expense added ✔");
      reloadAll();
    } catch (e2) {
      err(e2);
    }
  };

  const printInvoice = (inv: Row) => {
    setPrintDoc({
      kind: "invoice",
      title: `Invoice ${inv.number}`,
      number: inv.number,
      client: inv.clientName || "Client",
      project: inv.projectTitle || "",
      issued: inv.issued,
      dueDate: inv.dueDate,
      status: inv.status,
      description: inv.note || inv.projectTitle || "Services",
      amount: Number(inv.amount || 0),
      paid: Number(inv.paid || 0),
      due: Number(inv.due || 0),
    });
  };

  const printReceipt = (p: Row) => {
    setPrintDoc({
      kind: "receipt",
      title: "Payment Receipt",
      number: p.invoiceNumber,
      client: p.clientName || "Client",
      date: p.date,
      method: p.method,
      txn: p.txn || "",
      status: p.status,
      description: `Payment for Invoice ${p.invoiceNumber}`,
      amount: Number(p.amount || 0),
    });
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <PrintDocModal doc={printDoc} onClose={() => setPrintDoc(null)} />
      <h2>Finance &amp; Invoices</h2>

      <div className="tabs" style={{ marginBottom: 0 }}>
        <button type="button" className={tab === "overview" ? "on" : ""} onClick={() => setTab("overview")}>Overview</button>
        <button type="button" className={tab === "invoices" ? "on" : ""} onClick={() => setTab("invoices")}>Invoices</button>
        <button type="button" className={tab === "payments" ? "on" : ""} onClick={() => setTab("payments")}>Payments</button>
        <button type="button" className={tab === "expenses" ? "on" : ""} onClick={() => setTab("expenses")}>Expenses &amp; Salary</button>
      </div>

      {tab === "overview" && (
        <div style={{ display: "grid", gap: 18 }}>
          <div className="grid-4">
            <Stat icon="💵" value={money(summary.income)} label="Total income" />
            <Stat icon="📉" value={money(summary.expense)} label="Total expense" />
            <Stat icon="📈" value={money(summary.profit)} label="Profit / Loss" />
            <Stat icon="⏳" value={money(summary.due)} label="Due payments" />
          </div>

          <div className="card">
            <h3>Monthly breakdown</h3>
            <Bars data={summary.monthly ?? []} />
            <div className="tablewrap" style={{ marginTop: 16 }}>
              <table className="tbl">
                <thead>
                  <tr><th>Month</th><th>Income</th><th>Expense</th></tr>
                </thead>
                <tbody>
                  {(summary.monthly ?? []).map((m: Row) => (
                    <tr key={m.month}>
                      <td>{m.month}</td>
                      <td className="num">{money(m.income)}</td>
                      <td className="num">{money(m.expense)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "invoices" && (
        <div style={{ display: "grid", gap: 18 }}>
          {canCreate && (
            <form className="card fgrid" onSubmit={createInvoice}>
              <h3 className="full">Create invoice</h3>
              <div className="field">
                <label>Client *</label>
                <select name="clientId" required>
                  <option value="">— Select client —</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Project</label>
                <select name="projectId">
                  <option value="">— Optional project —</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Amount (৳) *</label>
                <input name="amount" type="number" min={1} required />
              </div>
              <div className="field">
                <label>Due date</label>
                <input name="dueDate" type="date" />
              </div>
              <div className="field full">
                <label>Note</label>
                <input name="note" />
              </div>
              <div className="full">
                <button type="submit" className="btn">Create invoice</button>
              </div>
            </form>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() =>
                downloadCsv(
                  "invoices.csv",
                  ["Number", "Client", "Project", "Amount", "Paid", "Due", "Due Date", "Status"],
                  invoices.map((i) => [i.number, i.clientName, i.projectTitle, i.amount, i.paid, i.due, i.dueDate, i.status])
                )
              }
            >
              ⬇ Export Excel (CSV)
            </button>
          </div>

          <div className="tablewrap">
            <table className="tbl">
              <thead>
                <tr><th>Number</th><th>Client</th><th>Project</th><th>Amount</th><th>Paid</th><th>Due</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="mono">{inv.number}</td>
                    <td>{inv.clientName}</td>
                    <td>{inv.projectTitle || "—"}</td>
                    <td className="num">{money(inv.amount)}</td>
                    <td className="num">{money(inv.paid)}</td>
                    <td className="num">{money(inv.due)}</td>
                    <td><Pill value={inv.status} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="btn ghost sm" onClick={() => printInvoice(inv)}>PDF</button>
                        {canDel && (
                          confirmInvId === inv.id ? (
                            <>
                              <button
                                type="button"
                                className="btn danger sm"
                                onClick={async () => {
                                  await api(`/invoices/${inv.id}`, "DELETE").catch(err);
                                  setConfirmInvId("");
                                  ok(`Invoice ${inv.number} deleted`);
                                  reloadAll();
                                }}
                              >
                                Confirm
                              </button>
                              <button type="button" className="btn ghost sm" onClick={() => setConfirmInvId("")}>
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="btn danger sm"
                              onClick={() => setConfirmInvId(inv.id)}
                            >
                              Delete
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "payments" && (
        <div style={{ display: "grid", gap: 18 }}>
          {canCreate && (
            <form className="card fgrid" onSubmit={recordPayment}>
              <h3 className="full">Record payment</h3>
              <div className="field">
                <label>Invoice *</label>
                <select name="invoiceId" required>
                  <option value="">— Select invoice —</option>
                  {invoices.map((i) => <option key={i.id} value={i.id}>{i.number} — {i.clientName} (Due {money(i.due)})</option>)}
                </select>
              </div>
              <div className="field">
                <label>Amount (৳) *</label>
                <input name="amount" type="number" min={1} required />
              </div>
              <div className="field">
                <label>Method</label>
                <select name="method">
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div className="field">
                <label>Transaction ID</label>
                <input name="txn" />
              </div>
              <div className="full">
                <button type="submit" className="btn">Record payment</button>
              </div>
            </form>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() =>
                downloadCsv(
                  "payments.csv",
                  ["Invoice", "Client", "Amount", "Method", "Txn", "Date", "Status"],
                  payments.map((p) => [p.invoiceNumber, p.clientName, p.amount, p.method, p.txn, p.date, p.status])
                )
              }
            >
              ⬇ Export Excel (CSV)
            </button>
          </div>

          <div className="tablewrap">
            <table className="tbl">
              <thead>
                <tr><th>Invoice</th><th>Client</th><th>Amount</th><th>Method</th><th>Txn</th><th>Date</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.invoiceNumber}</td>
                    <td>{p.clientName}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td>{p.method}</td>
                    <td className="mono small">{p.txn || "—"}</td>
                    <td>{fmt(p.date)}</td>
                    <td><Pill value={p.status} /></td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button type="button" className="btn ghost sm" onClick={() => printReceipt(p)}>Receipt</button>
                        {canApprove && p.status === "pending" && (
                          <>
                            <button type="button" className="btn ok sm" onClick={() => actPay(p.id, "verify")}>Verify</button>
                            <button type="button" className="btn danger sm" onClick={() => actPay(p.id, "reject")}>Reject</button>
                          </>
                        )}
                        {canApprove && p.status === "verified" && (
                          <button type="button" className="btn ghost sm" onClick={() => actPay(p.id, "refund")}>Refund</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "expenses" && (
        <div style={{ display: "grid", gap: 18 }}>
          {canCreate && (
            <form className="card fgrid" onSubmit={addExpense}>
              <h3 className="full">Add expense</h3>
              <div className="field">
                <label>Title *</label>
                <input name="title" required />
              </div>
              <div className="field">
                <label>Category</label>
                <select name="category">
                  {["Salary", "Software / Tools", "Hosting", "Marketing", "Office", "Other"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Amount (৳) *</label>
                <input name="amount" type="number" min={1} required />
              </div>
              <div className="field">
                <label>Date</label>
                <input name="date" type="date" />
              </div>
              <div className="full">
                <button type="submit" className="btn">Add expense</button>
              </div>
            </form>
          )}

          <div className="tablewrap">
            <table className="tbl">
              <thead>
                <tr><th>Title</th><th>Category</th><th>Amount</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td>{ex.title}</td>
                    <td>{ex.category}</td>
                    <td className="num">{money(ex.amount)}</td>
                    <td>{fmt(ex.date)}</td>
                    <td>
                      {canDel && (
                        confirmExpId === ex.id ? (
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="btn danger sm"
                              onClick={async () => {
                                await api(`/expenses/${ex.id}`, "DELETE").catch(err);
                                setConfirmExpId("");
                                ok("Expense deleted");
                                reloadAll();
                              }}
                            >
                              Confirm
                            </button>
                            <button type="button" className="btn ghost sm" onClick={() => setConfirmExpId("")}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn danger sm"
                            onClick={() => setConfirmExpId(ex.id)}
                          >
                            Delete
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function Billing({ me }: { me: User }) {
  const [invoices, reloadInv] = useLoad<Row[]>("/invoices", []);
  const [payments, reloadPay] = useLoad<Row[]>("/payments", []);
  const [selectedInv, setSelectedInv] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [printDoc, setPrintDoc] = useState<PrintDoc | null>(null);

  const totalCost = invoices.reduce((s, i) => s + Number(i.amount || 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paid || 0), 0);
  const totalDue = invoices.reduce((s, i) => s + Number(i.due || 0), 0);

  const submitPay = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/payments", "POST", {
        invoiceId: selectedInv || raw.invoiceId,
        amount: Number(payAmount || raw.amount),
        method: raw.method,
        txn: raw.txn,
      });
      form.reset();
      setSelectedInv("");
      setPayAmount("");
      reloadInv();
      reloadPay();
      ok("Payment submitted for verification ✔");
    } catch (e2) {
      err(e2);
    }
  };

  const printInvoice = (inv: Row) => {
    setPrintDoc({
      kind: "invoice",
      title: `Invoice ${inv.number}`,
      number: inv.number,
      client: me.name,
      project: inv.projectTitle || "",
      issued: inv.issued,
      dueDate: inv.dueDate,
      status: inv.status,
      description: inv.note || inv.projectTitle || "Project services",
      amount: Number(inv.amount || 0),
      paid: Number(inv.paid || 0),
      due: Number(inv.due || 0),
    });
  };

  const printReceipt = (p: Row) => {
    setPrintDoc({
      kind: "receipt",
      title: "Payment Receipt",
      number: p.invoiceNumber,
      client: me.name,
      date: p.date,
      method: p.method,
      txn: p.txn || "",
      status: p.status,
      description: `Payment for Invoice ${p.invoiceNumber}`,
      amount: Number(p.amount || 0),
    });
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <PrintDocModal doc={printDoc} onClose={() => setPrintDoc(null)} />
      <h2>Payments &amp; Invoices</h2>

      <div className="grid-3">
        <Stat icon="🧾" value={money(totalCost)} label="Total project cost" />
        <Stat icon="✅" value={money(totalPaid)} label="Paid amount" />
        <Stat icon="⏳" value={money(totalDue)} label="Due amount" />
      </div>

      <form className="card fgrid" onSubmit={submitPay}>
        <h3 className="full">Submit a payment</h3>
        <div className="field">
          <label>Invoice *</label>
          <select name="invoiceId" value={selectedInv} onChange={(e) => setSelectedInv(e.target.value)} required>
            <option value="">— Select invoice —</option>
            {invoices.filter((i) => Number(i.due || 0) > 0).map((i) => (
              <option key={i.id} value={i.id}>{i.number} — Due {money(i.due)}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Amount (৳) *</label>
          <input name="amount" type="number" min={1} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
        </div>
        <div className="field">
          <label>Method</label>
          <select name="method">
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Card">Card</option>
          </select>
        </div>
        <div className="field">
          <label>Transaction ID *</label>
          <input name="txn" required />
        </div>
        <p className="muted small full" style={{ margin: 0 }}>
          Online payment gateway integration comes later; manual payments are verified by our accounts team.
        </p>
        <div className="full">
          <button type="submit" className="btn">Submit payment</button>
        </div>
      </form>

      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr><th>Invoice</th><th>Project</th><th>Amount</th><th>Paid</th><th>Due</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="mono">{inv.number}</td>
                <td>{inv.projectTitle || "—"}</td>
                <td className="num">{money(inv.amount)}</td>
                <td className="num">{money(inv.paid)}</td>
                <td className="num">{money(inv.due)}</td>
                <td><Pill value={inv.status} /></td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" className="btn ghost sm" onClick={() => printInvoice(inv)}>Download PDF</button>
                    {Number(inv.due || 0) > 0 && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => {
                          setSelectedInv(inv.id);
                          setPayAmount(String(inv.due));
                        }}
                      >
                        Pay
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Payment history</h3>
      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr><th>Invoice</th><th>Amount</th><th>Method</th><th>Txn</th><th>Date</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="mono">{p.invoiceNumber}</td>
                <td className="num">{money(p.amount)}</td>
                <td>{p.method}</td>
                <td className="mono small">{p.txn || "—"}</td>
                <td>{fmt(p.date)}</td>
                <td><Pill value={p.status} /></td>
                <td>
                  <button type="button" className="btn ghost sm" onClick={() => printReceipt(p)}>Receipt</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Tickets({ me }: { me: User }) {
  const [list, reload] = useLoad<Row[]>("/tickets", []);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [shot, setShot] = useState("");
  const isClient = me.role === "client";
  const canEdit = !isClient && can(me, "tickets", "u");

  const onShot = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setShot(await resize(f, 800));
    } catch {
      // ignore
    }
  };

  const create = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/tickets", "POST", { ...raw, screenshot: shot });
      form.reset();
      setShot("");
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const reply = async (e: FormEvent<HTMLFormElement>, id: string) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api(`/tickets/${id}/reply`, "POST", { text: raw.text });
      form.reset();
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const setStatus = async (id: string, status: string) => {
    try {
      await api(`/tickets/${id}`, "PUT", { status });
      reload();
    } catch (e2) {
      err(e2);
    }
  };

  const filtered = filter === "all" ? list : list.filter((t) => t.status === filter);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Support Tickets</h2>

      {isClient && (
        <form className="card fgrid" onSubmit={create}>
          <h3 className="full">Open a support ticket</h3>
          <div className="field">
            <label>Subject *</label>
            <input name="subject" required />
          </div>
          <div className="field">
            <label>Category</label>
            <select name="category">
              <option value="Technical Issue">Technical Issue</option>
              <option value="Billing">Billing</option>
              <option value="Project Question">Project Question</option>
              <option value="Change Request">Change Request</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select name="priority" defaultValue="Medium">
              {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Screenshot (optional)</label>
            <input type="file" accept="image/*" onChange={onShot} />
          </div>
          <div className="field full">
            <label>Description *</label>
            <textarea name="description" rows={3} required />
          </div>
          <div className="full">
            <button type="submit" className="btn">Submit ticket</button>
          </div>
        </form>
      )}

      <div className="tabs" style={{ marginBottom: 0 }}>
        {["all", "open", "in_progress", "resolved", "closed"].map((st) => (
          <button key={st} type="button" className={filter === st ? "on" : ""} onClick={() => setFilter(st)}>
            {st.replace("_", " ")}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {filtered.map((t) => {
          const isOpen = !!open[t.id];
          return (
            <div key={t.id} className="card" style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <strong>{t.subject}</strong>
                  <div className="muted small">{t.category} · {t.priority} · {t.clientName} · {fmt(t.created)}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Pill value={t.status} />
                  <button type="button" className="btn ghost sm" onClick={() => setOpen((p) => ({ ...p, [t.id]: !p[t.id] }))}>
                    {isOpen ? "Hide" : "Open"}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div style={{ display: "grid", gap: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
                  <p style={{ margin: 0 }}>{t.description}</p>
                  {t.screenshot && (
                    <img src={t.screenshot} alt="Ticket screenshot" style={{ maxWidth: 360, borderRadius: 10, border: "1px solid var(--line)" }} />
                  )}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {canEdit && (
                      <select value={t.status} onChange={(e) => setStatus(t.id, e.target.value)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}>
                        {["open", "in_progress", "resolved", "closed"].map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    )}
                    {isClient && t.status !== "closed" && (
                      <button type="button" className="btn ghost sm" onClick={() => setStatus(t.id, "closed")}>
                        Close ticket
                      </button>
                    )}
                  </div>

                  <div style={{ display: "grid", gap: 8 }}>
                    {(t.replies ?? []).map((r: Row) => (
                      <div key={r.id} className="small" style={{ padding: 10, borderRadius: 10, background: "var(--bg2)" }}>
                        <strong>{r.name} {r.staff ? "(Support)" : ""}</strong> · <span className="muted">{fmt(r.date)}</span>
                        <div>{r.text}</div>
                      </div>
                    ))}
                  </div>

                  <form style={{ display: "flex", gap: 8 }} onSubmit={(e) => reply(e, t.id)}>
                    <input name="text" required placeholder="Write a reply..." style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }} />
                    <button type="submit" className="btn sm">Reply</button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Roles({ me }: { me: User }) {
  const [data, reload] = useLoad<{
    perms: Record<string, Record<string, string>>;
    modules?: string[];
    courseMentorOnly?: Record<string, boolean>;
  }>("/roles", { perms: {}, courseMentorOnly: {} });
  const [role, setRole] = useState("admin");
  const [perms, setPerms] = useState<Record<string, Record<string, string>>>({});
  const [courseMentorOnly, setCourseMentorOnly] = useState<Record<string, boolean>>({});
  const isSuper = me.role === "super_admin";

  useEffect(() => {
    if (data?.perms) setPerms(data.perms);
    if (data?.courseMentorOnly) setCourseMentorOnly(data.courseMentorOnly);
  }, [data]);

  const letters = [
    ["c", "Create"],
    ["r", "Read"],
    ["u", "Update"],
    ["d", "Delete"],
    ["a", "Approve"],
  ];

  const toggle = (mod: string, ch: string) => {
    if (!isSuper) return;
    setPerms((prev) => {
      const cur = prev[role]?.[mod] ?? "";
      const next = cur.includes(ch) ? cur.replace(ch, "") : cur + ch;
      return { ...prev, [role]: { ...(prev[role] ?? {}), [mod]: next } };
    });
  };

  const isMentorOnly = courseMentorOnly[role] !== false;
  const toggleMentorOnly = () => {
    if (!isSuper) return;
    setCourseMentorOnly((prev) => ({ ...prev, [role]: !(prev[role] !== false) }));
  };

  const save = async () => {
    try {
      await api("/roles", "PUT", { perms, courseMentorOnly });
      ok("Permissions saved ✔");
      reload();
    } catch (e) {
      err(e);
    }
  };

  const modList = data.modules?.length ? data.modules : MODULES;
  const roleName = ROLE_LABEL[role] ?? role;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Roles &amp; Permissions</h2>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <label className="small">
          Role:{" "}
          <select value={role} onChange={(e) => setRole(e.target.value)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}>
            {STAFF_ROLES.filter((r) => r !== "super_admin").map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r] ?? r}</option>
            ))}
          </select>
        </label>
        {!isSuper && <span className="muted small">Only Super Admin can edit permissions.</span>}
      </div>

      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Module</th>
              {letters.map(([, lbl]) => <th key={lbl}>{lbl}</th>)}
            </tr>
          </thead>
          <tbody>
            {modList.map((m) => (
              <tr key={m}>
                <td><strong>{MODULE_LABEL[m] ?? m}</strong></td>
                {letters.map(([ch]) => (
                  <td key={ch}>
                    <input
                      type="checkbox"
                      checked={(perms[role]?.[m] ?? "").includes(ch)}
                      disabled={!isSuper}
                      onChange={() => toggle(m, ch)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        className="card"
        style={{
          padding: "16px 18px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          border: isMentorOnly ? "1px solid rgba(59, 130, 246, 0.35)" : "1px solid var(--line)",
        }}
      >
        <div style={{ display: "grid", gap: 4, flex: "1 1 320px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontSize: "0.95rem" }}>Course &amp; Batch Mentor-Only Access ({roleName})</strong>
            <span
              className="badge"
              style={{
                background: isMentorOnly ? "rgba(37, 99, 235, 0.14)" : "rgba(16, 185, 129, 0.14)",
                color: isMentorOnly ? "#2563eb" : "#059669",
                fontWeight: 700,
              }}
            >
              {isMentorOnly ? "ON · Assigned Mentor Courses Only" : "OFF · All Courses Edit & Publish"}
            </span>
          </div>
          <p className="muted small" style={{ margin: 0, lineHeight: 1.5 }}>
            {isMentorOnly
              ? `ON (Default): A ${roleName} can only see and manage Recorded Courses or Batch Courses where they are added as a Mentor. Other courses remain hidden.`
              : `OFF: A ${roleName} can view, edit, and publish all Recorded Courses and Batch Courses based on the Courses & Batches checkboxes above.`}
          </p>
        </div>

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            cursor: isSuper ? "pointer" : "not-allowed",
            userSelect: "none",
            fontWeight: 600,
            fontSize: "0.86rem",
          }}
        >
          <input
            type="checkbox"
            checked={isMentorOnly}
            disabled={!isSuper}
            onChange={toggleMentorOnly}
            style={{ width: 18, height: 18, accentColor: "#2563eb", cursor: isSuper ? "pointer" : "not-allowed" }}
          />
          <span>{isMentorOnly ? "Mentor-Only ON" : "Mentor-Only OFF"}</span>
        </label>
      </div>

      {isSuper && (
        <div>
          <button type="button" className="btn" onClick={save}>Save permissions</button>
        </div>
      )}
    </div>
  );
}

export function Reports() {
  const [rep] = useLoad<Row>("/reports", {});
  const [logs] = useLoad<Row[]>("/logs", []);
  const [summary] = useLoad<Row>("/finance/summary", { monthly: [] });
  const [payments] = useLoad<Row[]>("/payments", []);

  const keys = [
    ["projects", "Projects"],
    ["tasks", "Tasks"],
    ["invoices", "Invoices"],
    ["payments", "Payments"],
    ["tickets", "Tickets"],
    ["clients", "Clients"],
  ];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Reports &amp; Logs</h2>

      <div className="grid-3">
        {keys.map(([k, lbl]) => {
          const val = rep[k];
          return (
            <div key={k} className="card">
              <h4>{lbl}</h4>
              <div className="muted small" style={{ marginTop: 6 }}>
                {typeof val === "object" && val !== null
                  ? Object.entries(val).map(([sk, sv]) => `${sk}: ${sv}`).join(" · ")
                  : `Total: ${val ?? 0}`}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h3>Revenue vs expense</h3>
        <Bars data={summary.monthly ?? []} />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() =>
            downloadCsv(
              "payments-report.csv",
              ["Invoice", "Client", "Amount", "Method", "Date", "Status"],
              payments.map((p) => [p.invoiceNumber, p.clientName, p.amount, p.method, p.date, p.status])
            )
          }
        >
          ⬇ Export Payments CSV
        </button>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() =>
            downloadCsv(
              "activity-log.csv",
              ["Date", "User", "Action", "Details"],
              logs.map((l) => [l.date, l.user || l.actor, l.action, l.text || l.details])
            )
          }
        >
          ⬇ Export Activity Log CSV
        </button>
      </div>

      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr><th>Date</th><th>User</th><th>Action</th><th>Details</th></tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr><td colSpan={4} className="muted">No activity logs yet.</td></tr>
            ) : (
              logs.map((l, i) => (
                <tr key={l.id ?? i}>
                  <td>{fmt(l.date)}</td>
                  <td>{l.user || l.actor || "—"}</td>
                  <td>{l.action || "—"}</td>
                  <td>{l.text || l.details || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Profile({
  me,
  onUpdate,
  onLogoutAll,
  mode = "all",
}: {
  me: User;
  onUpdate: (u: User) => void;
  onLogoutAll: () => void;
  mode?: "all" | "profile" | "settings";
}) {
  const [photo, setPhoto] = useState(me.photo ?? "");
  const isClient = me.role === "client";
  const showProfile = mode === "all" || mode === "profile";
  const showSettings = mode === "all" || mode === "settings";

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setPhoto(await resize(f, 360));
    } catch {
      // ignore
    }
  };

  const saveProfile = async (e: FormEvent<HTMLFormElement>) => {
    const raw = fd(e);
    try {
      const u = await api<User>("/profile", "PUT", {
        name: raw.name,
        phone: raw.phone,
        photo,
        company: raw.company,
        address: raw.address,
      });
      onUpdate(u);
      emitAuthChange();
      ok("Profile updated ✔");
    } catch (e2) {
      err(e2);
    }
  };

  const changePass = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const raw = fd(e);
    try {
      await api("/password", "POST", { current: raw.current, password: raw.password });
      form.reset();
      ok("Password updated ✔");
    } catch (e2) {
      err(e2);
    }
  };

  const logoutAll = async () => {
    try {
      await api("/logout-all", "POST", {});
      onLogoutAll();
    } catch (e2) {
      err(e2);
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>{mode === "settings" ? "Account Settings" : mode === "profile" ? "My Profile" : isClient ? "Profile & Settings" : "My Profile"}</h2>

      {showProfile && (
        <form className="card fgrid" onSubmit={saveProfile}>
          <h3 className="full">Personal details</h3>
          <div className="field full">
            <label>Photo</label>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Avatar user={{ name: me.name, photo }} size={52} />
              <input type="file" accept="image/*" onChange={onFile} />
            </div>
          </div>
          <div className="field">
            <label>Name</label>
            <input name="name" defaultValue={me.name} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input value={me.email} readOnly disabled />
          </div>
          <div className="field">
            <label>Phone</label>
            <input name="phone" defaultValue={me.phone ?? ""} />
          </div>
          {isClient && (
            <>
              <div className="field">
                <label>Company</label>
                <input name="company" defaultValue={me.company ?? ""} />
              </div>
              <div className="field full">
                <label>Address</label>
                <input name="address" defaultValue={me.address ?? ""} />
              </div>
            </>
          )}
          <div className="full">
            <button type="submit" className="btn">Save profile</button>
          </div>
        </form>
      )}

      {showSettings && (
        <>
          <form className="card fgrid" onSubmit={changePass}>
            <h3 className="full">Change password</h3>
            <div className="field">
              <label>Current password</label>
              <input name="current" type="password" required />
            </div>
            <div className="field">
              <label>New password</label>
              <input name="password" type="password" minLength={8} required />
            </div>
            <div className="full">
              <button type="submit" className="btn">Update password</button>
            </div>
          </form>

          <div className="card" style={{ display: "grid", gap: 12 }}>
            <h3>Security</h3>
            <p className="muted small" style={{ margin: 0 }}>
              Two-factor authentication (2FA) is coming in a later phase.
            </p>
            <div>
              <button type="button" className="btn danger sm" onClick={logoutAll}>
                Logout all devices
              </button>
            </div>
            {(me.loginHistory ?? []).length > 0 && (
              <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                <strong className="small">Recent login history</strong>
                {(me.loginHistory ?? []).map((h, i) => (
                  <div key={i} className="small muted">
                    {fmt(h.date)} · IP: {h.ip || "—"} · {h.device || h.ua || "Browser"}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
