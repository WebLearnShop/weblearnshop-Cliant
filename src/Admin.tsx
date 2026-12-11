import { FormEvent, useEffect, useRef, useState } from "react";
import { api, can, emitAuthChange, Row, setToken, toastOk, User } from "./api";
import ContentEditor from "./ContentEditor";
import { Applications, Avatar, Inbox, Members, Notices, SettingsPage } from "./pages";
import {
  Billing,
  Chat,
  ClientOverview,
  Clients,
  Files,
  Finance,
  Profile,
  Projects,
  Reports,
  Roles,
  StaffDashboard,
  Tasks,
  Tickets,
} from "./pages2";
import {
  AdminCoursesPanel,
  AdminPublicProfilesPanel,
  AdminStudentOrdersPanel,
  AdminStudentsPanel,
  AiAssistantPanel,
  OrdersPanel,
  StudentPortal,
} from "./PortalViews";
import { LangToggle, useLang } from "./i18n";
import ProfilePageEditor from "./ProfileEditor";
import ThemeToggle from "./ThemeToggle";

type MenuItem = {
  id: string;
  label: string;
  icon: string;
  mod?: string;
  act?: string;
};

const STAFF_GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "Main",
    items: [
      { id: "dashboard", label: "Dashboard", icon: "📊" },
    ],
  },
  {
    title: "Student",
    items: [
      { id: "courses", label: "Course", icon: "📚", mod: "courses", act: "r" },
      { id: "student-orders", label: "Order", icon: "🛒" },
      { id: "student-profiles", label: "Student Profile", icon: "👨‍🎓" },
      { id: "profile-requests", label: "Public Profiles", icon: "🪪" },
    ],
  },
  {
    title: "Team",
    items: [
      { id: "members", label: "Team Members", icon: "👥" },
      { id: "public-page", label: "My Public Page", icon: "🌐" },
      { id: "recruitment", label: "Recruitment", icon: "📝", mod: "recruitment", act: "r" },
      { id: "notices", label: "Notice Board", icon: "📢" },
    ],
  },
  {
    title: "Clients & Projects",
    items: [
      { id: "clients", label: "Clients", icon: "🧑‍💼", mod: "clients", act: "r" },
      { id: "projects", label: "Projects", icon: "📁", mod: "projects", act: "r" },
      { id: "tasks", label: "Tasks", icon: "✅", mod: "tasks", act: "r" },
      { id: "orders", label: "Orders", icon: "🛒" },
    ],
  },
  {
    title: "Finance",
    items: [{ id: "finance", label: "Finance & Invoices", icon: "💰", mod: "finance", act: "r" }],
  },
  {
    title: "Communication",
    items: [
      { id: "messages", label: "Messages", icon: "💬" },
      { id: "tickets", label: "Support Tickets", icon: "🎫", mod: "tickets", act: "r" },
      { id: "inbox", label: "Contact Inbox", icon: "📧", mod: "settings", act: "r" },
    ],
  },
  {
    title: "Admin",
    items: [
      { id: "reports", label: "Reports & Logs", icon: "📈", mod: "reports", act: "r" },
      { id: "roles", label: "Roles & Permissions", icon: "🔐", mod: "roles", act: "r" },
      { id: "content", label: "Website Content", icon: "🖊️", mod: "settings", act: "u" },
      { id: "settings", label: "Website Settings", icon: "⚙️", mod: "settings", act: "r" },
      { id: "profile", label: "My Profile", icon: "🙍" },
    ],
  },
];

const CLIENT_MENU: MenuItem[] = [
  { id: "overview", label: "Dashboard", icon: "📊" },
  { id: "order", label: "Order", icon: "🛒" },
  { id: "ai", label: "AI", icon: "✨" },
  { id: "projects", label: "My Projects", icon: "📁" },
  { id: "files", label: "Files & Documents", icon: "📄" },
  { id: "billing", label: "Payments & Invoices", icon: "🧾" },
  { id: "messages", label: "Messages", icon: "💬" },
  { id: "tickets", label: "Support Tickets", icon: "🎫" },
  { id: "profile", label: "Profile", icon: "🙍" },
  { id: "client-settings", label: "Settings", icon: "⚙️" },
];

function resolveInitialTab(user: User, routeHash?: string): string {
  const h = routeHash || "";
  if (user.role === "student") {
    const m = h.match(/^#\/student\/([^/?]+)/);
    return m ? m[1] : "dashboard";
  }
  if (user.role === "client") {
    const m = h.match(/^#\/portal\/([^/?]+)/);
    const req = m ? m[1] : "";
    if (req === "dashboard") return "overview";
    if (req === "settings") return "client-settings";
    if (CLIENT_MENU.some((x) => x.id === req)) return req;
    return "overview";
  }
  const qm = h.match(/[?&]tab=([^&]+)/);
  const reqTab = qm ? decodeURIComponent(qm[1]) : "dashboard";
  return reqTab === "student-leaderboard" ? "dashboard" : reqTab;
}

export default function Admin({ routeHash }: { routeHash?: string }) {
  const { t } = useLang();
  const [me, setMe] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  const [loginBusy, setLoginBusy] = useState(false);
  const [loginErr, setLoginErr] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [tab, setTab] = useState("");
  const [openProjectId, setOpenProjectId] = useState<string | undefined>(undefined);
  const [sideOpen, setSideOpen] = useState(false);

  const [notifs, setNotifs] = useState<{ unread: number; items: Row[] }>({ unread: 0, items: [] });
  const [bellOpen, setBellOpen] = useState(false);
  const [showAllNotifs, setShowAllNotifs] = useState(false);
  const [unreadDms, setUnreadDms] = useState(0);
  const [pendingPublicProfiles, setPendingPublicProfiles] = useState(0);

  const [searchQ, setSearchQ] = useState("");
  const [searchRes, setSearchRes] = useState<Row[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const refreshPendingProfiles = () => {
    if (!me || me.role === "client" || me.role === "student") return;
    api<{ pendingPublicProfiles?: number }>("/stats")
      .then((s) => setPendingPublicProfiles(Number(s?.pendingPublicProfiles || 0)))
      .catch(() => {});
  };

  useEffect(() => {
    api<User>("/me")
      .then((u) => {
        setMe(u);
        setTab(resolveInitialTab(u, routeHash));
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!me || !routeHash) return;
    setTab(resolveInitialTab(me, routeHash));
  }, [routeHash]);

  useEffect(() => {
    if (!me) return;
    const poll = () => {
      api<{ unread?: number; items?: Row[] }>("/notifications")
        .then((n) =>
          setNotifs({
            unread: Number(n?.unread || 0),
            items: Array.isArray(n?.items) ? n.items : [],
          })
        )
        .catch(() => {});
      api<Record<string, number>>("/unread")
        .then((u) => {
          const sum = Object.values(u || {}).reduce((a, b) => a + Number(b || 0), 0);
          setUnreadDms(sum);
        })
        .catch(() => {});
      if (me.role !== "client" && me.role !== "student") {
        api<{ pendingPublicProfiles?: number }>("/stats")
          .then((s) => setPendingPublicProfiles(Number(s?.pendingPublicProfiles || 0)))
          .catch(() => {});
      }
    };
    poll();
    const id = window.setInterval(poll, 15000);
    return () => window.clearInterval(id);
  }, [me]);

  useEffect(() => {
    const q = searchQ.trim();
    if (!q || !me) {
      setSearchRes([]);
      return;
    }
    const tid = window.setTimeout(() => {
      api<{ results: Row[] }>(`/search?q=${encodeURIComponent(q)}`)
        .then((res) => {
          setSearchRes(res.results ?? []);
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 220);
    return () => window.clearTimeout(tid);
  }, [searchQ, me]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const switchTab = (nextTab: string, projectId?: string) => {
    setOpenProjectId(projectId);
    setTab(nextTab);
    setSideOpen(false);
  };

  const onLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setLoginBusy(true);
    setLoginErr("");
    try {
      const res = await api<{ ok: boolean; token: string; user: User }>("/login", "POST", {
        username: String(data.username ?? ""),
        password: String(data.password ?? ""),
      });
      setToken(res.token);
      setMe(res.user);
      setTab(resolveInitialTab(res.user, routeHash));
      emitAuthChange();
      toastOk(`Welcome back, ${res.user.name}`);
    } catch (e2: any) {
      setLoginErr(e2?.message || "Invalid credentials.");
    } finally {
      setLoginBusy(false);
    }
  };

  const logout = async () => {
    try {
      await api("/logout", "POST", {});
    } catch {
      // ignore
    }
    setToken("");
    setMe(null);
    setSideOpen(false);
    emitAuthChange();
  };

  const toggleBell = () => {
    setBellOpen((o) => !o);
  };

  const markAllRead = async () => {
    try {
      await api("/notifications/read", "POST", {});
      setNotifs((p) => ({
        ...p,
        unread: 0,
        items: p.items.map((item) => ({ ...item, read: true })),
      }));
      toastOk("All notifications marked as read");
    } catch {
      // ignore
    }
  };

  if (checking) {
    return (
      <div className="auth-wrap">
        <div className="card">Checking session…</div>
      </div>
    );
  }

  if (!me) {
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
            <div className="kicker">{t("auth.kicker")}</div>
            <h1>
              {t("auth.heroTitleA")} <em>{t("auth.heroTitleEm")}</em> {t("auth.heroTitleB")}
            </h1>
            <p className="muted" style={{ maxWidth: "52ch", fontSize: "1.02rem", margin: 0 }}>
              {t("auth.heroDesc")}
            </p>

            <div className="auth-feats">
              <div className="auth-feat">
                <span className="auth-feat-ic" aria-hidden="true">⚡</span>
                <div>
                  <strong>{t("auth.feat1Title")}</strong>
                  <div className="muted small">{t("auth.feat1Sub")}</div>
                </div>
              </div>
              <div className="auth-feat">
                <span className="auth-feat-ic" aria-hidden="true">🧾</span>
                <div>
                  <strong>{t("auth.feat2Title")}</strong>
                  <div className="muted small">{t("auth.feat2Sub")}</div>
                </div>
              </div>
              <div className="auth-feat">
                <span className="auth-feat-ic" aria-hidden="true">🔐</span>
                <div>
                  <strong>{t("auth.feat3Title")}</strong>
                  <div className="muted small">{t("auth.feat3Sub")}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card-lg">
            <div className="auth-badge">{t("auth.badge")}</div>
            <h2 className="auth-card-title">{t("auth.welcome")}</h2>
            <p className="muted small auth-card-sub">{t("auth.subtitle")}</p>
            <form className="auth-form-grid" onSubmit={onLogin}>
              <div className="field">
                <label htmlFor="lg-user">{t("auth.identifier")}</label>
                <input id="lg-user" name="username" placeholder="you@example.com or admin" required />
              </div>
              <div className="field">
                <label htmlFor="lg-pass">{t("auth.password")}</label>
                <div className="pw-wrap">
                  <input
                    id="lg-pass"
                    name="password"
                    type={showPw ? "text" : "password"}
                    placeholder={t("auth.passwordPh")}
                    required
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? t("auth.hide") : t("auth.show")}
                  </button>
                </div>
              </div>
              {loginErr && <div className="msg-err">{loginErr}</div>}
              <button type="submit" className="btn auth-submit" disabled={loginBusy}>
                {loginBusy ? t("auth.signingIn") : t("auth.signIn")}
              </button>
            </form>
            <p className="muted" style={{ fontSize: "0.78rem", margin: "12px 0 0", opacity: 0.78 }}>
              🔐 {t("auth.adminNote")}
            </p>
            <div className="auth-card-foot">
              <div className="auth-foot-actions">
                <a href="#/register" className="btn ghost sm">
                  {t("auth.registration")}
                </a>
              </div>
              <a href="#top" className="small muted">{t("nav.backWebsite")}</a>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (me.role === "student") {
    return (
      <StudentPortal
        me={me}
        initialTab={tab || "dashboard"}
        onUpdateMe={(u) => setMe(u)}
        onLogout={logout}
      />
    );
  }

  const isClient = me.role === "client";
  const notifItems = Array.isArray(notifs?.items) ? notifs.items : [];
  const visibleNotifs = showAllNotifs ? notifItems : notifItems.slice(0, 5);

  return (
    <div className="shell">
      {sideOpen && <div className="side-backdrop" onClick={() => setSideOpen(false)} aria-hidden="true" />}

      <aside className={`side ${isClient ? "navy" : ""} ${sideOpen ? "open" : ""}`}>
        <div className="side-brand-row">
          {isClient ? (
            <a href="#top" className="side-brand">
              <span className="side-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 40 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 24C10 22 15 23 20 26C25 23 30 22 35 24V31C30 29 25 30 20 33C15 30 10 29 5 31V24Z" fill="#e2e8f0" />
                  <polygon points="20,4 37,11 20,18 3,11" fill="#38bdf8" />
                  <path d="M11 15V21C11 23 29 23 29 21V15Z" fill="#2563eb" />
                  <line x1="7" y1="13" x2="7" y2="23" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </span>
              <span className="logo" style={{ color: "#fff" }}>
                &lt;Web<span>Learn</span>
                <br />
                Shop/&gt;
              </span>
            </a>
          ) : (
            <a href="#top" className="logo">
              &lt;Web<span>Learn</span>Shop/&gt;
            </a>
          )}
          <button
            type="button"
            className="side-close"
            onClick={() => setSideOpen(false)}
            aria-label="Close navigation"
          >
            ✕
          </button>
        </div>

        <nav style={{ display: "grid", gap: 6, flex: 1, alignContent: "start" }}>
          {isClient ? (
            <>
              <div className="side-grp">{t("portal.clientPortal")}</div>
              {CLIENT_MENU.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  className={`side-btn ${tab === it.id ? "on" : ""}`}
                  onClick={() => switchTab(it.id)}
                >
                  <span className="side-btn-lbl">
                    <span className="side-btn-ic" aria-hidden="true">{it.icon}</span>
                    <span>
                      {t(
                        it.id === "projects"
                          ? "menu.clientProjects"
                          : it.id === "profile"
                            ? "menu.clientProfile"
                            : `menu.${it.id}`,
                        it.label
                      )}
                    </span>
                  </span>
                  {it.id === "messages" && unreadDms > 0 && <span className="side-dot" />}
                </button>
              ))}
            </>
          ) : (
            STAFF_GROUPS.map((grp) => {
              const visible = grp.items.filter((it) => !it.mod || can(me, it.mod, it.act || "r"));
              if (!visible.length) return null;
              return (
                <div key={grp.title}>
                  <div className="side-grp">{t(`grp.${grp.title}`, grp.title)}</div>
                  {visible.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      className={`side-btn ${tab === it.id ? "on" : ""}`}
                      onClick={() => switchTab(it.id)}
                    >
                      <span>{it.icon} {t(`menu.${it.id}`, it.label)}</span>
                      {it.id === "messages" && unreadDms > 0 && <span className="side-dot" />}
                      {it.id === "profile-requests" && pendingPublicProfiles > 0 && (
                        <span className="pill s-pending" style={{ padding: "1px 7px", fontSize: "0.72rem" }}>
                          {pendingPublicProfiles}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </nav>

        {isClient ? (
          <div className="side-user-card">
            <div className="side-user-row">
              <Avatar user={me} size={40} />
              <div className="side-user-meta">
                <div className="side-user-name">{me.name}</div>
                <div className="side-user-sub">{t("portal.clientAccount")}</div>
              </div>
            </div>
            <div className="side-user-actions">
              <a href="#top" className="side-act-web">{t("nav.website")} ↗</a>
              <button type="button" className="side-act-logout" onClick={logout}>
                {t("portal.logout")} ↪
              </button>
            </div>
          </div>
        ) : (
          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar user={me} size={36} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: "0.9rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {me.name}
                </div>
                <div className="small" style={{ opacity: 0.72 }}>
                  {me.position || me.role}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <a href="#top" className="btn ghost sm" style={{ flex: 1 }}>
                {t("nav.website")}
              </a>
              <button type="button" className="btn danger sm" style={{ flex: 1 }} onClick={logout}>
                {t("portal.logout")}
              </button>
            </div>
          </div>
        )}
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <button
              type="button"
              className="side-toggle"
              onClick={() => setSideOpen((o) => !o)}
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
            <strong style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {isClient ? me.company || t("portal.clientPortal") : t("portal.agencyAdmin")}
            </strong>
          </div>

          <div className="top-search" ref={searchRef}>
            <input
              type="search"
              value={searchQ}
              onFocus={() => searchRes.length > 0 && setSearchOpen(true)}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder={t("portal.searchPlaceholder")}
              aria-label="Quick search"
            />
            {searchOpen && searchQ.trim() && (
              <div className="search-drop">
                {searchRes.length === 0 ? (
                  <div className="muted small" style={{ padding: 8 }}>{t("portal.noMatches")}</div>
                ) : (
                  searchRes.map((r) => (
                    <button
                      key={`${r.type}-${r.id}`}
                      type="button"
                      className="search-item"
                      onClick={() => {
                        switchTab(r.tab, r.type === "project" ? r.id : undefined);
                        setSearchOpen(false);
                        setSearchQ("");
                      }}
                    >
                      <span>
                        <strong>{r.title}</strong>
                        <small className="muted" style={{ display: "block" }}>{r.type} · {r.subtitle || r.sub || ""}</small>
                      </span>
                      <span className="muted small">→</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <LangToggle compact />
            <ThemeToggle />

            <div className="notif-wrap">
              <button type="button" className="theme-btn" onClick={toggleBell} aria-label="Notifications">
                🔔
                {notifs.unread > 0 && (
                  <span className="pill s-rejected" style={{ padding: "1px 6px" }}>
                    {notifs.unread}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="notif-drop">
                  <div className="notif-head">
                    <div>
                      <strong>{t("portal.notifications")}</strong>
                      <div className="muted" style={{ fontSize: "0.72rem" }}>{t("portal.notifAutoDelete")}</div>
                    </div>
                    <button type="button" className="btn ghost sm" onClick={() => setBellOpen(false)} aria-label="Close">✕</button>
                  </div>
                  <div className="notif-actions">
                    <button
                      type="button"
                      className="btn ghost sm"
                      disabled={notifs.unread === 0}
                      onClick={markAllRead}
                    >
                      {t("portal.allRead")}
                    </button>
                    {notifItems.length > 5 && (
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => setShowAllNotifs((s) => !s)}
                      >
                        {showAllNotifs ? "Show Less" : `All Show (${notifItems.length})`}
                      </button>
                    )}
                  </div>
                  {visibleNotifs.length === 0 ? (
                    <div className="muted small" style={{ padding: 8 }}>No notifications.</div>
                  ) : (
                    <div className="notif-list">
                      {visibleNotifs.map((n) => {
                        const txt = String(n.text || "").toLowerCase();
                        const targetTab = !isClient
                          ? txt.includes("public portfolio") || txt.includes("public profile")
                            ? "profile-requests"
                            : txt.includes("course purchase")
                              ? "student-orders"
                              : ""
                          : "";
                        return (
                          <div
                            key={n.id}
                            className={`notif-item ${!n.read ? "unread" : ""}`}
                            style={targetTab ? { cursor: "pointer" } : undefined}
                            onClick={
                              targetTab
                                ? () => {
                                    switchTab(targetTab);
                                    setBellOpen(false);
                                  }
                                : undefined
                            }
                          >
                            <div className="notif-text">{n.text}</div>
                            <div className="muted" style={{ fontSize: "0.74rem", marginTop: 4 }}>
                              {n.date ? new Date(n.date).toLocaleString() : ""}
                              {targetTab ? " · Click to review →" : ""}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => switchTab("profile")}
              style={{ display: "flex", alignItems: "center", gap: 8, background: "transparent", border: 0, padding: 0 }}
            >
              <Avatar user={me} size={34} />
              <span className="small hide-sm" style={{ fontWeight: 600 }}>{me.name}</span>
            </button>
          </div>
        </header>

        <main className="content-area">
          {!isClient && tab === "dashboard" && <StaffDashboard me={me} />}
          {tab === "overview" && (
            <ClientOverview
              me={me}
              onOpenProject={(id) => switchTab("projects", id)}
            />
          )}
          {tab === "order" && <OrdersPanel me={me} />}
          {!isClient && tab === "orders" && <OrdersPanel me={me} />}
          {!isClient && tab === "courses" && <AdminCoursesPanel me={me} />}
          {!isClient && tab === "student-orders" && <AdminStudentOrdersPanel me={me} />}
          {!isClient && tab === "student-profiles" && <AdminStudentsPanel />}
          {!isClient && tab === "profile-requests" && (
            <AdminPublicProfilesPanel onReviewed={refreshPendingProfiles} />
          )}
          {tab === "ai" && <AiAssistantPanel me={me} />}
          {!isClient && tab === "members" && <Members me={me} onOpenPage={() => switchTab("public-page")} />}
          {!isClient && tab === "public-page" && <ProfilePageEditor me={me} onSaved={(u) => setMe(u)} />}
          {!isClient && tab === "recruitment" && <Applications me={me} />}
          {!isClient && tab === "notices" && <Notices me={me} />}
          {!isClient && tab === "clients" && <Clients me={me} />}
          {tab === "projects" && <Projects me={me} initialOpenId={openProjectId} />}
          {tab === "files" && <Files />}
          {!isClient && tab === "tasks" && <Tasks me={me} />}
          {!isClient && tab === "finance" && <Finance me={me} />}
          {tab === "billing" && <Billing me={me} />}
          {tab === "messages" && <Chat me={me} />}
          {tab === "tickets" && <Tickets me={me} />}
          {!isClient && tab === "inbox" && <Inbox me={me} />}
          {!isClient && tab === "reports" && <Reports />}
          {!isClient && tab === "roles" && <Roles me={me} />}
          {!isClient && tab === "content" && <ContentEditor />}
          {!isClient && tab === "settings" && <SettingsPage me={me} />}
          {tab === "profile" && (
            <Profile
              me={me}
              onUpdate={(u) => setMe(u)}
              onLogoutAll={logout}
              mode={isClient ? "profile" : "all"}
            />
          )}
          {isClient && tab === "client-settings" && (
            <Profile
              me={me}
              onUpdate={(u) => setMe(u)}
              onLogoutAll={logout}
              mode="settings"
            />
          )}
        </main>
      </div>
    </div>
  );
}
