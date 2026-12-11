import { ChangeEvent, FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { put } from "@vercel/blob/client";
import { ABOUT } from "./About";
import { api, apiUrl, can, emitAuthChange, getToken, Row, safeHref, safeImg, setToken, toastOk, useLoad, User } from "./api";
import aboutStudioImg from "./assets/images/about_studio_collab_1796336475402.jpg";
import heroTeamImg from "./assets/images/hero_agency_team_1796336475029.jpg";
import heroCommerceImg from "./assets/images/hero_mobile_commerce_1796336475280.jpg";
import heroArchImg from "./assets/images/hero_web_architecture_1796336475311.jpg";
import schoolPortalImg from "./assets/images/project_schoolportal_1796336784778.jpg";
import studentBannerImg from "./assets/images/student_portal_banner_1796419038360.jpg";
import { Avatar, err, fd, fmt, money, ok, Pill, resize } from "./pages";
import { DEPARTMENTS, ROLE_LABEL } from "./roles";
import { COURSE_CARD_TONES, CourseShowcaseCard } from "./CourseShowcaseCard";
import { CourseMentorItem, resolveCourseMentors, StudentCoursesPanel } from "./StudentCoursesPanel";
import {
  CONTENT_READY_OPTIONS,
  DESIGN_STYLES,
  DOMAIN_OPTIONS,
  HOSTING_OPTIONS,
  OrderDetailsModal,
  WEBSITE_FEATURES,
  WEBSITE_PAGES,
  WEBSITE_TYPES,
} from "./OrderDetailsModal";
import { LangToggle } from "./i18n";
import ThemeToggle from "./ThemeToggle";

type AiTurn = { role: "user" | "model"; text: string; time?: string };

function formatChatTime(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function AiAssistantPanel({ me }: { me: User }) {
  const isStudent = me.role === "student";
  const [turns, setTurns] = useState<AiTurn[]>([]);
  const [prompt, setPrompt] = useState("");
  const [focusMode, setFocusMode] = useState(isStudent ? "General Coding" : "Project Planning");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const threadRef = useRef<HTMLDivElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const modeList = isStudent
    ? [
        { label: "General Coding", icon: "</>" },
        { label: "Debug & Errors", icon: "🐞" },
        { label: "UI / CSS Design", icon: "🎨" },
        { label: "Career & Portfolio", icon: "💼" },
      ]
    : [
        { label: "Project Planning", icon: "🧭" },
        { label: "Tech Stack", icon: "⚙️" },
        { label: "Timeline & Scope", icon: "📅" },
        { label: "Feature Audit", icon: "🔍" },
      ];

  const starters = isStudent
    ? [
        {
          tone: "sky",
          icon: "⚡",
          title: "React Hooks Explained",
          prompt: "Explain React useEffect cleanup with a simple practical example.",
        },
        {
          tone: "lavender",
          icon: "🎨",
          title: "Responsive CSS Grid",
          prompt: "How do I build responsive 2-column and 3-column card layouts with CSS Grid?",
        },
        {
          tone: "mint",
          icon: "🧩",
          title: "TypeScript Practice",
          prompt: "Give me 3 real-world portfolio project ideas to master React and TypeScript.",
        },
        {
          tone: "amber",
          icon: "🛡️",
          title: "Backend REST & Auth",
          prompt: "Walk me through how Express middleware authenticates protected student routes.",
        },
      ]
    : [
        {
          tone: "sky",
          icon: "🛒",
          title: "E-Commerce Roadmap",
          prompt: "Help me plan features, payment flow, and timeline for an e-commerce web app.",
        },
        {
          tone: "lavender",
          icon: "📊",
          title: "SaaS Dashboard Prep",
          prompt: "What requirements should I prepare before starting a SaaS dashboard project?",
        },
        {
          tone: "mint",
          icon: "⚖️",
          title: "Landing vs Web App",
          prompt: "Compare a marketing landing page vs a full custom web application scope.",
        },
        {
          tone: "amber",
          icon: "🚀",
          title: "Launch Checklist",
          prompt: "Give me a pre-launch SEO, speed, and security checklist for a business website.",
        },
      ];

  useEffect(() => {
    const el = threadRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [turns, busy, errMsg]);

  const sendPrompt = async (textToSend?: string, isRetry = false) => {
    const q = (textToSend ?? prompt).trim();
    if (!q || busy) return;
    const baseHistory = isRetry ? turns.slice(0, -1) : turns;
    const nextTurns: AiTurn[] = isRetry
      ? turns
      : [...turns, { role: "user", text: q, time: formatChatTime() }];
    if (!isRetry) setTurns(nextTurns);
    if (!textToSend) setPrompt("");
    setErrMsg("");
    setLastFailedPrompt("");
    setBusy(true);
    try {
      const contextualPrompt =
        baseHistory.length === 0 ? `[Focus: ${focusMode}] ${q}` : q;
      const res = await api<{ ok: boolean; reply: string }>("/ai/chat", "POST", {
        prompt: contextualPrompt,
        history: baseHistory.slice(-8),
      });
      setTurns([...nextTurns, { role: "model", text: res.reply, time: formatChatTime() }]);
    } catch (e2: any) {
      setErrMsg(e2?.message || "Unexpected server response.");
      setLastFailedPrompt(q);
    } finally {
      setBusy(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendPrompt();
    }
  };

  const copyReply = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1800);
  };

  return (
    <div className="ai-shell">
      {/* Top AI Mentor Hero Banner (matches reference) */}
      <section className="ai-hero" aria-label={isStudent ? "AI Study Mentor" : "AI Project Advisor"}>
        {/* Friendly AI Robot Mascot holding </> Laptop */}
        <div className="ai-hero-bot" aria-hidden="true">
          <svg viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Headphones */}
            <path d="M40 78C40 48 62 28 90 28C118 28 140 48 140 78" stroke="#2563eb" strokeWidth="10" strokeLinecap="round" />
            <rect x="28" y="64" width="16" height="32" rx="8" fill="#1d4ed8" />
            <rect x="136" y="64" width="16" height="32" rx="8" fill="#1d4ed8" />
            {/* Robot Head */}
            <rect x="44" y="42" width="92" height="66" rx="28" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2.5" />
            {/* Visor Screen */}
            <rect x="54" y="54" width="72" height="40" rx="16" fill="#0f172a" />
            {/* Happy Glowing Eyes + Smile */}
            <path d="M68 72C70 67 76 67 78 72" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M102 72C104 67 110 67 112 72" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M82 82C86 86 94 86 98 82" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" />
            {/* Pointing Right Hand */}
            <path d="M142 124L154 96" stroke="#e2e8f0" strokeWidth="12" strokeLinecap="round" />
            <circle cx="156" cy="92" r="7" fill="#38bdf8" />
            {/* Robot Torso */}
            <rect x="56" y="112" width="68" height="44" rx="18" fill="#e2e8f0" stroke="#93c5fd" strokeWidth="2" />
            {/* Open </> Laptop */}
            <rect x="52" y="126" width="76" height="44" rx="7" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2" />
            <text x="90" y="154" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800" fontFamily="monospace">&lt;/&gt;</text>
          </svg>
        </div>

        {/* Center Hero Headline + Focus Mode Buttons */}
        <div className="ai-hero-center">
          <div className="ai-hero-top">
            <span className="ai-hero-badge">
              ✨ {isStudent ? "AI Study Mentor" : "AI Project Advisor"}
            </span>
            {turns.length > 0 && (
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  setTurns([]);
                  setErrMsg("");
                }}
              >
                + New Chat
              </button>
            )}
          </div>

          <h2>
            {isStudent ? (
              <>
                Ask coding, UI/UX, debugging, or portfolio career questions{" "}
                <span>anytime.</span>
              </>
            ) : (
              <>
                Plan project scope, compare tech stacks, and estimate delivery{" "}
                <span>anytime.</span>
              </>
            )}
          </h2>

          <div className="ai-mode-bar" role="group" aria-label="AI mentor topic focus">
            {modeList.map((m) => (
              <button
                key={m.label}
                type="button"
                className={`ai-mode-btn ${focusMode === m.label ? "on" : ""}`}
                onClick={() => setFocusMode(m.label)}
              >
                <span aria-hidden="true">{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Decorative Phrase + Tilted Laptop Motif */}
        <div className="ai-hero-deco" aria-hidden="true">
          <span className="ai-hero-tagline">Learn • Grow • Achieve</span>
          <svg viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g transform="rotate(-12 60 45)">
              <rect x="18" y="10" width="84" height="52" rx="8" fill="rgba(129, 140, 248, 0.35)" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
              <text x="60" y="42" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800" fontFamily="monospace">&lt;/&gt;</text>
              <rect x="8" y="64" width="104" height="8" rx="4" fill="rgba(199, 210, 254, 0.55)" />
            </g>
          </svg>
        </div>
      </section>

      {/* Main Prompt Cards & Chat Thread Card */}
      <div className="card ai-box">
        {/* Mobile-only clean chat header (hidden on PC > 768px) */}
        <div className="ai-mobile-top">
          <div className="ai-mobile-top-left">
            <span className="ai-mobile-sparkle" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" fill="#10b981" />
                <path d="M22 16L23.2 19.3L26.5 20.5L23.2 21.7L22 25L20.8 21.7L17.5 20.5L20.8 19.3L22 16Z" fill="#059669" />
              </svg>
            </span>
            <div className="ai-mobile-top-copy">
              <strong>{isStudent ? "AI Study Mentor" : "AI Project Advisor"}</strong>
            </div>
          </div>
          <button
            type="button"
            className="ai-mobile-new-btn"
            onClick={() => {
              setTurns([]);
              setErrMsg("");
              setLastFailedPrompt("");
            }}
          >
            + New Chat
          </button>
        </div>

        <div className="ai-thread" ref={threadRef}>
          {turns.length === 0 ? (
            <>
              <div className="ai-mobile-empty">
                <div className="ai-mobile-empty-ic" aria-hidden="true">✨</div>
                <h4>{isStudent ? "AI Study Mentor" : "AI Project Advisor"}</h4>
              </div>
              <div className="ai-empty">
                <div className="ai-welcome-head">
                  <div className="ai-status-row">
                    <span className="ai-status-dot" aria-hidden="true" />
                    <span className="ai-badge-ready">READY</span>
                    <span className="ai-badge-focus">{focusMode.toUpperCase()}</span>
                  </div>
                  <h3>How can I help you today, {(me.name || "Student").split(" ")[0]}?</h3>
                  <p className="muted small" style={{ margin: 0 }}>
                    Choose a quick prompt below or type any question in the box underneath.
                  </p>
                </div>

                <div className="ai-starter-grid">
                  {starters.map((s) => (
                    <button
                      key={s.title}
                      type="button"
                      className={`ai-starter-card is-${s.tone}`}
                      onClick={() => sendPrompt(s.prompt)}
                    >
                      <div className="ai-starter-ic" aria-hidden="true">{s.icon}</div>
                      <div className="ai-starter-copy">
                        <strong>{s.title}</strong>
                        <p>{s.prompt}</p>
                      </div>
                      <span className="ai-starter-arrow" aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="ai-messages">
              {turns.map((t, idx) => {
                const isUser = t.role === "user";
                return (
                  <div key={idx} className={`ai-msg-row ${isUser ? "is-me" : "is-bot"}`}>
                    <div className={`ai-msg ${isUser ? "me" : "bot"}`}>
                      <div className="ai-msg-head">
                        <div className="ai-msg-who">
                          {isUser ? (
                            <span className="ai-msg-desktop-av">
                              <Avatar user={me} size={24} />
                            </span>
                          ) : (
                            <span className="ai-bot-av" aria-hidden="true">✨</span>
                          )}
                          <strong>{isUser ? me.name : isStudent ? "AI Study Mentor" : "AI Project Advisor"}</strong>
                        </div>
                        {!isUser && (
                          <button
                            type="button"
                            className="ai-copy-btn"
                            onClick={() => copyReply(t.text, idx)}
                          >
                            {copiedIdx === idx ? "✓ Copied" : "Copy"}
                          </button>
                        )}
                      </div>
                      <div className="ai-msg-text">{t.text}</div>
                      {t.time && (
                        <div className="ai-msg-time">
                          <span>{t.time}</span>
                          {isUser && <span className="ai-msg-checks" aria-hidden="true">✓✓</span>}
                        </div>
                      )}
                    </div>
                    {isUser && (
                      <div className="ai-msg-mobile-av">
                        <Avatar user={me} size={34} />
                      </div>
                    )}
                  </div>
                );
              })}

              {busy && (
                <div className="ai-msg-row is-bot">
                  <div className="ai-msg bot">
                    <div className="ai-msg-head">
                      <div className="ai-msg-who">
                        <span className="ai-bot-av" aria-hidden="true">✨</span>
                        <strong>{isStudent ? "AI Study Mentor" : "AI Project Advisor"}</strong>
                      </div>
                    </div>
                    <div className="ai-typing" aria-label="Generating response">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </div>
              )}

              {errMsg && (
                <div className="ai-err-card" role="alert">
                  <span className="ai-err-badge" aria-hidden="true">!</span>
                  <div className="ai-err-copy">
                    <strong>{errMsg}</strong>
                    <span>Please try again in a moment.</span>
                  </div>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      className="ai-err-retry"
                      aria-label="Retry sending message"
                      onClick={() => sendPrompt(lastFailedPrompt, true)}
                      disabled={busy}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                      </svg>
                    </button>
                  )}
                </div>
              )}

              <div ref={threadEndRef} />
            </div>
          )}
        </div>

        {errMsg && turns.length === 0 && <div className="msg-err">{errMsg}</div>}
      </div>

      {/* Bottom Floating Capsule Composer + Focus Bar */}
      <form
        className="card ai-composer-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
      >
        <div className="ai-composer-pill">
          <span className="ai-composer-ic" aria-hidden="true">💬</span>
          <textarea
            rows={1}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message…"
            disabled={busy}
          />
          <button
            type="submit"
            className="ai-send-btn"
            aria-label={busy ? "Thinking" : "Send message"}
            disabled={busy || !prompt.trim()}
          >
            <span className="ai-send-label">{busy ? "Thinking…" : "Send Message →"}</span>
            <svg
              className="ai-send-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 2L11 13" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" />
            </svg>
          </button>
        </div>

        <div className="ai-composer-meta">
          <label className="ai-focus-select-wrap">
            <span className="ai-focus-target" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="3" />
                <line x1="12" y1="2" x2="12" y2="5" />
                <line x1="12" y1="19" x2="12" y2="22" />
                <line x1="2" y1="12" x2="5" y2="12" />
                <line x1="19" y1="12" x2="22" y2="12" />
              </svg>
            </span>
            <span>Focus:</span>
            <select
              value={focusMode}
              onChange={(e) => setFocusMode(e.target.value)}
              aria-label="Select AI focus topic"
            >
              {modeList.map((m) => (
                <option key={m.label} value={m.label}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <span className="ai-composer-hint">Enter to send, Shift+Enter for new line</span>
        </div>
      </form>

      {/* Mobile-only Footer Strip (hidden on PC > 768px) */}
      <div className="ai-mobile-foot" aria-hidden="true">
        <span className="ai-mobile-foot-line" />
        <span className="ai-mobile-foot-text">🎓 Learn • Practice • Grow</span>
        <span className="ai-mobile-foot-line" />
      </div>
    </div>
  );
}

export function OrdersPanel({ me, onOpenCourse }: { me: User; onOpenCourse?: (courseId?: string) => void }) {
  const isStudent = me.role === "student";
  const isClient = me.role === "client";
  const isStaff = !isStudent && !isClient;
  const [orders, reload] = useLoad<Row[]>("/orders", []);
  const [coursePurchases, reloadCoursePurchases] = useLoad<Row[]>(
    isStudent ? "/student/course-purchases" : "",
    []
  );
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "client" | "student">("all");
  const [searchQ, setSearchQ] = useState("");
  const [openOrderId, setOpenOrderId] = useState<string>("");
  const [selectedPages, setSelectedPages] = useState<string[]>(["Home", "About Us", "Services / Products", "Contact & Map"]);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(["Mobile Responsive Design", "SEO & Fast Speed Optimization", "Contact & Lead Capture Form"]);

  const categories = isStudent
    ? ["Mentorship Session", "Portfolio Code Review", "Verified Certificate", "Starter Project Kit", "1-on-1 Mock Interview"]
    : ["Starter Website (৳15,000)", "Business Pro Site (৳35,000)", "E-commerce Store (৳50,000)", "Custom Web App", "SEO & Maintenance"];

  const toggleItem = (list: string[], setList: (next: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const openOrder = orders.find((o) => o.id === openOrderId) || null;

  const submitOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = fd(e);
    setBusy(true);
    try {
      const payload: Row = {
        title: raw.title,
        category: raw.category,
        budget: Number(raw.budget || 0),
        timeline: raw.timeline,
        notes: raw.notes,
      };
      if (!isStudent) {
        payload.websiteType = raw.websiteType || "";
        payload.businessName = raw.businessName || "";
        payload.businessTagline = raw.businessTagline || "";
        payload.targetAudience = raw.targetAudience || "";
        payload.contactPhone = raw.contactPhone || "";
        payload.contactEmail = raw.contactEmail || "";
        payload.domainStatus = raw.domainStatus || "";
        payload.existingDomain = raw.existingDomain || "";
        payload.hostingStatus = raw.hostingStatus || "";
        payload.pageCount = raw.pageCount || "";
        payload.pages = selectedPages;
        payload.features = selectedFeatures;
        payload.designStyle = raw.designStyle || "";
        payload.brandColors = raw.brandColors || "";
        payload.contentReady = raw.contentReady || "";
        payload.launchDate = raw.launchDate || "";
        payload.referenceLinks = raw.referenceLinks || "";
        payload.assetsLink = raw.assetsLink || "";
      }
      await api("/orders", "POST", payload);
      form.reset();
      setSelectedPages(["Home", "About Us", "Services / Products", "Contact & Map"]);
      setSelectedFeatures(["Mobile Responsive Design", "SEO & Fast Speed Optimization", "Contact & Lead Capture Form"]);
      reload();
      ok("Order placed successfully ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setBusy(false);
    }
  };

  const updateOrderStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      await api(`/orders/${id}`, "PUT", { status });
      reload();
      ok("Order status updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setUpdatingId("");
    }
  };

  if (isStaff) {
    const clientCount = orders.filter((o) => (o.userRole || "client") === "client").length;
    const studentCount = orders.filter((o) => o.userRole === "student").length;
    const pendingCount = orders.filter((o) => (o.status || "pending") === "pending").length;
    const q = searchQ.trim().toLowerCase();
    const filteredOrders = orders.filter((o) => {
      const role = o.userRole || "client";
      if (roleFilter === "client" && role !== "client") return false;
      if (roleFilter === "student" && role !== "student") return false;
      if (!q) return true;
      const hay = `${o.number || ""} ${o.userName || ""} ${o.userEmail || ""} ${role} ${o.title || ""} ${o.websiteType || ""} ${o.businessName || ""} ${o.category || ""} ${o.notes || ""}`.toLowerCase();
      return hay.includes(q);
    });

    return (
      <div style={{ display: "grid", gap: 18 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <h2>All Client &amp; Student Orders ({orders.length})</h2>
            <p className="muted small" style={{ margin: "4px 0 0" }}>
              View full website briefs, share live/preview/Figma links &amp; descriptions, and chat directly inside each order.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="pill s-pending">{pendingCount} Pending</span>
            <button type="button" className="btn ghost sm" onClick={reload}>
              ↻ Refresh
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div className="tabs" style={{ marginBottom: 0 }}>
            <button type="button" className={roleFilter === "all" ? "on" : ""} onClick={() => setRoleFilter("all")}>
              All Orders ({orders.length})
            </button>
            <button type="button" className={roleFilter === "client" ? "on" : ""} onClick={() => setRoleFilter("client")}>
              🧑‍💼 Client Orders ({clientCount})
            </button>
            <button type="button" className={roleFilter === "student" ? "on" : ""} onClick={() => setRoleFilter("student")}>
              👨‍🎓 Student Orders ({studentCount})
            </button>
          </div>

          <input
            type="search"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search order #, customer, email, title…"
            style={{
              minWidth: 240,
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid var(--line)",
              background: "var(--card)",
              color: "var(--text)",
              fontSize: "0.84rem",
            }}
          />
        </div>

        <div className="card tablewrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Order Details</th>
                <th>Category</th>
                <th>Budget</th>
                <th>Timeline</th>
                <th>Date</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted">
                    {q ? `No orders matching "${searchQ.trim()}".` : "No orders found."}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => {
                  const role = o.userRole || "client";
                  const isStu = role === "student";
                  const msgCount = Array.isArray(o.messages) ? o.messages.length : 0;
                  const linkCount =
                    [o.liveUrl, o.previewUrl, o.figmaUrl, o.repoUrl, o.adminPanelUrl].filter(Boolean).length +
                    (Array.isArray(o.extraLinks) ? o.extraLinks.length : 0);
                  return (
                    <tr key={o.id}>
                      <td className="mono">{o.number}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <strong>{o.userName || (isStu ? "Student" : "Client")}</strong>
                          <span className={`pill ${isStu ? "s-active" : "s-pending"}`} style={{ fontSize: "0.7rem", padding: "1px 7px" }}>
                            {isStu ? "Student" : "Client"}
                          </span>
                        </div>
                        {o.userEmail && <div className="muted small">{o.userEmail}</div>}
                      </td>
                      <td>
                        <strong>{o.title}</strong>
                        {o.websiteType && <div className="muted small">{o.websiteType}</div>}
                        {o.notes && (
                          <div className="muted small" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {o.notes}
                          </div>
                        )}
                      </td>
                      <td>{o.category}</td>
                      <td className="num">{o.budget ? money(o.budget) : "—"}</td>
                      <td>{o.timeline || "—"}</td>
                      <td className="small muted">{fmt(o.date)}</td>
                      <td>
                        <select
                          value={o.status || "pending"}
                          disabled={updatingId === o.id}
                          onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="rejected">Rejected</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => setOpenOrderId(o.id)}
                          style={{ whiteSpace: "nowrap" }}
                        >
                          📄 Details{msgCount > 0 || linkCount > 0 ? ` (${msgCount}💬${linkCount > 0 ? ` · ${linkCount}🔗` : ""})` : ""}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {openOrder && (
          <OrderDetailsModal
            order={openOrder}
            me={me}
            onClose={() => setOpenOrderId("")}
            onUpdated={() => reload()}
          />
        )}
      </div>
    );
  }

  const pendingCourses = coursePurchases.filter((p) => (p.status || "pending") === "pending").length;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>{isStudent ? "Orders & Course Purchases" : "My Orders"}</h2>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            {isStudent
              ? "Track your course & batch orders, payment approvals, and mentorship or service requests."
              : "Place a new website or app order and track all your submitted orders."}
          </p>
        </div>
        {isStudent && (
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              reload();
              reloadCoursePurchases();
            }}
          >
            ↻ Refresh Orders
          </button>
        )}
      </div>

      {isStudent && (
        <section className="card" style={{ display: "grid", gap: 14 }} aria-label="Course & Batch Orders">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <h3 style={{ margin: 0 }}>🎓 Course &amp; Batch Orders ({coursePurchases.length})</h3>
              <p className="muted small" style={{ margin: "3px 0 0" }}>
                Courses you ordered with payment verification appear here with live approval status.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {pendingCourses > 0 && (
                <span className="pill s-pending">{pendingCourses} Pending Approval</span>
              )}
              {onOpenCourse && (
                <button type="button" className="btn ghost sm" onClick={() => onOpenCourse()}>
                  Browse Courses →
                </button>
              )}
            </div>
          </div>

          <div className="tablewrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Course / Batch</th>
                  <th>Payment &amp; TXN</th>
                  <th>Fee</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {coursePurchases.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="muted">
                      No course orders yet. Order a course from the Course section to track it here.
                    </td>
                  </tr>
                ) : (
                  coursePurchases.map((p) => {
                    const isBatch = p.courseType === "batch" || p.courseType === "live";
                    const st = p.status || "pending";
                    return (
                      <tr key={p.id}>
                        <td className="mono">{p.number}</td>
                        <td>
                          <strong>{p.courseTitle}</strong>
                          <div className="muted small">
                            {isBatch ? `📦 ${p.batchName || "Batch Program"}` : "🎬 Recorded Course"}
                            {p.track ? ` · ${p.track}` : ""}
                          </div>
                          {p.note && <div className="muted small">Note: {p.note}</div>}
                          {st === "rejected" && p.adminNote && (
                            <div className="small" style={{ color: "#f87171" }}>
                              Reason: {p.adminNote}
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{p.paymentMethod}</strong> · <span className="mono">{p.transactionId}</span>
                          {p.senderPhone && <div className="muted small">{p.senderPhone}</div>}
                        </td>
                        <td className="num">{money(p.amount)}</td>
                        <td>{fmt(p.date)}</td>
                        <td>
                          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                            <Pill value={st} />
                            {st === "approved" && onOpenCourse && (
                              <button
                                type="button"
                                className="btn ghost sm"
                                onClick={() => onOpenCourse(p.courseId)}
                              >
                                Open →
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <form className="card fgrid" onSubmit={submitOrder}>
        <div className="full" style={{ display: "grid", gap: 4 }}>
          <h3 style={{ margin: 0 }}>
            {isStudent ? "Place a mentorship or service order" : "🌐 Order a New Website / Web App"}
          </h3>
          {!isStudent && (
            <p className="muted small" style={{ margin: 0 }}>
              Fill in all your website requirements, pages, features, domain/hosting, and reference links so our team can start accurately.
            </p>
          )}
        </div>

        <div className="field">
          <label>{isStudent ? "Order title *" : "Project / Website Name *"}</label>
          <input
            name="title"
            placeholder={isStudent ? "e.g. React Portfolio Review" : "e.g. Modern E-commerce Fashion Store"}
            required
          />
        </div>
        <div className="field">
          <label>Category / Package</label>
          <select name="category" defaultValue={categories[0]}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {!isStudent && (
          <>
            <div className="field">
              <label>Website Type</label>
              <select name="websiteType" defaultValue={WEBSITE_TYPES[0]}>
                {WEBSITE_TYPES.map((wt) => (
                  <option key={wt} value={wt}>
                    {wt}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Business / Brand Name</label>
              <input name="businessName" placeholder="e.g. Bengal Craft Studio" />
            </div>
            <div className="field">
              <label>Brand Tagline / Short Intro</label>
              <input name="businessTagline" placeholder="e.g. Handcrafted furniture delivered nationwide" />
            </div>
            <div className="field">
              <label>Target Audience / Primary Goal</label>
              <input name="targetAudience" placeholder="e.g. Online sales, client leads, bookings" />
            </div>
            <div className="field">
              <label>Contact Phone / WhatsApp</label>
              <input name="contactPhone" defaultValue={me.phone || ""} placeholder="+880 1XXX-XXXXXX" />
            </div>
            <div className="field">
              <label>Business Email</label>
              <input name="contactEmail" type="email" defaultValue={me.email || ""} placeholder="info@yourbrand.com" />
            </div>
          </>
        )}

        <div className="field">
          <label>Budget (BDT ৳)</label>
          <input name="budget" type="number" min={0} placeholder={isStudent ? "1500" : "25000"} />
        </div>
        <div className="field">
          <label>Preferred Timeline</label>
          <input name="timeline" placeholder="e.g. 2 weeks / 1 month" />
        </div>

        {!isStudent && (
          <>
            <div className="field">
              <label>Target Launch Date</label>
              <input name="launchDate" type="date" />
            </div>
            <div className="field">
              <label>Estimated Number of Pages</label>
              <select name="pageCount" defaultValue="5 – 10 Pages">
                <option value="1 Page (Landing Page)">1 Page (Landing Page)</option>
                <option value="2 – 5 Pages">2 – 5 Pages</option>
                <option value="5 – 10 Pages">5 – 10 Pages</option>
                <option value="10 – 20 Pages">10 – 20 Pages</option>
                <option value="20+ Pages / Dynamic Portal">20+ Pages / Dynamic Portal</option>
              </select>
            </div>

            <div className="field">
              <label>Domain Status</label>
              <select name="domainStatus" defaultValue={DOMAIN_OPTIONS[0]}>
                {DOMAIN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Existing Domain / Current Website URL (optional)</label>
              <input name="existingDomain" placeholder="e.g. https://yourbrand.com or desired domain" />
            </div>

            <div className="field">
              <label>Hosting Status</label>
              <select name="hostingStatus" defaultValue={HOSTING_OPTIONS[0]}>
                {HOSTING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Design Style</label>
              <select name="designStyle" defaultValue={DESIGN_STYLES[0]}>
                {DESIGN_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Preferred Brand Colors</label>
              <input name="brandColors" placeholder="e.g. Royal Blue, Dark Navy & White" />
            </div>
            <div className="field">
              <label>Logo &amp; Content Readiness</label>
              <select name="contentReady" defaultValue={CONTENT_READY_OPTIONS[0]}>
                {CONTENT_READY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="field full">
              <label>📄 Required Pages (Click to select)</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                {WEBSITE_PAGES.map((pg) => {
                  const active = selectedPages.includes(pg);
                  return (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => toggleItem(selectedPages, setSelectedPages, pg)}
                      className={`btn sm ${active ? "" : "ghost"}`}
                      style={{ fontSize: "0.76rem", padding: "5px 11px" }}
                    >
                      {active ? "✓ " : "+ "}
                      {pg}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field full">
              <label>⚡ Required Features &amp; Integrations (Click to select)</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                {WEBSITE_FEATURES.map((ft) => {
                  const active = selectedFeatures.includes(ft);
                  return (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => toggleItem(selectedFeatures, setSelectedFeatures, ft)}
                      className={`btn sm ${active ? "ok" : "ghost"}`}
                      style={{ fontSize: "0.76rem", padding: "5px 11px" }}
                    >
                      {active ? "✓ " : "+ "}
                      {ft}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label>🌐 Reference / Inspiration Website Links</label>
              <textarea
                name="referenceLinks"
                rows={2}
                placeholder="Paste websites you like (one per line or comma-separated), e.g. https://apple.com"
              />
            </div>
            <div className="field">
              <label>📁 Logo / Content / Figma Google Drive Link (optional)</label>
              <input name="assetsLink" type="url" placeholder="https://drive.google.com/..." />
            </div>
          </>
        )}

        <div className="field full">
          <label>Detailed Requirements / Special Notes</label>
          <textarea
            name="notes"
            rows={3}
            placeholder={
              isStudent
                ? "Share key goals, links, or questions…"
                : "Describe any specific features, payment gateways, competitor notes, or special instructions…"
            }
          />
        </div>
        <div className="full">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? "Placing order…" : "Submit Order →"}
          </button>
        </div>
      </form>

      <div className="tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Title</th>
              <th>Category</th>
              <th>Budget</th>
              <th>Timeline</th>
              <th>Date</th>
              <th>Status</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="muted">No orders yet.</td>
              </tr>
            ) : (
              orders.map((o) => {
                const msgCount = Array.isArray(o.messages) ? o.messages.length : 0;
                const linkCount =
                  [o.liveUrl, o.previewUrl, o.figmaUrl, o.repoUrl, o.adminPanelUrl].filter(Boolean).length +
                  (Array.isArray(o.extraLinks) ? o.extraLinks.length : 0);
                return (
                  <tr key={o.id}>
                    <td className="mono">{o.number}</td>
                    <td>
                      <strong>{o.title}</strong>
                      {o.websiteType && <div className="muted small">{o.websiteType}</div>}
                      {o.notes && (
                        <div className="muted small" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {o.notes}
                        </div>
                      )}
                    </td>
                    <td>{o.category}</td>
                    <td className="num">{o.budget ? money(o.budget) : "—"}</td>
                    <td>{o.timeline || "—"}</td>
                    <td>{fmt(o.date)}</td>
                    <td><Pill value={o.status} /></td>
                    <td>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => setOpenOrderId(o.id)}
                        style={{ whiteSpace: "nowrap" }}
                      >
                        📄 Details{msgCount > 0 || linkCount > 0 ? ` (${msgCount}💬${linkCount > 0 ? ` · ${linkCount}🔗` : ""})` : ""}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {openOrder && (
        <OrderDetailsModal
          order={openOrder}
          me={me}
          onClose={() => setOpenOrderId("")}
          onUpdated={() => reload()}
        />
      )}
    </div>
  );
}

const POSITION_PRESETS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Web Designer",
  "UI Designer",
  "UX / UI Designer",
  "React Developer",
  "Next.js Developer",
  "MERN Stack Developer",
  "WordPress Developer",
  "Mobile App Developer",
  "Graphic Designer",
  "SEO Specialist",
  "QA & Testing Engineer",
  "DevOps Engineer",
];

const DEFAULT_STUDENT_SERVICES = [
  { title: "Web Design", desc: "Modern, responsive, and user-focused web interfaces tailored to product goals.", color: "#22d3ee", icon: "web" },
  { title: "Full Stack Development", desc: "Production apps built with React, TypeScript, Node.js, REST APIs, and databases.", color: "#34d399", icon: "code" },
  { title: "Responsive UI/UX", desc: "Pixel-clean experiences tested across mobile phones, tablets, and desktop screens.", color: "#a78bfa", icon: "mobile" },
];

const HEADER_MAX_WORDS = 25;
const HEADER_MAX_CHARS = 180;
const BIO_MAX_WORDS = 50;
const BIO_MAX_CHARS = 350;
const BIG_BIO_MAX_WORDS = 120;
const BIG_BIO_MAX_CHARS = 900;

function countWords(text: string): number {
  const trimmed = String(text || "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function clampWordsAndChars(text: string, maxWords: number, maxChars: number): string {
  let v = String(text || "").slice(0, maxChars);
  const matches = [...v.matchAll(/\S+/g)];
  if (matches.length > maxWords) {
    const cutoff = matches[maxWords].index ?? v.length;
    v = v.slice(0, cutoff).trimEnd();
  }
  return v;
}

function StudentPortfolioBuilder({
  me,
  onUpdateMe,
  reloadOverview,
  onBackToProfile,
}: {
  me: User;
  onUpdateMe: (u: User) => void;
  reloadOverview: () => void;
  onBackToProfile: () => void;
}) {
  const toSlug = (val: string) =>
    String(val || "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const splitParts = String(me.name || "").trim().split(/\s+/);
  const pg = me.page && typeof me.page === "object" ? me.page : {};

  const [profileSlug, setProfileSlug] = useState(() => me.profileSlug || me.username || toSlug(me.name) || "student");
  const [firstName, setFirstName] = useState(() => me.firstName || splitParts[0] || "");
  const [lastName, setLastName] = useState(() => me.lastName || (splitParts.length > 1 ? splitParts.slice(1).join(" ") : ""));
  const [tagline, setTagline] = useState(() =>
    clampWordsAndChars(String(pg.tagline ?? me.bio ?? ""), HEADER_MAX_WORDS, HEADER_MAX_CHARS)
  );
  const [bigBio, setBigBio] = useState(() =>
    clampWordsAndChars(String(pg.bigBio ?? me.bio ?? ""), BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS)
  );
  const [location, setLocation] = useState(() => String(pg.location ?? "Bangladesh"));
  const [position, setPosition] = useState(() => me.position || "Frontend Developer");
  const [experience, setExperience] = useState(() => me.experience || "1+ Years");
  const [cvUrl, setCvUrl] = useState(() => me.cvUrl || String(pg.cv ?? ""));
  const [photo, setPhoto] = useState(() => me.photo ?? "");
  const [whoPhoto, setWhoPhoto] = useState(() => String(pg.whoPhoto ?? me.photo ?? ""));

  const [showEmail, setShowEmail] = useState<boolean>(() =>
    pg.showEmail !== undefined ? Boolean(pg.showEmail) : true
  );
  const [showPhone, setShowPhone] = useState<boolean>(() =>
    pg.showPhone !== undefined ? Boolean(pg.showPhone) : true
  );
  const [customStats, setCustomStats] = useState<{ n: string; l: string }[]>(() => {
    const s = Array.isArray(pg.stats) ? pg.stats : [];
    return [0, 1, 2, 3].map((i) => ({ n: String(s[i]?.n ?? ""), l: String(s[i]?.l ?? "") }));
  });

  const [techLevels, setTechLevels] = useState<{ name: string; level: number; category: string }[]>(() =>
    Array.isArray(pg.levels) ? pg.levels : []
  );
  const [servicesList, setServicesList] = useState<{ title: string; desc: string; color: string; icon: string }[]>(() =>
    Array.isArray(pg.services) ? pg.services : []
  );
  const [experiencesList, setExperiencesList] = useState(() =>
    Array.isArray(me.experiences) ? me.experiences : []
  );
  const [projectsList, setProjectsList] = useState(() =>
    Array.isArray(me.projects) ? me.projects : []
  );
  const [educationList, setEducationList] = useState(() =>
    Array.isArray(me.education) ? me.education : []
  );
  const [certificatesList, setCertificatesList] = useState(() =>
    Array.isArray(me.certificates) ? me.certificates : []
  );

  // Contact & Social Links
  const sc = me.social ?? {};
  const [linkedin, setLinkedin] = useState(() => sc.linkedin ?? "");
  const [facebook, setFacebook] = useState(() => sc.facebook ?? "");
  const [xUrl, setXUrl] = useState(() => sc.x ?? sc.twitter ?? "");
  const [instagram, setInstagram] = useState(() => sc.instagram ?? "");
  const [whatsapp, setWhatsapp] = useState(() => me.whatsapp ?? "");
  const [telegram, setTelegram] = useState(() => sc.telegram ?? "");
  const [github, setGithub] = useState(() => sc.github ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(() => me.portfolio ?? "");

  const [savingDraft, setSavingDraft] = useState(false);
  const [applying, setApplying] = useState(false);
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState(() => me.profileSlug || me.username || toSlug(me.name) || "student");
  const [savingSlug, setSavingSlug] = useState(false);

  const profilePicRef = useRef<HTMLInputElement | null>(null);
  const bioPicRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const p = me.page && typeof me.page === "object" ? me.page : {};
    const parts = String(me.name || "").trim().split(/\s+/);
    const soc = me.social ?? {};
    const nextSlug = me.profileSlug || me.username || toSlug(me.name) || "student";
    setProfileSlug(nextSlug);
    setSlugDraft(nextSlug);
    setFirstName(me.firstName || parts[0] || "");
    setLastName(me.lastName || (parts.length > 1 ? parts.slice(1).join(" ") : ""));
    setTagline(clampWordsAndChars(String(p.tagline ?? me.bio ?? ""), HEADER_MAX_WORDS, HEADER_MAX_CHARS));
    setBigBio(clampWordsAndChars(String(p.bigBio ?? me.bio ?? ""), BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS));
    setLocation(String(p.location ?? "Bangladesh"));
    setPosition(me.position || "Frontend Developer");
    setExperience(me.experience || "1+ Years");
    setCvUrl(me.cvUrl || String(p.cv ?? ""));
    setPhoto(me.photo ?? "");
    setWhoPhoto(String(p.whoPhoto ?? me.photo ?? ""));
    setShowEmail(p.showEmail !== undefined ? Boolean(p.showEmail) : true);
    setShowPhone(p.showPhone !== undefined ? Boolean(p.showPhone) : true);
    const s = Array.isArray(p.stats) ? p.stats : [];
    setCustomStats([0, 1, 2, 3].map((i) => ({ n: String(s[i]?.n ?? ""), l: String(s[i]?.l ?? "") })));
    setTechLevels(Array.isArray(p.levels) ? p.levels : []);
    setServicesList(Array.isArray(p.services) ? p.services : []);
    setExperiencesList(Array.isArray(me.experiences) ? me.experiences : []);
    setProjectsList(Array.isArray(me.projects) ? me.projects : []);
    setEducationList(Array.isArray(me.education) ? me.education : []);
    setCertificatesList(Array.isArray(me.certificates) ? me.certificates : []);
    setLinkedin(soc.linkedin ?? "");
    setFacebook(soc.facebook ?? "");
    setXUrl(soc.x ?? soc.twitter ?? "");
    setInstagram(soc.instagram ?? "");
    setWhatsapp(me.whatsapp ?? "");
    setTelegram(soc.telegram ?? "");
    setGithub(soc.github ?? "");
    setPortfolioUrl(me.portfolio ?? "");
  }, [me]);

  const uploadImg = async (e: ChangeEvent<HTMLInputElement>, onDone: (val: string) => void, max = 640) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      onDone(await resize(f, max));
    } catch {
      // ignore
    }
  };

  const buildPayload = () => {
    const cleanSlug = toSlug(profileSlug || `${firstName}-${lastName}` || me.username || me.name || "student");
    const fullName = `${firstName} ${lastName}`.trim() || me.name;
    const safeTagline = clampWordsAndChars(tagline.trim(), HEADER_MAX_WORDS, HEADER_MAX_CHARS);
    const safeBigBio = clampWordsAndChars(bigBio.trim(), BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS);
    const derivedSkills = techLevels.map((lv) => lv.name.trim()).filter(Boolean).slice(0, 24);
    return {
      profileSlug: cleanSlug,
      name: fullName,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      position: position.trim() || "Frontend Developer",
      experience: experience.trim(),
      cvUrl: cvUrl.trim(),
      whatsapp: whatsapp.trim(),
      portfolio: portfolioUrl.trim() || github.trim(),
      bio: safeTagline || clampWordsAndChars(safeBigBio, BIO_MAX_WORDS, BIO_MAX_CHARS),
      photo,
      skills: derivedSkills,
      social: {
        linkedin: linkedin.trim(),
        facebook: facebook.trim(),
        x: xUrl.trim(),
        instagram: instagram.trim(),
        github: github.trim(),
        telegram: telegram.trim(),
      },
      experiences: experiencesList,
      projects: projectsList,
      education: educationList,
      certificates: certificatesList,
      page: {
        tagline: safeTagline,
        bigBio: safeBigBio,
        location: location.trim(),
        cv: cvUrl.trim(),
        whoPhoto,
        showEmail,
        showPhone,
        stats: customStats.filter((st) => st.n.trim() || st.l.trim()),
        levels: techLevels,
        services: servicesList,
      },
    };
  };

  const saveDraft = async () => {
    setSavingDraft(true);
    try {
      const updated = await api<User>("/profile", "PUT", buildPayload());
      onUpdateMe(updated);
      emitAuthChange();
      reloadOverview();
      ok("Portfolio changes saved ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingDraft(false);
    }
  };

  const applyForPublicProfile = async () => {
    setApplying(true);
    try {
      const res = await api<{ ok: boolean; user: User }>("/student/public-profile-apply", "POST", buildPayload());
      if (res?.user) onUpdateMe(res.user);
      emitAuthChange();
      reloadOverview();
      ok(
        res?.user?.publicProfileStatus === "approved"
          ? "Live public portfolio updated ✔"
          : "Public profile request sent to Admin! ✔"
      );
    } catch (e2) {
      err(e2);
    } finally {
      setApplying(false);
    }
  };

  const saveCustomSlug = async () => {
    const nextSlug = toSlug(slugDraft || `${firstName}-${lastName}` || me.username || me.name || "student");
    if (!nextSlug) {
      err(new Error("Please enter a valid profile URL slug."));
      return;
    }
    setSavingSlug(true);
    try {
      const updated = await api<User>("/profile", "PUT", { ...buildPayload(), profileSlug: nextSlug });
      setProfileSlug(updated.profileSlug || nextSlug);
      setSlugDraft(updated.profileSlug || nextSlug);
      onUpdateMe(updated);
      emitAuthChange();
      reloadOverview();
      setEditingSlug(false);
      ok("Profile URL updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingSlug(false);
    }
  };

  const pubStatus = String(me.publicProfileStatus || "none");
  const cleanSlug = toSlug(profileSlug || me.username || me.name || "student");
  const publicUrl = `${window.location.origin}/profile/${cleanSlug}`;
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const appliedAtMs = Date.parse(String(me.publicProfileAppliedAt || me.publicProfileRequestedAt || ""));
  const withinCooldown = Number.isFinite(appliedAtMs) && Date.now() - appliedAtMs < THIRTY_DAYS_MS;
  const applyCooldownActive =
    pubStatus !== "approved" &&
    pubStatus !== "rejected" &&
    (pubStatus === "pending" ? (!Number.isFinite(appliedAtMs) || withinCooldown) : withinCooldown);
  const profileHiddenBySettings = me.studentSettings?.publicProfileVisible === false;

  return (
    <div className="port-builder-page">
      {/* Subtle Top Action Strip: Back + Save Draft */}
      <div className="port-topbar-row">
        <button type="button" className="btn ghost sm" onClick={onBackToProfile}>
          ← Back to Profile Information
        </button>
        <div className="port-top-actions">
          <button type="button" className="btn ghost sm" disabled={savingDraft} onClick={saveDraft}>
            💾 {savingDraft ? "Saving..." : "Save Draft"}
          </button>
        </div>
      </div>

      {/* 0A. Student Profile Hero Banner (Matches Design Mockup) */}
      <section className="prof-hero port-hero" aria-label="Student Profile portfolio header">
        <div className="prof-hero-left">
          <div className="prof-hero-av-wrap">
            <div className="prof-hero-av">
              <Avatar user={{ name: `${firstName} ${lastName}`.trim() || me.name, photo }} size={86} />
            </div>
            <button
              type="button"
              className="prof-hero-cam"
              onClick={() => profilePicRef.current?.click()}
              title="Change profile photo"
              aria-label="Change profile photo"
            >
              📷
            </button>
          </div>

          <div className="prof-hero-copy">
            <div className="port-hero-active-pill">
              <span className="port-hero-active-dot" aria-hidden="true" />
              Active
            </div>
            <h2>Your Student Profile 🎓</h2>
            <p>Manage your profile, view your portfolio and keep your information up to date.</p>
          </div>
        </div>

        <div className="prof-hero-right" aria-hidden="true">
          <span className="prof-hero-quote">
            Dream Big,
            <br />
            Learn More...
          </span>
          <svg className="prof-hero-scene" viewBox="0 0 180 110" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(8, 22)">
              <rect x="12" y="0" width="96" height="62" rx="7" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2" />
              <rect x="18" y="6" width="84" height="50" rx="4" fill="#1d4ed8" />
              <text x="60" y="37" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800" fontFamily="monospace">&lt;/&gt;</text>
              <rect x="0" y="62" width="120" height="9" rx="4.5" fill="#e2e8f0" />
            </g>
            <g transform="translate(128, 36)">
              <path d="M18 32C12 20 8 10 14 2C20 10 22 22 20 32Z" fill="#22c55e" />
              <path d="M20 32C20 20 26 8 32 4C32 14 27 24 22 32Z" fill="#16a34a" />
              <path d="M16 32C8 24 2 18 4 12C10 15 15 24 18 32Z" fill="#4ade80" />
              <rect x="7" y="32" width="26" height="26" rx="4" fill="#f8fafc" />
              <rect x="5" y="30" width="30" height="5" rx="2.5" fill="#e2e8f0" />
            </g>
          </svg>
        </div>
      </section>

      {/* 0B. SINGLE COMBINED PUBLIC PROFILE STATUS & EDITABLE URL CARD */}
      <section className={`port-apply-banner is-${pubStatus}`}>
        <div className="port-apply-left">
          <div className="port-apply-confetti" aria-hidden="true">🎉</div>
          <div className="port-apply-copy">
            <div className="port-apply-title-row">
              <span className={`port-status-circle is-${pubStatus}`} aria-hidden="true">
                {pubStatus === "approved" ? "✓" : pubStatus === "pending" ? "⏳" : pubStatus === "rejected" ? "!" : "✨"}
              </span>
              <h2>
                {pubStatus === "approved"
                  ? profileHiddenBySettings
                    ? "Public Profile Approved (Currently Hidden)"
                    : "Public Profile Approved & Live"
                  : pubStatus === "pending"
                    ? "Waiting for Admin Approval"
                    : pubStatus === "rejected"
                      ? "Needs Revision — Re-apply"
                      : "Apply for Public Profile"}
              </h2>
            </div>

            {editingSlug ? (
              <div className="port-url-inline-editor">
                <div className="prof-url-input-bar port-url-bar-flex">
                  <span className="prof-url-prefix" title={`${window.location.origin}/profile/`}>
                    {window.location.origin}/profile/
                  </span>
                  <input
                    autoFocus
                    value={slugDraft}
                    onChange={(e) => setSlugDraft(toSlug(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveCustomSlug();
                      } else if (e.key === "Escape") {
                        setEditingSlug(false);
                        setSlugDraft(cleanSlug);
                      }
                    }}
                    placeholder="your-name"
                    aria-label="Edit custom profile URL slug"
                  />
                </div>
                <div className="port-url-edit-actions">
                  <button
                    type="button"
                    className="port-ok-btn"
                    disabled={savingSlug}
                    onClick={saveCustomSlug}
                  >
                    {savingSlug ? "Saving..." : "✓ OK"}
                  </button>
                  <button
                    type="button"
                    className="port-cancel-btn"
                    disabled={savingSlug}
                    onClick={() => {
                      setEditingSlug(false);
                      setSlugDraft(cleanSlug);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="port-url-display-row">
                <div className="port-url-preview-chip" title={publicUrl}>
                  <span aria-hidden="true">🔗</span>
                  <span className="port-url-preview-text">{publicUrl}</span>
                </div>
                <button
                  type="button"
                  className="port-edit-slug-btn"
                  onClick={() => {
                    setSlugDraft(cleanSlug);
                    setEditingSlug(true);
                  }}
                >
                  ✏️ Edit URL
                </button>
              </div>
            )}

            {pubStatus !== "approved" ? (
              <p>
                {pubStatus === "pending"
                  ? "Admin has received your request. Once approved, your live portfolio link will open publicly."
                  : pubStatus === "rejected"
                    ? me.publicProfileNote || "Admin requested updates before publishing. Edit your details below and re-apply."
                    : "Complete your portfolio below and click Apply for Public Profile to submit to Admin."}
              </p>
            ) : profileHiddenBySettings ? (
              <p>Your public profile is currently turned OFF in Settings. Turn it ON in Settings whenever you want visitors to view it.</p>
            ) : null}
          </div>
        </div>

        <div className="port-apply-cta-col">
          {pubStatus === "approved" ? (
            <>
              <a
                href={`#/profile/${cleanSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="port-apply-btn is-live"
              >
                👁 View Public Profile ↗
              </a>
              <button
                type="button"
                className="port-copy-outline-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(publicUrl).catch(() => {});
                  toastOk("Public Profile URL copied!");
                }}
              >
                ❐ Copy Public URL
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`port-apply-btn${applyCooldownActive ? " is-locked" : ""}`}
                disabled={applying || applyCooldownActive}
                onClick={applyForPublicProfile}
              >
                {applying
                  ? "Submitting..."
                  : applyCooldownActive
                    ? "⏳ Application Under Review"
                    : pubStatus === "rejected"
                      ? "🚀 Re-apply for Public Profile"
                      : "🚀 Apply for Public Profile"}
              </button>
              <button
                type="button"
                className="port-copy-outline-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(publicUrl).catch(() => {});
                  toastOk("Public Profile URL copied!");
                }}
              >
                ❐ Copy Public URL
              </button>
            </>
          )}
        </div>
      </section>

      {/* 2. Photos, Name, Header, CV, Location, Experience, Position & Big Bio */}
      <section className="card prof-section-box port-identity-card">
        <div className="port-sec-title-wrap">
          <span className="port-sec-icon-badge" aria-hidden="true">🖼️</span>
          <div>
            <h4>Identity, Header, Photos &amp; Position</h4>
            <span>Configure your Hero banner, portrait, Origin Story photo, and role</span>
          </div>
        </div>

        {/* Profile Pic + Bio Pic */}
        <div className="port-photos-grid">
          <div className="port-photo-card">
            <input
              ref={profilePicRef}
              type="file"
              accept="image/*"
              className="prof-sr-file"
              onChange={(e) => uploadImg(e, setPhoto, 480)}
            />
            <div className="port-photo-av-wrap">
              <div className="port-photo-preview">
                <Avatar user={{ name: `${firstName} ${lastName}`.trim() || me.name, photo }} size={68} />
              </div>
              <button
                type="button"
                className="port-photo-cam-mini"
                onClick={() => profilePicRef.current?.click()}
                aria-label="Upload profile pic"
              >
                📷
              </button>
            </div>
            <div className="port-photo-meta">
              <strong>Profile Pic (Hero Orbit)</strong>
              <div className="port-photo-controls">
                <button type="button" className="port-upload-blue-btn" onClick={() => profilePicRef.current?.click()}>
                  ⬆ Upload Profile Pic
                </button>
                <input
                  className="port-photo-url-in"
                  value={photo.startsWith("data:") ? "" : photo}
                  onChange={(e) => setPhoto(e.target.value)}
                  placeholder="Or paste image URL…"
                />
              </div>
            </div>
          </div>

          <div className="port-photo-card">
            <input
              ref={bioPicRef}
              type="file"
              accept="image/*"
              className="prof-sr-file"
              onChange={(e) => uploadImg(e, setWhoPhoto, 720)}
            />
            <div className="port-photo-av-wrap">
              <div className="port-photo-preview">
                <Avatar user={{ name: `${firstName} ${lastName}`.trim() || me.name, photo: whoPhoto || photo }} size={68} />
              </div>
              <button
                type="button"
                className="port-photo-cam-mini"
                onClick={() => bioPicRef.current?.click()}
                aria-label="Upload bio pic"
              >
                📷
              </button>
            </div>
            <div className="port-photo-meta">
              <strong>Bio Pic (Origin Story Section)</strong>
              <div className="port-photo-controls">
                <button type="button" className="port-upload-blue-btn" onClick={() => bioPicRef.current?.click()}>
                  ⬆ Upload Bio Pic
                </button>
                <input
                  className="port-photo-url-in"
                  value={whoPhoto.startsWith("data:") ? "" : whoPhoto}
                  onChange={(e) => setWhoPhoto(e.target.value)}
                  placeholder="Or paste bio photo URL…"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="prof-grid">
          <div className="prof-row-field">
            <label>First Name</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">👤</span>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
            </div>
          </div>

          <div className="prof-row-field">
            <label>Last Name</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">👤</span>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" />
            </div>
          </div>

          <div className="prof-row-field">
            <div className="prof-label-row">
              <label>Header / Hero Tagline (max {HEADER_MAX_WORDS} words)</label>
              <span
                className={`prof-word-counter ${
                  countWords(tagline) >= HEADER_MAX_WORDS || tagline.length >= HEADER_MAX_CHARS
                    ? "full"
                    : countWords(tagline) >= HEADER_MAX_WORDS - 4
                      ? "near"
                      : ""
                }`}
              >
                {countWords(tagline)}/{HEADER_MAX_WORDS} words · {tagline.length}/{HEADER_MAX_CHARS}
              </span>
            </div>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">✨</span>
              <input
                maxLength={HEADER_MAX_CHARS}
                value={tagline}
                onChange={(e) => setTagline(clampWordsAndChars(e.target.value, HEADER_MAX_WORDS, HEADER_MAX_CHARS))}
                placeholder="e.g. Crafting fast, scalable web apps with React & Node.js"
              />
            </div>
          </div>

          <div className="prof-row-field">
            <label>CV / Resume Link</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">📄</span>
              <input value={cvUrl} onChange={(e) => setCvUrl(e.target.value)} placeholder="https://drive.google.com/..." />
            </div>
          </div>

          <div className="prof-row-field">
            <label>Location</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">📍</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Dhaka, Bangladesh" />
            </div>
          </div>

          <div className="prof-row-field">
            <label>Experience Year</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">⏱</span>
              <input value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="e.g. 2+ Years" />
            </div>
          </div>
        </div>

        {/* Position Picker */}
        <div className="port-position-box">
          <div className="prof-row-field">
            <label>Position / Role Title</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">💻</span>
              <input
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="e.g. Full Stack Developer, UI/UX Designer..."
              />
            </div>
          </div>
          <div className="prof-skill-picker">
            {POSITION_PRESETS.map((pos) => (
              <button
                key={pos}
                type="button"
                className={`prof-skill-opt ${position.toLowerCase() === pos.toLowerCase() ? "on" : ""}`}
                onClick={() => setPosition(pos)}
              >
                <span>{position.toLowerCase() === pos.toLowerCase() ? "✓" : "•"}</span> {pos}
              </button>
            ))}
          </div>
        </div>

        {/* Big Bio */}
        <div className="prof-bio-field">
          <div className="prof-label-row">
            <label>Big Bio / Origin Story (max {BIG_BIO_MAX_WORDS} words)</label>
            <span
              className={`prof-word-counter ${
                countWords(bigBio) >= BIG_BIO_MAX_WORDS || bigBio.length >= BIG_BIO_MAX_CHARS
                  ? "full"
                  : countWords(bigBio) >= BIG_BIO_MAX_WORDS - 15
                    ? "near"
                    : ""
              }`}
            >
              {countWords(bigBio)}/{BIG_BIO_MAX_WORDS} words · {bigBio.length}/{BIG_BIO_MAX_CHARS}
            </span>
          </div>
          <div className="prof-textarea-wrap">
            <span className="prof-in-ic">📝</span>
            <textarea
              rows={4}
              maxLength={BIG_BIO_MAX_CHARS}
              value={bigBio}
              onChange={(e) => setBigBio(clampWordsAndChars(e.target.value, BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS))}
              placeholder="Write your detailed developer story, expertise, mission, and background…"
            />
          </div>
        </div>

        {/* Optional Hero Stats + Contact Visibility */}
        <div className="port-stats-privacy-box">
          <div style={{ display: "grid", gap: 8 }}>
            <label className="small" style={{ fontWeight: 700 }}>
              Optional Hero Stats (up to 4 — leave blank to auto-calculate)
            </label>
            <div className="prof-repeat-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              {customStats.map((st, idx) => (
                <div key={idx} className="prof-repeat-card" style={{ padding: 10, display: "grid", gap: 6 }}>
                  <input
                    value={st.n}
                    onChange={(e) =>
                      setCustomStats((prev) => prev.map((x, i) => (i === idx ? { ...x, n: e.target.value } : x)))
                    }
                    placeholder={`Stat #${idx + 1} Value (e.g. 12+)`}
                  />
                  <input
                    value={st.l}
                    onChange={(e) =>
                      setCustomStats((prev) => prev.map((x, i) => (i === idx ? { ...x, l: e.target.value } : x)))
                    }
                    placeholder={`Label (e.g. Projects)`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, paddingTop: 4 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={showEmail} onChange={(e) => setShowEmail(e.target.checked)} />
              <span>Show my email on the public page</span>
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={showPhone} onChange={(e) => setShowPhone(e.target.checked)} />
              <span>Show my phone &amp; WhatsApp on the public page</span>
            </label>
          </div>
        </div>
      </section>

      {/* 3. Technical Skills (Proficiency Percentages) */}
      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>⚡ Technical Skills &amp; Proficiency ({techLevels.length})</h4>
            <span>Shown as interactive categorized skill cards with progress bars</span>
          </div>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() =>
              setTechLevels((prev) => [...prev, { name: "", level: 88, category: "Frontend" }])
            }
          >
            + Add Technical Skill
          </button>
        </div>

        {techLevels.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No technical skills added yet. Click &ldquo;+ Add Technical Skill&rdquo; to add your skills &amp; percentages.
          </p>
        ) : (
          <div className="prof-repeat-list">
            {techLevels.map((lv, idx) => (
              <div key={idx} className="prof-repeat-card">
                <div className="prof-repeat-top">
                  <strong>Technical Skill #{idx + 1}</strong>
                  <button
                    type="button"
                    className="prof-del-btn"
                    onClick={() => setTechLevels((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
                <div className="prof-repeat-grid" style={{ gridTemplateColumns: "1fr 180px 140px" }}>
                  <input
                    placeholder="Skill Name (e.g. React, Figma, Node.js)"
                    value={lv.name}
                    onChange={(e) =>
                      setTechLevels((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                      )
                    }
                  />
                  <select
                    value={lv.category || "Frontend"}
                    onChange={(e) =>
                      setTechLevels((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, category: e.target.value } : x))
                      )
                    }
                  >
                    <option value="Frontend">Frontend</option>
                    <option value="Backend & Database">Backend &amp; Database</option>
                    <option value="Tools & Workflow">Tools &amp; Workflow</option>
                  </select>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={lv.level}
                    onChange={(e) =>
                      setTechLevels((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, level: Number(e.target.value || 80) } : x))
                      )
                    }
                    placeholder="%"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. My Services */}
      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>🛠️ My Services ({servicesList.length})</h4>
            <span>Highlight the client services you offer on your public portfolio</span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {servicesList.length === 0 && (
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setServicesList(DEFAULT_STUDENT_SERVICES)}
              >
                ✨ Load Sample Services
              </button>
            )}
            <button
              type="button"
              className="btn ghost sm"
              onClick={() =>
                setServicesList((prev) => [
                  ...prev,
                  { title: "", desc: "", color: "#22d3ee", icon: "code" },
                ])
              }
            >
              + Add Service
            </button>
          </div>
        </div>

        {servicesList.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            Default role services will show automatically, or add your own custom services.
          </p>
        ) : (
          <div className="prof-repeat-list">
            {servicesList.map((sv, idx) => (
              <div key={idx} className="prof-repeat-card">
                <div className="prof-repeat-top">
                  <strong>Service #{idx + 1}</strong>
                  <button
                    type="button"
                    className="prof-del-btn"
                    onClick={() => setServicesList((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
                <div className="prof-repeat-grid">
                  <input
                    placeholder="Service Title (e.g. UI/UX Web Design)"
                    value={sv.title}
                    onChange={(e) =>
                      setServicesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                  />
                  <select
                    value={sv.icon || "code"}
                    onChange={(e) =>
                      setServicesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, icon: e.target.value } : x))
                      )
                    }
                  >
                    <option value="web">🌐 Web / Globe Icon</option>
                    <option value="code">💻 Code Icon</option>
                    <option value="mobile">📱 Responsive / Mobile Icon</option>
                    <option value="layers">🎨 UI / Layers Icon</option>
                    <option value="search">🔍 SEO / Search Icon</option>
                    <option value="chart">📊 Analytics / Chart Icon</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Brief description of what you deliver in this service…"
                  value={sv.desc}
                  onChange={(e) =>
                    setServicesList((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x))
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Featured Projects */}
      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>🚀 Featured Projects ({projectsList.length})</h4>
            <span>Each project opens with a full showcase page on your public profile</span>
          </div>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() =>
              setProjectsList((prev) => [
                ...prev,
                {
                  id: `prj_${Date.now()}`,
                  title: "",
                  headline: "",
                  tech: "",
                  image: "",
                  liveUrl: "",
                  repoUrl: "",
                  role: "",
                  timeline: "",
                  summary: "",
                },
              ])
            }
          >
            + Add Project
          </button>
        </div>

        {projectsList.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No featured projects added yet. Click &ldquo;+ Add Project&rdquo; to showcase your work.
          </p>
        ) : (
          <div className="prof-repeat-list">
            {projectsList.map((prj, idx) => (
              <div key={prj.id || idx} className="prof-repeat-card">
                <div className="prof-repeat-top">
                  <strong>Project #{idx + 1}</strong>
                  <button
                    type="button"
                    className="prof-del-btn"
                    onClick={() => setProjectsList((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
                <div className="prof-repeat-grid">
                  <input
                    placeholder="Project Title"
                    value={prj.title}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Headline (short catchy summary)"
                    value={prj.headline || ""}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, headline: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Tech Stack (e.g. React, TypeScript, Node.js)"
                    value={prj.tech}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, tech: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Your Role (e.g. Lead Developer)"
                    value={prj.role || ""}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Timeline (e.g. 4 weeks)"
                    value={prj.timeline || ""}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, timeline: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Live Demo URL (https://...)"
                    value={prj.liveUrl || ""}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, liveUrl: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="GitHub Repo URL (https://...)"
                    value={prj.repoUrl || ""}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, repoUrl: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Cover Image URL (or paste link)"
                    value={prj.image && !prj.image.startsWith("data:") ? prj.image : ""}
                    onChange={(e) =>
                      setProjectsList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, image: e.target.value } : x))
                      )
                    }
                  />
                  <label className="btn ghost sm" style={{ justifyContent: "center", cursor: "pointer" }}>
                    🖼️ Upload Cover
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) =>
                        uploadImg(e, (url) =>
                          setProjectsList((prev) => prev.map((x, i) => (i === idx ? { ...x, image: url } : x)))
                        )
                      }
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  placeholder="Detailed case study description…"
                  value={prj.summary || ""}
                  onChange={(e) =>
                    setProjectsList((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x))
                    )
                  }
                />
                <textarea
                  rows={3}
                  placeholder="Key Features (one per line)…"
                  value={(Array.isArray(prj.features) ? prj.features : []).join("\n")}
                  onChange={(e) =>
                    setProjectsList((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? {
                              ...x,
                              features: e.target.value
                                .split("\n")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }
                          : x
                      )
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. Job Experience & Education */}
      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>💼 Job Experience ({experiencesList.length})</h4>
            <span>Displayed in your alternating Experience &amp; Education timeline</span>
          </div>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() =>
              setExperiencesList((prev) => [
                ...prev,
                { id: `exp_${Date.now()}`, role: "", company: "", period: "", location: "", summary: "" },
              ])
            }
          >
            + Add Experience
          </button>
        </div>

        {experiencesList.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No job experience added yet.
          </p>
        ) : (
          <div className="prof-repeat-list">
            {experiencesList.map((exp, idx) => (
              <div key={exp.id || idx} className="prof-repeat-card">
                <div className="prof-repeat-top">
                  <strong>Experience #{idx + 1}</strong>
                  <button
                    type="button"
                    className="prof-del-btn"
                    onClick={() => setExperiencesList((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
                <div className="prof-repeat-grid">
                  <input
                    placeholder="Role / Position"
                    value={exp.role}
                    onChange={(e) =>
                      setExperiencesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Company / Studio"
                    value={exp.company}
                    onChange={(e) =>
                      setExperiencesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Period (e.g. 2024 – Present)"
                    value={exp.period}
                    onChange={(e) =>
                      setExperiencesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, period: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Location / Remote"
                    value={exp.location || ""}
                    onChange={(e) =>
                      setExperiencesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, location: e.target.value } : x))
                      )
                    }
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Key responsibilities & impact…"
                  value={exp.summary || ""}
                  onChange={(e) =>
                    setExperiencesList((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x))
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>🎓 Education ({educationList.length})</h4>
            <span>Degrees, diplomas, or bootcamps completed</span>
          </div>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() =>
              setEducationList((prev) => [
                ...prev,
                { id: `edu_${Date.now()}`, degree: "", institution: "", period: "", grade: "" },
              ])
            }
          >
            + Add Education
          </button>
        </div>

        {educationList.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No education entries added yet.
          </p>
        ) : (
          <div className="prof-repeat-list">
            {educationList.map((ed, idx) => (
              <div key={ed.id || idx} className="prof-repeat-card">
                <div className="prof-repeat-top">
                  <strong>Education #{idx + 1}</strong>
                  <button
                    type="button"
                    className="prof-del-btn"
                    onClick={() => setEducationList((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
                <div className="prof-repeat-grid">
                  <input
                    placeholder="Degree / Program (e.g. B.Sc. in CSE)"
                    value={ed.degree}
                    onChange={(e) =>
                      setEducationList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Institution / University"
                    value={ed.institution}
                    onChange={(e) =>
                      setEducationList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Year / Period (e.g. 2021 – 2025)"
                    value={ed.period}
                    onChange={(e) =>
                      setEducationList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, period: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Grade / GPA / Focus"
                    value={ed.grade || ""}
                    onChange={(e) =>
                      setEducationList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, grade: e.target.value } : x))
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 8. Certificates */}
      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>🏅 Certificates ({certificatesList.length})</h4>
            <span>Verified course certificates &amp; credentials</span>
          </div>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() =>
              setCertificatesList((prev) => [
                ...prev,
                { id: `crt_${Date.now()}`, title: "", issuer: "", year: "", credentialUrl: "", image: "" },
              ])
            }
          >
            + Add Certificate
          </button>
        </div>

        {certificatesList.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            No certificates added yet.
          </p>
        ) : (
          <div className="prof-repeat-list">
            {certificatesList.map((cert, idx) => (
              <div key={cert.id || idx} className="prof-repeat-card">
                <div className="prof-repeat-top">
                  <strong>Certificate #{idx + 1}</strong>
                  <button
                    type="button"
                    className="prof-del-btn"
                    onClick={() => setCertificatesList((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
                <div className="prof-repeat-grid">
                  <input
                    placeholder="Certificate Title"
                    value={cert.title}
                    onChange={(e) =>
                      setCertificatesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Issuing Organization"
                    value={cert.issuer}
                    onChange={(e) =>
                      setCertificatesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, issuer: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Issue Date / Year (e.g. 2025)"
                    value={cert.year}
                    onChange={(e) =>
                      setCertificatesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Credential Verify URL (https://...)"
                    value={cert.credentialUrl || ""}
                    onChange={(e) =>
                      setCertificatesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, credentialUrl: e.target.value } : x))
                      )
                    }
                  />
                  <input
                    placeholder="Certificate Image URL (optional)"
                    value={cert.image && !cert.image.startsWith("data:") ? cert.image : ""}
                    onChange={(e) =>
                      setCertificatesList((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, image: e.target.value } : x))
                      )
                    }
                  />
                  <label className="btn ghost sm" style={{ justifyContent: "center", cursor: "pointer" }}>
                    🖼️ Upload Cert Image
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) =>
                        uploadImg(e, (url) =>
                          setCertificatesList((prev) => prev.map((x, i) => (i === idx ? { ...x, image: url } : x)))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 9. Contact & Social Links */}
      <section className="card prof-section-box">
        <div className="prof-sec-head">
          <div>
            <h4>📬 Contact &amp; Social Profiles</h4>
            <span>LinkedIn, Facebook, X, Instagram, WhatsApp, Telegram, GitHub &amp; Portfolio URL</span>
          </div>
        </div>
        <div className="prof-grid">
          <div className="prof-row-field">
            <label>LinkedIn URL</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">in</span>
              <input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>
          </div>
          <div className="prof-row-field">
            <label>Facebook URL</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">f</span>
              <input value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/..." />
            </div>
          </div>
          <div className="prof-row-field">
            <label>X (Twitter) URL</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">𝕏</span>
              <input value={xUrl} onChange={(e) => setXUrl(e.target.value)} placeholder="https://x.com/..." />
            </div>
          </div>
          <div className="prof-row-field">
            <label>Instagram URL</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">📸</span>
              <input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/..." />
            </div>
          </div>
          <div className="prof-row-field">
            <label>WhatsApp Number</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">💬</span>
              <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+880 1XXX-XXXXXX" />
            </div>
          </div>
          <div className="prof-row-field">
            <label>Telegram (Username or URL)</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">✈️</span>
              <input value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="https://t.me/username or @username" />
            </div>
          </div>
          <div className="prof-row-field">
            <label>GitHub URL</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">💻</span>
              <input value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/..." />
            </div>
          </div>
          <div className="prof-row-field">
            <label>Portfolio Website URL</label>
            <div className="prof-input-wrap">
              <span className="prof-in-ic">🌐</span>
              <input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://yourportfolio.com" />
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Save & Apply Actions */}
      <div className="port-bottom-actions">
        <button type="button" className="btn ghost" disabled={savingDraft} onClick={saveDraft}>
          💾 {savingDraft ? "Saving..." : pubStatus === "approved" ? "Save Portfolio Changes" : "Save Portfolio Draft"}
        </button>
        {pubStatus !== "approved" && (
          <button
            type="button"
            className={`prof-save-btn${applyCooldownActive ? " is-locked" : ""}`}
            disabled={applying || applyCooldownActive}
            onClick={applyForPublicProfile}
          >
            {applying
              ? "Submitting..."
              : applyCooldownActive
                ? "⏳ Application Under Review"
                : pubStatus === "rejected"
                  ? "🚀 Re-apply for Public Profile"
                  : "🚀 Apply for Public Profile"}
          </button>
        )}
      </div>
    </div>
  );
}

function StudentSettingsPanel({
  me,
  onUpdateMe,
  reloadOverview,
  onOpenPortfolio,
  changePassword,
  logoutAll,
}: {
  me: User;
  onUpdateMe: (u: User) => void;
  reloadOverview: () => void;
  onOpenPortfolio: () => void;
  changePassword: (e: FormEvent<HTMLFormElement>) => Promise<void>;
  logoutAll: () => Promise<void>;
}) {
  const s = me.studentSettings || {};
  const pg = me.page || {};
  const initialState = {
    publicProfileVisible: s.publicProfileVisible !== undefined ? Boolean(s.publicProfileVisible) : true,
    hideFromLeaderboard: Boolean(s.hideFromLeaderboard),
    anonymousLeaderboard: Boolean(s.anonymousLeaderboard),
    showEmail: s.showEmail !== undefined ? Boolean(s.showEmail) : pg.showEmail === undefined ? true : Boolean(pg.showEmail),
    showPhone: s.showPhone !== undefined ? Boolean(s.showPhone) : pg.showPhone === undefined ? true : Boolean(pg.showPhone),
    showCourseStatsOnProfile: s.showCourseStatsOnProfile !== undefined ? Boolean(s.showCourseStatsOnProfile) : true,
    showCredentialsOnProfile: s.showCredentialsOnProfile !== undefined ? Boolean(s.showCredentialsOnProfile) : true,
    openToWork: Boolean(s.openToWork),
    hideFromPublicDirectory: Boolean(s.hideFromPublicDirectory),
    courseNotifications: s.courseNotifications !== undefined ? Boolean(s.courseNotifications) : true,
    dailyStudyReminder: s.dailyStudyReminder !== undefined ? Boolean(s.dailyStudyReminder) : true,
  };
  const [form, setForm] = useState(initialState);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    const ss = me.studentSettings || {};
    const mpg = me.page || {};
    setForm({
      publicProfileVisible: ss.publicProfileVisible !== undefined ? Boolean(ss.publicProfileVisible) : true,
      hideFromLeaderboard: Boolean(ss.hideFromLeaderboard),
      anonymousLeaderboard: Boolean(ss.anonymousLeaderboard),
      showEmail: ss.showEmail !== undefined ? Boolean(ss.showEmail) : mpg.showEmail === undefined ? true : Boolean(mpg.showEmail),
      showPhone: ss.showPhone !== undefined ? Boolean(ss.showPhone) : mpg.showPhone === undefined ? true : Boolean(mpg.showPhone),
      showCourseStatsOnProfile: ss.showCourseStatsOnProfile !== undefined ? Boolean(ss.showCourseStatsOnProfile) : true,
      showCredentialsOnProfile: ss.showCredentialsOnProfile !== undefined ? Boolean(ss.showCredentialsOnProfile) : true,
      openToWork: Boolean(ss.openToWork),
      hideFromPublicDirectory: Boolean(ss.hideFromPublicDirectory),
      courseNotifications: ss.courseNotifications !== undefined ? Boolean(ss.courseNotifications) : true,
      dailyStudyReminder: ss.dailyStudyReminder !== undefined ? Boolean(ss.dailyStudyReminder) : true,
    });
  }, [me]);

  const updateSettings = async (patch: Partial<typeof initialState>, keyName: string) => {
    const next = { ...form, ...patch };
    setForm(next);
    setSavingKey(keyName);
    try {
      const res = await api<{ ok: boolean; user: User }>("/student/settings", "PUT", next);
      if (res?.user) onUpdateMe(res.user);
      emitAuthChange();
      reloadOverview();
      toastOk("Settings updated ✔");
    } catch (e2) {
      setForm(form);
      err(e2);
    } finally {
      setSavingKey(null);
    }
  };

  const resetDefaults = () => {
    updateSettings(
      {
        publicProfileVisible: true,
        hideFromLeaderboard: false,
        anonymousLeaderboard: false,
        showEmail: true,
        showPhone: true,
        showCourseStatsOnProfile: true,
        showCredentialsOnProfile: true,
        openToWork: false,
        hideFromPublicDirectory: false,
        courseNotifications: true,
        dailyStudyReminder: true,
      },
      "reset"
    );
  };

  const pubStatus = String(me.publicProfileStatus || "none");
  const slug = String(me.profileSlug || me.username || me.id || "")
    .trim()
    .toLowerCase();

  return (
    <div className="stu-settings-shell">
      <div className="stu-settings-head">
        <div>
          <h2>⚙️ Settings &amp; Privacy</h2>
          <p className="muted small">Control your public portfolio visibility, leaderboard privacy, alerts, and account security.</p>
        </div>
        <button
          type="button"
          className="btn ghost sm"
          disabled={savingKey !== null}
          onClick={resetDefaults}
        >
          ↺ Reset Defaults
        </button>
      </div>

      {/* 1. Public Profile ON / OFF / Hide Controls */}
      <section className="card stu-settings-card">
        <div className="stu-settings-card-top">
          <div>
            <h3>🌐 Public Profile Visibility</h3>
            <p className="muted small">
              Switch your public portfolio page live or hide it from visitors anytime.
            </p>
          </div>
          <span className={`stu-status-chip is-${pubStatus}`}>
            {pubStatus === "approved"
              ? form.publicProfileVisible
                ? "Approved · Live"
                : "Approved · Hidden"
              : pubStatus === "pending"
                ? "Pending Review"
                : pubStatus === "rejected"
                  ? "Needs Revision"
                  : "Not Applied"}
          </span>
        </div>

        <div className="stu-vis-mode-row" role="group" aria-label="Public Profile Visibility Mode">
          <button
            type="button"
            className={`stu-vis-pill ${form.publicProfileVisible ? "on" : ""}`}
            disabled={savingKey === "publicProfileVisible"}
            onClick={() => updateSettings({ publicProfileVisible: true }, "publicProfileVisible")}
          >
            🟢 Public Profile ON
          </button>
          <button
            type="button"
            className={`stu-vis-pill ${!form.publicProfileVisible ? "on is-hide" : ""}`}
            disabled={savingKey === "publicProfileVisible"}
            onClick={() => updateSettings({ publicProfileVisible: false }, "publicProfileVisible")}
          >
            🙈 Hide / OFF Public Profile
          </button>
          {pubStatus === "approved" && form.publicProfileVisible && slug && (
            <a
              href={`#/profile/${encodeURIComponent(slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn ghost sm"
            >
              👁 View Live Page ↗
            </a>
          )}
          <button type="button" className="btn ghost sm" onClick={onOpenPortfolio}>
            ✏️ Edit Portfolio
          </button>
        </div>

        <div className="stu-toggle-list">
          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Show Email on Public Profile</strong>
              <span>Allow visitors and recruiters to see your email address.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.showEmail}
              disabled={savingKey === "showEmail"}
              onChange={(e) => updateSettings({ showEmail: e.target.checked }, "showEmail")}
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Show Phone &amp; WhatsApp</strong>
              <span>Display your phone and WhatsApp contact buttons on your portfolio.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.showPhone}
              disabled={savingKey === "showPhone"}
              onChange={(e) => updateSettings({ showPhone: e.target.checked }, "showPhone")}
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Show XP &amp; Course Progress Stats</strong>
              <span>Display your earned academy XP and lesson metrics publicly.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.showCourseStatsOnProfile}
              disabled={savingKey === "showCourseStatsOnProfile"}
              onChange={(e) =>
                updateSettings({ showCourseStatsOnProfile: e.target.checked }, "showCourseStatsOnProfile")
              }
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Show Certificates &amp; Education</strong>
              <span>Publish your academic background and verified certificates on your page.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.showCredentialsOnProfile}
              disabled={savingKey === "showCredentialsOnProfile"}
              onChange={(e) =>
                updateSettings({ showCredentialsOnProfile: e.target.checked }, "showCredentialsOnProfile")
              }
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Open to Work / Freelance Badge</strong>
              <span>Highlight availability for freelance projects and junior developer roles.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.openToWork}
              disabled={savingKey === "openToWork"}
              onChange={(e) => updateSettings({ openToWork: e.target.checked }, "openToWork")}
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Hide from Search Engine Indexing</strong>
              <span>Add noindex metadata so search engines do not list your public page.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.hideFromPublicDirectory}
              disabled={savingKey === "hideFromPublicDirectory"}
              onChange={(e) =>
                updateSettings({ hideFromPublicDirectory: e.target.checked }, "hideFromPublicDirectory")
              }
            />
          </label>
        </div>
      </section>

      {/* 2. Leaderboard & Community Privacy */}
      <section className="card stu-settings-card">
        <div className="stu-settings-card-top">
          <div>
            <h3>🏆 Leaderboard &amp; Community Privacy</h3>
            <p className="muted small">Choose how your profile appears on the Student Leaderboard.</p>
          </div>
        </div>

        <div className="stu-toggle-list">
          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Hide My Profile from Leaderboard</strong>
              <span>Completely remove your name, avatar, and score from peer leaderboards.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.hideFromLeaderboard}
              disabled={savingKey === "hideFromLeaderboard"}
              onChange={(e) => updateSettings({ hideFromLeaderboard: e.target.checked }, "hideFromLeaderboard")}
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Anonymous Mode on Leaderboard</strong>
              <span>Appear as &ldquo;Anonymous Learner&rdquo; without your name or photo while keeping your rank.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.anonymousLeaderboard}
              disabled={savingKey === "anonymousLeaderboard" || form.hideFromLeaderboard}
              onChange={(e) =>
                updateSettings({ anonymousLeaderboard: e.target.checked }, "anonymousLeaderboard")
              }
            />
          </label>
        </div>
      </section>

      {/* 3. Notifications & Learning Preferences */}
      <section className="card stu-settings-card">
        <div className="stu-settings-card-top">
          <div>
            <h3>🔔 Notifications &amp; Study Preferences</h3>
            <p className="muted small">Manage course alerts, batch updates, and daily learning reminders.</p>
          </div>
        </div>

        <div className="stu-toggle-list">
          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Course &amp; Batch Notifications</strong>
              <span>Receive alerts when recorded classes are uploaded or batch support replies arrive.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.courseNotifications}
              disabled={savingKey === "courseNotifications"}
              onChange={(e) => updateSettings({ courseNotifications: e.target.checked }, "courseNotifications")}
            />
          </label>

          <label className="stu-toggle-row">
            <div className="stu-toggle-info">
              <strong>Daily Study Reminder</strong>
              <span>Get gentle study nudges inside your portal dashboard.</span>
            </div>
            <input
              type="checkbox"
              className="stu-switch"
              checked={form.dailyStudyReminder}
              disabled={savingKey === "dailyStudyReminder"}
              onChange={(e) => updateSettings({ dailyStudyReminder: e.target.checked }, "dailyStudyReminder")}
            />
          </label>
        </div>
      </section>

      {/* 4. Password & Account Security */}
      <div className="stu-settings-sec-grid">
        <form className="card fgrid" onSubmit={changePassword}>
          <h3 className="full">🔐 Change Password</h3>
          <div className="field">
            <label>Current password</label>
            <input name="current" type="password" required />
          </div>
          <div className="field">
            <label>New password (min 8)</label>
            <input name="password" type="password" minLength={8} required />
          </div>
          <div className="full">
            <button type="submit" className="btn">Update Password</button>
          </div>
        </form>

        <div className="card" style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <h3>🛡️ Security &amp; Sessions</h3>
          <p className="muted small" style={{ margin: 0 }}>
            Sign out from all active browsers and review your recent device logins.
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
                  {fmt(h.date)} · IP: {h.ip || "—"} · {h.device || "Browser"}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const HEATMAP_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function StudentStreakHeatmap({ streak }: { streak: Row }) {
  const [showInfo, setShowInfo] = useState(false);
  const calendar: Record<string, number> =
    streak?.calendar && typeof streak.calendar === "object" ? streak.calendar : {};
  const currentStreak = Number(streak?.currentStreak || 0);
  const longestStreak = Number(streak?.longestStreak || 0);
  const totalActiveDays = Number(streak?.totalActiveDays || 0);
  const totalActivities = Number(streak?.totalActivities || 0);
  const activeToday = Boolean(streak?.activeToday);

  const now = new Date();
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const todayDow = new Date(todayUtcMs).getUTCDay(); // 0=Sun..6=Sat
  const dayMs = 86_400_000;
  const startUtcMs = todayUtcMs - (52 * 7 + todayDow) * dayMs;

  type HeatCell = { ymd: string; count: number; level: number; future: boolean; label: string };
  type HeatWeek = { monthLabel: string; days: HeatCell[] };

  const weeks: HeatWeek[] = [];
  let lastMonthIdx = -1;

  for (let w = 0; w < 53; w++) {
    const days: HeatCell[] = [];
    let monthLabel = "";
    for (let d = 0; d < 7; d++) {
      const cellMs = startUtcMs + (w * 7 + d) * dayMs;
      const dt = new Date(cellMs);
      const ymd = dt.toISOString().slice(0, 10);
      const future = cellMs > todayUtcMs;
      const count = future ? 0 : Number(calendar[ymd] || 0);
      const level = count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
      if (!future && (d === 0 || dt.getUTCDate() === 1)) {
        const mIdx = dt.getUTCMonth();
        if (mIdx !== lastMonthIdx && (dt.getUTCDate() <= 7 || w === 0)) {
          monthLabel = HEATMAP_MONTHS[mIdx];
          lastMonthIdx = mIdx;
        }
      }
      const prettyDate = dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
      days.push({
        ymd,
        count,
        level,
        future,
        label: future
          ? ""
          : `${count === 0 ? "No" : count} course ${count === 1 ? "video/activity" : "videos/activities"} on ${prettyDate}`,
      });
    }
    weeks.push({ monthLabel, days });
  }

  return (
    <section className="prof-streak-card" aria-label="Daily Learning Streak Activity">
      <div className="prof-streak-head">
        <div className="prof-streak-title-wrap">
          <span className="prof-streak-flame" aria-hidden="true">🔥</span>
          <div>
            <h3>
              {currentStreak} Day Learning Streak
              {activeToday ? (
                <span className="prof-streak-status is-on">✓ Active Today</span>
              ) : (
                <span className="prof-streak-status is-pending">Watch 1 video today</span>
              )}
            </h3>
            <p>
              Watch at least 1 course video every day to build your streak (1 → 2 → 3...). Missing a full day resets your current streak.
            </p>
          </div>
        </div>
        <div className="prof-streak-metrics">
          <div className="prof-streak-metric">
            <span>Current</span>
            <strong>🔥 {currentStreak}d</strong>
          </div>
          <div className="prof-streak-metric">
            <span>Best Streak</span>
            <strong>🏆 {longestStreak}d</strong>
          </div>
          <div className="prof-streak-metric">
            <span>Active Days</span>
            <strong>📅 {totalActiveDays}</strong>
          </div>
          <div className="prof-streak-metric">
            <span>Total Plays</span>
            <strong>🎬 {totalActivities}</strong>
          </div>
        </div>
      </div>

      <div className="gh-heat-box">
        <div className="gh-heat-scroll">
          <div className="gh-heat-grid-wrap">
            <div className="gh-heat-day-labels" aria-hidden="true">
              <span className="gh-heat-month-spacer" />
              <span>&nbsp;</span>
              <span>Mon</span>
              <span>&nbsp;</span>
              <span>Wed</span>
              <span>&nbsp;</span>
              <span>Fri</span>
              <span>&nbsp;</span>
            </div>

            <div className="gh-heat-weeks">
              {weeks.map((wk, wIdx) => (
                <div key={wIdx} className="gh-heat-col">
                  <span className="gh-heat-month-lbl">{wk.monthLabel}</span>
                  {wk.days.map((c) =>
                    c.future ? (
                      <span key={c.ymd} className="gh-heat-cell is-future" aria-hidden="true" />
                    ) : (
                      <span
                        key={c.ymd}
                        className={`gh-heat-cell lv-${c.level}`}
                        title={c.label}
                        aria-label={c.label}
                      />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="gh-heat-foot">
          <button
            type="button"
            className="gh-heat-learn-btn"
            onClick={() => setShowInfo((s) => !s)}
          >
            Learn how we count daily learning streaks
          </button>
          <div className="gh-heat-legend" aria-label="Activity intensity legend">
            <span>Less</span>
            <span className="gh-heat-cell lv-0" />
            <span className="gh-heat-cell lv-1" />
            <span className="gh-heat-cell lv-2" />
            <span className="gh-heat-cell lv-3" />
            <span className="gh-heat-cell lv-4" />
            <span>More</span>
          </div>
        </div>

        {showInfo && (
          <div className="gh-heat-info-note">
            Every calendar day you start watching a course video or complete a lesson counts toward your daily streak. Consecutive days grow your streak counter (1, 2, 3…), while skipping a day resets your current streak to 0 while preserving your all-time Best Streak.
          </div>
        )}
      </div>
    </section>
  );
}

const STUDENT_MENU = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "course", label: "Course", icon: "📚" },
  { id: "ai", label: "AI", icon: "✨" },
  { id: "leaderboard", label: "Leaderboard", icon: "🏆" },
  { id: "order", label: "Order", icon: "🛒" },
  { id: "profile", label: "Profile", icon: "🙍" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

export function StudentPortal({
  me,
  initialTab = "dashboard",
  onUpdateMe,
  onLogout,
}: {
  me: User;
  initialTab?: string;
  onUpdateMe: (u: User) => void;
  onLogout: () => void;
}) {
  const isValidTab = (t: string) => STUDENT_MENU.some((m) => m.id === t) || t === "portfolio";
  const [tab, setTab] = useState(isValidTab(initialTab) ? initialTab : "dashboard");
  const [sideOpen, setSideOpen] = useState(false);
  const [overview, reloadOverview] = useLoad<Row>("/student/overview", {
    courses: [],
    progress: [],
    purchases: [],
    stats: { enrolledCount: 0, completedLessons: 0, totalXp: 0, rank: 1 },
    leaderboard: [],
    orders: [],
  });
  const [photo, setPhoto] = useState(me.photo ?? "");
  const [photoFileName, setPhotoFileName] = useState("");
  const [profileBio, setProfileBio] = useState(() =>
    clampWordsAndChars(me.bio ?? "", BIO_MAX_WORDS, BIO_MAX_CHARS)
  );
  const [lbTab, setLbTab] = useState<"all" | "mcq" | "streak" | "top10" | "rank" | "stats">("all");
  const [selectedMcqCourseId, setSelectedMcqCourseId] = useState<string>("");
  const [mcqExamLocked, setMcqExamLocked] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [notifs, setNotifs] = useState<{ unread: number; total?: number; items: Row[] }>({ unread: 0, items: [] });
  const [bellOpen, setBellOpen] = useState(false);
  const [showAllNotifs, setShowAllNotifs] = useState(false);
  const [aboutImgBad, setAboutImgBad] = useState(false);

  const profilePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const profileNameInputRef = useRef<HTMLInputElement | null>(null);
  const lbTableTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(isValidTab(initialTab) ? initialTab : "dashboard");
  }, [initialTab]);

  useEffect(() => {
    setPhoto(me.photo ?? "");
    setProfileBio(clampWordsAndChars(me.bio ?? "", BIO_MAX_WORDS, BIO_MAX_CHARS));
  }, [me]);

  useEffect(() => {
    const onLock = (ev: Event) => {
      const detail = (ev as CustomEvent<{ locked?: boolean }>).detail;
      setMcqExamLocked(Boolean(detail?.locked));
    };
    window.addEventListener("mcq-exam-lock", onLock);
    return () => window.removeEventListener("mcq-exam-lock", onLock);
  }, []);

  useEffect(() => {
    const loadNotifs = () => {
      api<{ unread?: number; total?: number; items?: Row[] }>("/notifications")
        .then((n) => {
          setNotifs({
            unread: Number(n?.unread || 0),
            total: n?.total,
            items: Array.isArray(n?.items) ? n.items : [],
          });
        })
        .catch(() => {});
    };
    loadNotifs();
    const id = window.setInterval(loadNotifs, 15000);
    return () => window.clearInterval(id);
  }, []);

  const markAllRead = async () => {
    try {
      await api("/notifications/read", "POST", {});
      setNotifs((p) => ({
        ...p,
        unread: 0,
        items: (Array.isArray(p?.items) ? p.items : []).map((item) => ({ ...item, read: true })),
      }));
      toastOk("All notifications marked as read");
    } catch {
      // ignore
    }
  };

  const courses: Row[] = Array.isArray(overview?.courses) ? overview.courses : [];
  const progressList: Row[] = Array.isArray(overview?.progress) ? overview.progress : [];
  const purchases: Row[] = Array.isArray(overview?.purchases) ? overview.purchases : [];
  const batchSupport: Row[] = Array.isArray(overview?.batchSupport) ? overview.batchSupport : [];
  const stats: Row = overview?.stats && typeof overview.stats === "object" ? overview.stats : {};
  const leaderboard: Row[] = Array.isArray(overview?.leaderboard) ? overview.leaderboard : [];
  const mcqLeaderboard: Row[] = Array.isArray(overview?.mcqLeaderboard) ? overview.mcqLeaderboard : [];
  const mcqByCourse: Record<string, Row[]> =
    overview?.mcqByCourse && typeof overview.mcqByCourse === "object"
      ? (overview.mcqByCourse as Record<string, Row[]>)
      : {};
  const streakLeaderboard: Row[] = Array.isArray(overview?.streakLeaderboard) ? overview.streakLeaderboard : [];

  // Enrolled courses/batches ordered oldest -> newest so the last item is the most recently enrolled course/batch
  const enrolledCoursesOrdered: Row[] = useMemo(() => {
    const enrolledEntries: { courseId: string; ts: number; idx: number }[] = [];
    const seen = new Set<string>();
    progressList.forEach((p, idx) => {
      const cid = String(p?.courseId || "");
      if (!cid || seen.has(cid)) return;
      seen.add(cid);
      const rawDate = p?.enrolledAt || p?.createdAt || p?.updatedAt || "";
      const ts = rawDate ? Date.parse(String(rawDate)) || 0 : 0;
      enrolledEntries.push({ courseId: cid, ts, idx });
    });
    purchases.forEach((pur, idx) => {
      if (pur?.status !== "approved") return;
      const cid = String(pur?.courseId || "");
      if (!cid || seen.has(cid)) return;
      seen.add(cid);
      const rawDate = pur?.reviewedAt || pur?.createdAt || "";
      const ts = rawDate ? Date.parse(String(rawDate)) || 0 : 0;
      enrolledEntries.push({ courseId: cid, ts, idx: progressList.length + idx });
    });
    enrolledEntries.sort((a, b) => a.ts - b.ts || a.idx - b.idx);
    const out: Row[] = [];
    for (const entry of enrolledEntries) {
      const c = courses.find((item) => String(item.id) === entry.courseId);
      if (c) out.push(c);
    }
    return out;
  }, [courses, progressList, purchases]);

  const lastEnrolledCourseId =
    enrolledCoursesOrdered.length > 0
      ? String(enrolledCoursesOrdered[enrolledCoursesOrdered.length - 1].id || "")
      : "";

  useEffect(() => {
    if (enrolledCoursesOrdered.length === 0) {
      if (selectedMcqCourseId !== "") setSelectedMcqCourseId("");
      return;
    }
    const stillValid = enrolledCoursesOrdered.some((c) => String(c.id) === selectedMcqCourseId);
    if (!selectedMcqCourseId || !stillValid) {
      setSelectedMcqCourseId(lastEnrolledCourseId);
    }
  }, [enrolledCoursesOrdered, lastEnrolledCourseId, selectedMcqCourseId]);

  const streak: Row =
    overview?.streak && typeof overview.streak === "object"
      ? overview.streak
      : me?.streak || {
          currentStreak: Number(stats?.currentStreak || 0),
          longestStreak: Number(stats?.longestStreak || 0),
          totalActiveDays: Number(stats?.totalActiveDays || 0),
          totalActivities: 0,
          activeToday: false,
          calendar: {},
        };

  const onPhotoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoFileName(f.name);
    try {
      setPhoto(await resize(f, 360));
    } catch {
      // ignore
    }
  };

  const saveStudentProfile = async (e: FormEvent<HTMLFormElement>) => {
    const raw = fd(e);
    setSavingProfile(true);
    try {
      const updated = await api<User>("/profile", "PUT", {
        name: raw.name,
        phone: raw.phone,
        whatsapp: raw.whatsapp,
        cvUrl: raw.cvUrl,
        bio: clampWordsAndChars(profileBio.trim(), BIO_MAX_WORDS, BIO_MAX_CHARS),
        social: {
          facebook: raw.facebook || "",
          x: raw.x || "",
          instagram: raw.instagram || "",
          github: raw.github || "",
          linkedin: raw.linkedin || "",
        },
        photo,
      });
      onUpdateMe(updated);
      emitAuthChange();
      reloadOverview();
      ok("Student profile saved ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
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
      setToken("");
      emitAuthChange();
      onLogout();
    } catch (e2) {
      err(e2);
    }
  };

  const notifItems = Array.isArray(notifs?.items) ? notifs.items : [];
  const displayedNotifs = showAllNotifs ? notifItems : notifItems.slice(0, 5);

  return (
    <div className="shell">
      {sideOpen && <div className="side-backdrop" onClick={() => setSideOpen(false)} aria-hidden="true" />}

      <aside className={`side navy ${sideOpen ? "open" : ""}`}>
        <div className="side-brand-row">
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
          <button type="button" className="side-close" onClick={() => setSideOpen(false)} aria-label="Close navigation">
            ✕
          </button>
        </div>

        <nav style={{ display: "grid", gap: 6, flex: 1, alignContent: "start" }}>
          <div className="side-grp">Student Portal</div>
          {STUDENT_MENU.map((it) => {
            const isAiLocked = it.id === "ai" && mcqExamLocked;
            return (
              <button
                key={it.id}
                type="button"
                className={`side-btn ${tab === it.id || (it.id === "profile" && tab === "portfolio") ? "on" : ""} ${isAiLocked ? "is-exam-locked" : ""}`}
                title={isAiLocked ? "AI Assistant is locked during an active MCQ exam" : undefined}
                onClick={() => {
                  if (isAiLocked) {
                    err(new Error("AI Assistant is disabled during an active MCQ quiz. Submit your quiz first."));
                    return;
                  }
                  setTab(it.id);
                  setSideOpen(false);
                  window.location.hash = `#/student/${it.id}`;
                  if (it.id === "profile" || it.id === "leaderboard") {
                    reloadOverview();
                  }
                }}
              >
                <span className="side-btn-lbl">
                  <span className="side-btn-ic" aria-hidden="true">{isAiLocked ? "🔒" : it.icon}</span>
                  <span>{isAiLocked ? `${it.label} (Locked)` : it.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="side-user-card">
          <div className="side-user-row">
            <Avatar user={me} size={40} />
            <div className="side-user-meta">
              <div className="side-user-name">{me.name}</div>
              <div className="side-user-sub">Student · {stats.totalXp ?? 0} XP</div>
            </div>
          </div>
          <div className="side-user-actions">
            <a href="#top" className="side-act-web">Website ↗</a>
            <button type="button" className="side-act-logout" onClick={onLogout}>
              Logout ↪
            </button>
          </div>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar stu-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button type="button" className="side-toggle" onClick={() => setSideOpen((o) => !o)} aria-label="Toggle sidebar">
              ☰
            </button>
            <strong>Student Portal</strong>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <LangToggle compact />
            <ThemeToggle />

            <div className="notif-wrap">
              <button
                type="button"
                className="theme-btn"
                onClick={() => setBellOpen((o) => !o)}
                aria-label="Notifications"
              >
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
                      <strong>Notifications</strong>
                      <div className="muted" style={{ fontSize: "0.72rem" }}>Auto-deletes after 30 days</div>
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
                      All Read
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
                  {displayedNotifs.length === 0 ? (
                    <div className="muted small" style={{ padding: 8 }}>No notifications.</div>
                  ) : (
                    <div className="notif-list">
                      {displayedNotifs.map((n) => (
                        <div key={n.id} className={`notif-item ${!n.read ? "unread" : ""}`}>
                          <div className="notif-text">{n.text}</div>
                          <div className="muted" style={{ fontSize: "0.74rem", marginTop: 4 }}>
                            {n.date ? new Date(n.date).toLocaleString() : ""}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setTab("profile")}
              style={{ display: "flex", alignItems: "center", gap: 8, background: "transparent", border: 0, padding: 0 }}
            >
              <Avatar user={me} size={34} />
              <span className="small hide-sm" style={{ fontWeight: 600 }}>{me.name}</span>
            </button>
          </div>
        </header>

        <main className="content-area">
          {tab === "dashboard" && (
            <div className="stu-dash">
              {/* 1. Studio & Academy Hero Banner */}
              <section className="stu-hero" aria-label="Student portal overview banner">
                <div className="stu-hero-bg-fx" aria-hidden="true" />
                <div className="stu-hero-body">
                  <div className="stu-hero-kicker">
                    <span>WEB LEARN SHOP</span>
                    <span aria-hidden="true">•</span>
                    <span>STUDENT LEARNING HUB</span>
                  </div>
                  <h2 className="stu-hero-title">
                    Welcome back, <span>{me.name}!</span>
                  </h2>
                  <p className="stu-hero-sub">
                    Build production React, TypeScript, and Node.js applications with structured academy tracks, live XP rankings, and direct guidance from our engineering team.
                  </p>
                  <div className="stu-hero-metrics">
                    <span>
                      <i aria-hidden="true">🎓</i> <strong>{stats.enrolledCount ?? 0}</strong> Enrolled Courses
                    </span>
                    <span>
                      <i aria-hidden="true">✅</i> <strong>{stats.completedLessons ?? 0}</strong> Lessons Completed
                    </span>
                    <span>
                      <i aria-hidden="true">⭐</i> <strong>{stats.totalXp ?? 0}</strong> Total XP
                    </span>
                    <span className="stu-metric-div" aria-hidden="true" />
                    <span>
                      <i aria-hidden="true">📊</i> Rank <strong>#{stats.rank ?? 1}</strong>
                    </span>
                  </div>
                </div>

                {/* Expressive Developer + Laptop + Books + Lightbulb Vector Scene */}
                <div className="stu-hero-art" aria-hidden="true">
                  <svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Subtle backdrop dots & arc */}
                    <circle cx="212" cy="128" r="84" fill="rgba(59,130,246,0.22)" />
                    <circle cx="212" cy="128" r="56" stroke="rgba(147,197,253,0.2)" strokeWidth="1.5" strokeDasharray="4 6" />
                    <g fill="rgba(255,255,255,0.16)">
                      <circle cx="102" cy="40" r="3" />
                      <circle cx="116" cy="40" r="3" />
                      <circle cx="130" cy="40" r="3" />
                      <circle cx="102" cy="54" r="3" />
                      <circle cx="116" cy="54" r="3" />
                      <circle cx="130" cy="54" r="3" />
                    </g>

                    {/* Glowing Idea Lightbulb */}
                    <g transform="translate(262, 22)">
                      <line x1="22" y1="0" x2="22" y2="-8" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="42" y1="12" x2="49" y2="8" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="2" y1="12" x2="-5" y2="8" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M22 4C13.7 4 7 10.7 7 19C7 24.4 9.9 29.1 14.2 31.7L15 37H29L29.8 31.7C34.1 29.1 37 24.4 37 19C37 10.7 30.3 4 22 4Z" fill="#facc15" />
                      <rect x="16" y="38" width="12" height="4" rx="2" fill="#cbd5e1" />
                      <rect x="18" y="43" width="8" height="3" rx="1.5" fill="#94a3b8" />
                    </g>

                    {/* Developer Character */}
                    <g transform="translate(152, 34)">
                      {/* Hair & Head */}
                      <circle cx="62" cy="44" r="24" fill="#fbcfe8" />
                      <path d="M36 42C36 24 48 16 64 16C78 16 88 26 88 42C82 32 70 28 60 30C49 32 42 36 36 42Z" fill="#291d19" />
                      <path d="M40 28C46 14 68 10 82 22C72 20 56 22 40 28Z" fill="#3f2b24" />
                      {/* Eyes & Smile */}
                      <circle cx="53" cy="45" r="2.6" fill="#1e293b" />
                      <circle cx="71" cy="45" r="2.6" fill="#1e293b" />
                      <path d="M55 54C58 58 66 58 69 54" stroke="#b91c1c" strokeWidth="2.4" strokeLinecap="round" />
                      {/* Blue Hoodie */}
                      <path d="M22 126C22 96 40 80 62 80C84 80 102 96 102 126V154H22V126Z" fill="#2563eb" />
                      <path d="M44 82C50 92 74 92 80 82" stroke="#1d4ed8" strokeWidth="4" strokeLinecap="round" />
                      <line x1="54" y1="90" x2="54" y2="112" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="70" y1="90" x2="70" y2="112" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
                    </g>

                    {/* Stacked Books on Left */}
                    <g transform="translate(18, 150)">
                      <rect x="0" y="34" width="102" height="18" rx="4" fill="#0284c7" />
                      <rect x="6" y="38" width="88" height="10" rx="2" fill="#e0f2fe" />
                      <rect x="6" y="16" width="94" height="18" rx="4" fill="#16a34a" />
                      <rect x="12" y="20" width="80" height="10" rx="2" fill="#dcfce7" />
                      <rect x="2" y="-2" width="98" height="18" rx="4" fill="#f97316" />
                      <rect x="8" y="2" width="84" height="10" rx="2" fill="#ffedd5" />
                    </g>

                    {/* Silver Developer Laptop */}
                    <g transform="translate(114, 134)">
                      <rect x="12" y="0" width="114" height="68" rx="8" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2" />
                      <rect x="18" y="6" width="102" height="56" rx="4" fill="#334155" />
                      <text x="69" y="40" textAnchor="middle" fill="#e2e8f0" fontSize="18" fontWeight="800" fontFamily="monospace">&lt;/&gt;</text>
                      <rect x="0" y="68" width="138" height="10" rx="5" fill="#e2e8f0" />
                    </g>
                  </svg>
                </div>
              </section>

              {/* 2. Two Illustrated Feature Cards: Student Leaderboard & Academy Courses */}
              <section className="stu-cta-grid" aria-label="Primary student actions">
                <button
                  type="button"
                  className="stu-cta-card stu-cta-lead"
                  onClick={() => {
                    setTab("leaderboard");
                    window.location.hash = "#/student/leaderboard";
                  }}
                >
                  <div className="stu-cta-head">
                    <span className="stu-cta-ic is-amber" aria-hidden="true">🏆</span>
                    <span className="stu-cta-pill is-amber">
                      👑 Rank #{stats.rank ?? 1} · {stats.totalXp ?? 0} XP
                    </span>
                  </div>

                  <div className="stu-cta-split">
                    <div className="stu-cta-content">
                      <strong className="stu-cta-title">Student Leaderboard</strong>
                      <p className="stu-cta-desc">
                        {leaderboard[0]
                          ? `Compare XP points with peers. Current #1 leader: ${leaderboard[0].name} (${leaderboard[0].xp} XP).`
                          : "See how your XP points and completed lessons rank across all enrolled academy learners."}
                      </p>
                      <span className="stu-cta-action">🏆 Open Leaderboard →</span>
                    </div>

                    <div className="stu-cta-art" aria-hidden="true">
                      <svg viewBox="0 0 130 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <ellipse cx="66" cy="108" rx="46" ry="8" fill="rgba(217,119,6,0.16)" />
                        {/* Laurel Wreath */}
                        <path d="M34 94C22 82 20 64 28 48" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="4 6" />
                        <path d="M98 94C110 82 112 64 104 48" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="4 6" />
                        {/* Trophy Cup */}
                        <path d="M40 24H92V49C92 64 80.5 76 66 76C51.5 76 40 64 40 49V24Z" fill="url(#stuTrophyGrad)" />
                        <path d="M40 30H29C25.5 30 23 32.5 23 36V42C23 50 29.5 56 37.5 56H41" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" />
                        <path d="M92 30H103C106.5 30 109 32.5 109 36V42C109 50 102.5 56 94.5 56H91" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" />
                        <rect x="60" y="75" width="12" height="15" fill="#d97706" />
                        <rect x="46" y="88" width="40" height="14" rx="4" fill="#b45309" />
                        <path d="M66 36L69.5 43L77.2 44.1L71.6 49.5L73 57.2L66 53.5L59 57.2L60.4 49.5L54.8 44.1L62.5 43L66 36Z" fill="#fef9c3" />
                        <defs>
                          <linearGradient id="stuTrophyGrad" x1="40" y1="24" x2="92" y2="76" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#fde047" />
                            <stop offset="1" stopColor="#f59e0b" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="stu-cta-card stu-cta-course"
                  onClick={() => {
                    setTab("course");
                    window.location.hash = "#/student/course";
                  }}
                >
                  <div className="stu-cta-head">
                    <span className="stu-cta-ic is-blue" aria-hidden="true">📖</span>
                    <span className="stu-cta-pill is-blue">
                      🎓 {courses.length} Courses · {stats.enrolledCount ?? 0} Enrolled
                    </span>
                  </div>

                  <div className="stu-cta-split">
                    <div className="stu-cta-content">
                      <strong className="stu-cta-title">Academy Courses</strong>
                      <p className="stu-cta-desc">
                        {progressList.length > 0
                          ? "Continue your active lessons, mark modules complete, and unlock bonus XP."
                          : "Enroll free in Frontend, Full-Stack, and UI Engineering tracks to start earning XP."}
                      </p>
                      <span className="stu-cta-action">Browse Courses →</span>
                    </div>

                    <div className="stu-cta-art" aria-hidden="true">
                      <svg viewBox="0 0 130 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <ellipse cx="66" cy="108" rx="48" ry="8" fill="rgba(37,99,235,0.14)" />
                        {/* Bottom Emerald Book */}
                        <rect x="20" y="84" width="92" height="19" rx="5" fill="#10b981" />
                        <rect x="26" y="88" width="80" height="11" rx="3" fill="#d1fae5" />
                        {/* Middle Coral-Red Book */}
                        <rect x="24" y="64" width="84" height="19" rx="5" fill="#ef4444" />
                        <rect x="30" y="68" width="72" height="11" rx="3" fill="#fee2e2" />
                        {/* Top Royal Blue Book */}
                        <rect x="22" y="44" width="88" height="19" rx="5" fill="#2563eb" />
                        <rect x="28" y="48" width="76" height="11" rx="3" fill="#dbeafe" />
                        {/* Graduation Cap on Top */}
                        <polygon points="66,12 108,27 66,42 24,27" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
                        <path d="M44 34V45C44 49 88 49 88 45V34Z" fill="#0f172a" />
                        <line x1="33" y1="30" x2="33" y2="52" stroke="#facc15" strokeWidth="2.8" strokeLinecap="round" />
                        <circle cx="33" cy="54" r="3.5" fill="#facc15" />
                      </svg>
                    </div>
                  </div>
                </button>
              </section>

              {/* 3. Compact About Strip Banner (matches screenshot) + Expandable Studio Details */}
              <section className="card stu-about-strip" aria-label="About Web Learn Shop">
                <div className="stu-about-strip-main">
                  <div className="stu-about-mega" aria-hidden="true">
                    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M16 26L46 14V46L16 34V26Z" fill="url(#stuMegaGrad)" />
                      <rect x="10" y="25" width="8" height="10" rx="3" fill="#1d4ed8" />
                      <path d="M18 35L23 48C23.6 49.5 22.5 51 20.9 51H18L13 35H18Z" fill="#1e40af" />
                      <ellipse cx="46" cy="30" rx="5" ry="16" fill="#60a5fa" />
                      <defs>
                        <linearGradient id="stuMegaGrad" x1="16" y1="14" x2="46" y2="46" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#3b82f6" />
                          <stop offset="1" stopColor="#1d4ed8" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  <div className="stu-about-strip-copy">
                    <div className="stu-about-strip-kicker">
                      ABOUT US <span aria-hidden="true">•</span> BANGLADESH WEB ENGINEERING STUDIO
                    </div>
                    <p>
                      We are dedicated to providing the best learning experience for aspiring developers around the world.
                    </p>
                  </div>
                </div>

                {/* Subtle Sky-Blue City Silhouette Accent */}
                <svg className="stu-about-skyline" viewBox="0 0 220 90" fill="none" aria-hidden="true">
                  <rect x="20" y="54" width="18" height="36" rx="2" fill="currentColor" opacity="0.22" />
                  <rect x="44" y="40" width="22" height="50" rx="2" fill="currentColor" opacity="0.28" />
                  <rect x="74" y="58" width="16" height="32" rx="2" fill="currentColor" opacity="0.2" />
                  <path d="M108 16L116 90H100L108 16Z" fill="currentColor" opacity="0.32" />
                  <rect x="102" y="42" width="12" height="4" fill="currentColor" opacity="0.4" />
                  <rect x="100" y="60" width="16" height="4" fill="currentColor" opacity="0.4" />
                  <rect x="130" y="48" width="24" height="42" rx="2" fill="currentColor" opacity="0.26" />
                  <rect x="160" y="34" width="20" height="56" rx="2" fill="currentColor" opacity="0.22" />
                  <rect x="186" y="52" width="22" height="38" rx="2" fill="currentColor" opacity="0.18" />
                </svg>
              </section>

              <section className="card stu-about" aria-label="Full studio and mentorship details">
                  <div className="stu-about-split">
                    <div className="stu-about-copy">
                      <div className="stu-banner-meta" style={{ color: "var(--ac)" }}>
                        <span>About Us</span>
                        <span aria-hidden="true">·</span>
                        <span>Bangladesh Web Engineering Studio</span>
                      </div>
                      <h3 className="stu-about-h">{ABOUT.heading}</h3>
                      {ABOUT.paras.map((p, idx) => (
                        <p key={idx} className="stu-about-p">{p}</p>
                      ))}
                      <p className="stu-about-p">
                        Through our Student Portal, aspiring developers learn directly from working engineers—practicing clean UI architecture, full-stack REST APIs, real code reviews, and deployment workflows that mirror live client delivery.
                      </p>

                      <ul className="stu-about-list">
                        {ABOUT.points.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                        <li>Guided full-stack courses with real lesson XP and student leaderboard rankings</li>
                        <li>1-on-1 portfolio code reviews, mock interviews, and verified completion support</li>
                      </ul>

                      <div className="stu-about-links">
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => {
                            setTab("ai");
                            window.location.hash = "#/student/ai";
                          }}
                        >
                          Ask AI Mentor →
                        </button>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => {
                            setTab("order");
                            window.location.hash = "#/student/order";
                          }}
                        >
                          Request Mentorship
                        </button>
                        <a href="#team" className="stu-text-link">Meet Our Team ↗</a>
                        <a href="#/contact" className="stu-text-link">Contact Studio ↗</a>
                      </div>
                    </div>

                    <div className="stu-about-media">
                      {!aboutImgBad ? (
                        <img
                          src={aboutStudioImg}
                          alt="Web Learn Shop engineering and design team collaborating"
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => setAboutImgBad(true)}
                        />
                      ) : (
                        <div className="hslide-fallback">
                          <strong>Web Learn Shop</strong>
                          <span className="small muted">Bangladesh Engineering Studio</span>
                        </div>
                      )}
                      <div className="stu-about-caption">
                        <strong>Web Learn Shop</strong>
                        <span>Six specialized teams building websites, web apps, and developer careers</span>
                      </div>
                    </div>
                  </div>

                  <div className="stu-depts">
                    <div className="stu-depts-head">
                      <h4>Our Team Divisions &amp; Core Capabilities</h4>
                      <span className="small muted">{Object.keys(DEPARTMENTS).length} specialized groups working under one roof</span>
                    </div>
                    <div className="stu-depts-grid">
                      {Object.entries(DEPARTMENTS).map(([dept, roles]) => (
                        <div key={dept} className="stu-dept-col">
                          <div className="stu-dept-top">
                            <strong>{dept}</strong>
                            <span className="stu-dept-cnt">{roles.length} roles</span>
                          </div>
                          <p className="stu-dept-roles">{roles.join(" · ")}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
            </div>
          )}

          {tab === "course" && (
            <StudentCoursesPanel
              me={me}
              courses={courses}
              progressList={progressList}
              purchases={purchases}
              batchSupport={batchSupport}
              onReload={reloadOverview}
            />
          )}

          {tab === "ai" && <AiAssistantPanel me={me} />}

          {tab === "leaderboard" && (() => {
            const isStreakMode = lbTab === "streak";
            const isMcqMode = lbTab === "mcq";
            const activeMcqCourseId =
              enrolledCoursesOrdered.length > 0
                ? selectedMcqCourseId || lastEnrolledCourseId
                : "";
            const activeMcqCourse =
              enrolledCoursesOrdered.find((c) => String(c.id) === activeMcqCourseId) || null;
            const courseMcqRows: Row[] =
              enrolledCoursesOrdered.length === 0
                ? []
                : activeMcqCourseId && Array.isArray(mcqByCourse[activeMcqCourseId])
                  ? mcqByCourse[activeMcqCourseId]
                  : [];
            const myCourseMcqRow =
              courseMcqRows.find((r) => (r.id || r.userId) === me.id) || null;
            const activeSource = isMcqMode
              ? courseMcqRows
              : isStreakMode
                ? streakLeaderboard.length > 0
                  ? streakLeaderboard
                  : [...leaderboard].sort(
                      (a, b) =>
                        Number(b.currentStreak || 0) - Number(a.currentStreak || 0) ||
                        Number(b.longestStreak || 0) - Number(a.longestStreak || 0) ||
                        Number(b.xp || 0) - Number(a.xp || 0)
                    )
                : leaderboard;
            const myIndex = activeSource.findIndex((r) => (r.id || r.userId) === me.id);
            const myRow = myIndex >= 0 ? activeSource[myIndex] : null;
            const visibleRows =
              lbTab === "top10"
                ? activeSource.slice(0, 10)
                : lbTab === "rank" && myIndex >= 0
                  ? activeSource.slice(Math.max(0, myIndex - 2), myIndex + 3)
                  : activeSource;

            const avgXp =
              leaderboard.length > 0
                ? Math.round(leaderboard.reduce((acc, r) => acc + Number(r.xp || 0), 0) / leaderboard.length)
                : 0;
            const topXp = leaderboard[0] ? Number(leaderboard[0].xp || 0) : 0;
            const totalDoneLessons = leaderboard.reduce((acc, r) => acc + Number(r.completedLessons || 0), 0);
            const topStreakVal = streakLeaderboard[0] ? Number(streakLeaderboard[0].currentStreak || 0) : 0;
            const topMcqCorrectVal = courseMcqRows[0] ? Number(courseMcqRows[0].totalCorrect || 0) : 0;

            const trackMeta = (trackName: string) => {
              const t = (trackName || "").toLowerCase();
              if (t.includes("react") || t.includes("full")) return { glyph: "</>", bg: "#2563eb" };
              if (t.includes("ui") || t.includes("ux") || t.includes("design") || t.includes("tailwind"))
                return { glyph: "🎨", bg: "#7c3aed" };
              if (t.includes("node") || t.includes("backend")) return { glyph: "JS", bg: "#16a34a" };
              if (t.includes("next") || t.includes("seo")) return { glyph: "N", bg: "#0f172a" };
              return { glyph: "🌐", bg: "#0284c7" };
            };

            return (
              <div className="lb-shell">
                {/* 1. Leaderboard Hero Banner */}
                <section className="lb-hero" aria-label="Student Leaderboard overview">
                  <div className="lb-hero-trophy" aria-hidden="true">
                    <svg viewBox="0 0 110 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M24 82C13 68 12 48 20 32" stroke="#facc15" strokeWidth="4" strokeLinecap="round" strokeDasharray="5 6" />
                      <path d="M86 82C97 68 98 48 90 32" stroke="#facc15" strokeWidth="4" strokeLinecap="round" strokeDasharray="5 6" />
                      <path d="M35 18H75V42C75 55 66 65 55 65C44 65 35 55 35 42V18Z" fill="url(#lbTrophyGrad)" />
                      <path d="M35 24H25C22 24 20 26 20 29V34C20 41 25.5 46 32.5 46H36" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
                      <path d="M75 24H85C88 24 90 26 90 29V34C90 41 84.5 46 77.5 46H74" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
                      <rect x="49" y="64" width="12" height="14" fill="#d97706" />
                      <rect x="37" y="77" width="36" height="12" rx="4" fill="#b45309" />
                      <circle cx="55" cy="37" r="9" fill="#fef08a" opacity="0.92" />
                      <path d="M55 31L57 35L61 35.6L58 38.4L58.7 42.5L55 40.5L51.3 42.5L52 38.4L49 35.6L53 35L55 31Z" fill="#d97706" />
                      <defs>
                        <linearGradient id="lbTrophyGrad" x1="35" y1="18" x2="75" y2="65" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#fde047" />
                          <stop offset="1" stopColor="#f59e0b" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>

                  <div className="lb-hero-copy">
                    <h2>
                      {isMcqMode
                        ? "MCQ Quiz Leaderboard"
                        : isStreakMode
                          ? "Daily Streak Leaderboard"
                          : "Student Leaderboard"}{" "}
                      <span aria-hidden="true">{isMcqMode ? "🧠" : isStreakMode ? "🔥" : "👑"}</span>
                    </h2>
                    <p>
                      {isMcqMode
                        ? activeMcqCourse
                          ? `Showing MCQ leaderboard for "${activeMcqCourse.title}". Every correct MCQ answer adds up!`
                          : "Enroll in a course or batch and take MCQ quizzes to compete on its MCQ Leaderboard."
                        : isStreakMode
                          ? "Watch a course video daily to grow your streak and climb the Streak Leaderboard!"
                          : "Complete lessons and earn XP to boost your rank!"}
                    </p>
                  </div>

                  <div className="lb-hero-right">
                    <svg className="lb-hero-arrow-bg" viewBox="0 0 120 90" fill="none" aria-hidden="true">
                      <path d="M12 72L42 46L62 56L102 18" stroke="rgba(255,255,255,0.2)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M84 18H102V36" stroke="rgba(255,255,255,0.2)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="lb-top-pill">
                      <span aria-hidden="true">{isMcqMode ? "✅" : isStreakMode ? "🔥" : "📊"}</span>{" "}
                      {isMcqMode
                        ? `Top Score: ${topMcqCorrectVal} Correct`
                        : isStreakMode
                          ? `Top Streak: ${topStreakVal}d`
                          : "Top Learners"}
                    </span>
                    <span className="lb-hero-note">
                      {isMcqMode
                        ? "Course & Batch MCQ Rankings!"
                        : isStreakMode
                          ? "Consistency Builds Mastery!"
                          : "Build Your Skills, Reach the Top!"}
                    </span>
                  </div>
                </section>

                {/* 1B. Hidden Leaderboard Notice */}
                {me.studentSettings?.hideFromLeaderboard && (
                  <div className="stu-lb-hidden-notice">
                    <div>
                      <strong>🙈 Your profile is currently hidden from the Leaderboard</strong>
                      <span>Enable Leaderboard visibility in Settings anytime to appear in public rankings.</span>
                    </div>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setTab("settings");
                        window.location.hash = "#/student/settings";
                      }}
                    >
                      ⚙️ Open Settings
                    </button>
                  </div>
                )}

                {/* 2. Section Navigation (Mobile Dropdown + Desktop Pill Tabs) */}
                <div className="lb-nav-anchor" ref={lbTableTopRef}>
                  {/* Mobile-only dropdown selector (hidden on PC > 768px) */}
                  <div className="lb-mobile-select-wrap">
                    <div className="lb-mobile-select-box">
                      <select
                        className="lb-mobile-select"
                        aria-label="Select leaderboard section"
                        value={lbTab}
                        onChange={(e) => {
                          const next = e.target.value as "all" | "mcq" | "streak" | "top10" | "rank" | "stats";
                          setLbTab(next);
                          if (next === "mcq") reloadOverview();
                        }}
                      >
                        <option value="all">🏆 Leaderboard</option>
                        <option value="mcq">❓ MCQ Leaderboard</option>
                        <option value="streak">🔥 Streak Leaderboard</option>
                        <option value="top10">⭐ Top 10</option>
                        <option value="rank">👤 Your Rank</option>
                        <option value="stats">📊 Statistics</option>
                      </select>
                      <span className="lb-mobile-select-caret" aria-hidden="true">▾</span>
                    </div>
                  </div>

                  {/* Desktop Pill Navigation Tabs (untouched on PC > 768px) */}
                  <div className="lb-tabs" role="tablist" aria-label="Leaderboard sections">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={lbTab === "all"}
                      className={`lb-tab ${lbTab === "all" ? "on" : ""}`}
                      onClick={() => setLbTab("all")}
                    >
                      <span aria-hidden="true">🏆</span> Leaderboard
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={lbTab === "mcq"}
                      className={`lb-tab ${lbTab === "mcq" ? "on" : ""}`}
                      onClick={() => {
                        setLbTab("mcq");
                        reloadOverview();
                      }}
                    >
                      <span aria-hidden="true">❓</span> MCQ Leaderboard
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={lbTab === "streak"}
                      className={`lb-tab ${lbTab === "streak" ? "on" : ""}`}
                      onClick={() => setLbTab("streak")}
                    >
                      <span aria-hidden="true">🔥</span> Streak Leaderboard
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={lbTab === "top10"}
                      className={`lb-tab ${lbTab === "top10" ? "on" : ""}`}
                      onClick={() => setLbTab("top10")}
                    >
                      <span aria-hidden="true">⭐</span> Top 10
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={lbTab === "rank"}
                      className={`lb-tab ${lbTab === "rank" ? "on" : ""}`}
                      onClick={() => setLbTab("rank")}
                    >
                      <span aria-hidden="true">👤</span> Your Rank
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={lbTab === "stats"}
                      className={`lb-tab ${lbTab === "stats" ? "on" : ""}`}
                      onClick={() => setLbTab("stats")}
                    >
                      <span aria-hidden="true">📊</span> Statistics
                    </button>
                  </div>
                </div>

                {/* 2B. Course / Batch Dropdown Selector for MCQ Leaderboard */}
                {isMcqMode && enrolledCoursesOrdered.length > 0 && (
                  <div className="lb-mcq-course-bar">
                    <div className="lb-mcq-course-meta">
                      <span className="lb-mcq-course-k">
                        🎓 Course / Batch ({enrolledCoursesOrdered.length})
                      </span>
                    </div>
                    <div className="lb-mobile-select-box lb-mcq-course-select-box">
                      <select
                        className="lb-mobile-select lb-mcq-course-select"
                        aria-label="Select enrolled course or batch for MCQ Leaderboard"
                        value={activeMcqCourseId}
                        onChange={(e) => setSelectedMcqCourseId(e.target.value)}
                      >
                        {enrolledCoursesOrdered.map((c) => {
                          const isBatch =
                            String(c.courseType || c.type || "").toLowerCase() === "batch" ||
                            Boolean(c.batchName || c.batchCode);
                          const tag = isBatch ? "Batch" : "Course";
                          const isLatest = String(c.id) === lastEnrolledCourseId;
                          return (
                            <option key={String(c.id)} value={String(c.id)}>
                              {c.title} ({tag}){isLatest ? " • Latest" : ""}
                            </option>
                          );
                        })}
                      </select>
                      <span className="lb-mobile-select-caret" aria-hidden="true">▾</span>
                    </div>
                  </div>
                )}

                {/* 3A-0. Course / Batch MCQ Leaderboard Spotlight */}
                {isMcqMode && enrolledCoursesOrdered.length > 0 && (
                  <div className="card lb-rank-spotlight">
                    <div className="lb-rank-spot-left">
                      <Avatar user={me} size={46} />
                      <div>
                        <strong>
                          {activeMcqCourse ? `${activeMcqCourse.title}: ` : ""}
                          ✅ {Number(myCourseMcqRow?.totalCorrect || 0)} Correct Answers
                          {myCourseMcqRow?.mcqRank ? ` · Rank #${myCourseMcqRow.mcqRank}` : ""}
                        </strong>
                        <p className="muted small" style={{ margin: "2px 0 0" }}>
                          {Number(myCourseMcqRow?.quizzesTaken || 0) > 0
                            ? `${myCourseMcqRow?.quizzesTaken} Quiz${Number(myCourseMcqRow?.quizzesTaken) === 1 ? "" : "zes"} completed · ${myCourseMcqRow?.totalCorrect}/${myCourseMcqRow?.totalQuestions} answers correct (${myCourseMcqRow?.accuracyPct || 0}% accuracy) in this course.`
                            : "Take MCQ tests in this course or batch to appear on its MCQ Leaderboard!"}
                        </p>
                      </div>
                    </div>
                    <span className="lb-mcq-pill">
                      <span aria-hidden="true">✅</span> {Number(myCourseMcqRow?.totalCorrect || 0)} Correct
                    </span>
                  </div>
                )}

                {/* 3A. Streak Spotlight Strip (shown on Streak Leaderboard tab) */}
                {isStreakMode && (
                  <div className="card lb-rank-spotlight">
                    <div className="lb-rank-spot-left">
                      <Avatar user={me} size={46} />
                      <div>
                        <strong>
                          Your Daily Streak: 🔥 {Number(streak?.currentStreak || 0)} Days
                          {myRow?.streakRank ? ` · Streak Rank #${myRow.streakRank}` : ""}
                        </strong>
                        <p className="muted small" style={{ margin: "2px 0 0" }}>
                          Best Streak: {Number(streak?.longestStreak || 0)} days · Active Days:{" "}
                          {Number(streak?.totalActiveDays || 0)} · Watch 1 course video daily to keep rising!
                        </p>
                      </div>
                    </div>
                    <span className="lb-streak-pill">
                      <span aria-hidden="true">🔥</span> {Number(streak?.currentStreak || 0)} Day Streak
                    </span>
                  </div>
                )}

                {/* 3B. Your Rank Spotlight Strip (shown on Your Rank tab) */}
                {lbTab === "rank" && (
                  <div className="card lb-rank-spotlight">
                    <div className="lb-rank-spot-left">
                      <Avatar user={me} size={46} />
                      <div>
                        <strong>Your Current Standing: Rank #{myRow?.rank ?? stats.rank ?? 1}</strong>
                        <p className="muted small" style={{ margin: "2px 0 0" }}>
                          {myRow
                            ? myRow.rank === 1
                              ? "You are leading the academy! Keep completing lessons to stay #1."
                              : `Earn ${Math.max(10, topXp - Number(myRow.xp || 0))} more XP to reach the #1 spot.`
                            : "Complete your first lesson in Courses to climb the leaderboard."}
                        </p>
                      </div>
                    </div>
                    <span className="lb-xp-pill">
                      <span aria-hidden="true">⭐</span> {myRow?.xp ?? stats.totalXp ?? 0} XP
                    </span>
                  </div>
                )}

                {/* 3C. Statistics Summary View */}
                {lbTab === "stats" && (
                  <div className="lb-stats-grid">
                    <div className="card lb-stat-box">
                      <span className="lb-stat-k">Total Learners</span>
                      <strong className="lb-stat-v">{leaderboard.length}</strong>
                    </div>
                    <div className="card lb-stat-box">
                      <span className="lb-stat-k">Top XP Score</span>
                      <strong className="lb-stat-v">{topXp} XP</strong>
                    </div>
                    <div className="card lb-stat-box">
                      <span className="lb-stat-k">Top Daily Streak</span>
                      <strong className="lb-stat-v">🔥 {topStreakVal} Days</strong>
                    </div>
                    <div className="card lb-stat-box">
                      <span className="lb-stat-k">Average XP</span>
                      <strong className="lb-stat-v">{avgXp} XP</strong>
                    </div>
                    <div className="card lb-stat-box">
                      <span className="lb-stat-k">Total Completed Lessons</span>
                      <strong className="lb-stat-v">{totalDoneLessons}</strong>
                    </div>
                  </div>
                )}

                {/* 4. Purple-Header Leaderboard Table */}
                <div className="lb-table-card">
                  <div className="lb-table-scroll">
                    <table className={`lb-tbl ${!isMcqMode && !isStreakMode ? "is-3col" : ""}`}>
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Student</th>
                          {isMcqMode && <th>Quizzes Taken</th>}
                          {(isMcqMode || isStreakMode) && (
                            <th className="is-center">
                              {isMcqMode ? "Accuracy / Answered" : "Best Streak / Active"}
                            </th>
                          )}
                          <th className="is-right">
                            {isMcqMode ? "Total Correct MCQs" : isStreakMode ? "Daily Streak" : "XP Points"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={isMcqMode ? 5 : isStreakMode ? 4 : 3}
                              className="muted"
                              style={{ textAlign: "center", padding: 28 }}
                            >
                              {isMcqMode
                                ? enrolledCoursesOrdered.length === 0
                                  ? "No enrolled course or batch yet. Enroll in a course or batch to see its MCQ Leaderboard."
                                  : `No MCQ quiz results yet for "${activeMcqCourse?.title || "this course"}". Complete an MCQ test in this course to appear here!`
                                : "No leaderboard entries found yet."}
                            </td>
                          </tr>
                        ) : (
                          visibleRows.map((row, idx) => {
                            const isMe = (row.id || row.userId) === me.id;
                            const rankVal = isMcqMode
                              ? Number(row.mcqRank ?? idx + 1)
                              : isStreakMode
                                ? Number(row.streakRank ?? idx + 1)
                                : Number(row.rank || idx + 1);
                            const isFirst = rankVal === 1;
                            return (
                              <tr
                                key={row.id || row.userId || idx}
                                className={`${isFirst ? "is-first" : ""} ${isMe ? "is-me" : ""}`}
                              >
                                <td>
                                  {rankVal === 1 ? (
                                    <span className="lb-medal is-gold" title="Rank 1">🥇</span>
                                  ) : rankVal === 2 ? (
                                    <span className="lb-medal is-silver" title="Rank 2">🥈</span>
                                  ) : rankVal === 3 ? (
                                    <span className="lb-medal is-bronze" title="Rank 3">🥉</span>
                                  ) : (
                                    <strong className="lb-rank-num">#{rankVal}</strong>
                                  )}
                                </td>
                                <td>
                                  <div className="lb-stu-cell">
                                    <Avatar user={{ name: row.name, photo: row.photo }} size={34} />
                                    <div>
                                      <span className="lb-stu-name">{row.name}</span>
                                      {isMcqMode && row.studentCode && !row.anonymous && (
                                        <div className="muted small" style={{ fontSize: "0.72rem" }}>
                                          ID: {row.studentCode}
                                        </div>
                                      )}
                                    </div>
                                    {isMe && <span className="lb-you-pill">You</span>}
                                  </div>
                                </td>
                                {isMcqMode && (
                                  <td>
                                    <span className="lb-lessons-num">
                                      📝 {Number(row.quizzesTaken || 0)} Quiz{Number(row.quizzesTaken || 0) === 1 ? "" : "zes"}
                                    </span>
                                  </td>
                                )}
                                {(isMcqMode || isStreakMode) && (
                                  <td className="is-center">
                                    {isMcqMode ? (
                                      <span className="lb-lessons-num">
                                        {Number(row.accuracyPct || 0)}% ({Number(row.totalCorrect || 0)}/{Number(row.totalQuestions || 0)})
                                      </span>
                                    ) : (
                                      <span className="lb-lessons-num">
                                        🏆 {Number(row.longestStreak || 0)}d · 📅 {Number(row.activeDays || 0)}d
                                      </span>
                                    )}
                                  </td>
                                )}
                                <td className="is-right">
                                  <div className="lb-xp-wrap">
                                    {isMcqMode ? (
                                      <span className="lb-mcq-pill">
                                        <span aria-hidden="true">✅</span> {Number(row.totalCorrect || 0)} Correct
                                      </span>
                                    ) : isStreakMode ? (
                                      <>
                                        <span className="lb-streak-pill">
                                          <span aria-hidden="true">🔥</span> {Number(row.currentStreak || 0)} Day Streak
                                        </span>
                                        <span className="small muted">{row.xp} XP</span>
                                      </>
                                    ) : (
                                      <>
                                        {Number(row.currentStreak || 0) > 0 && (
                                          <span className="lb-streak-mini" title="Current Daily Streak">
                                            🔥 {row.currentStreak}d
                                          </span>
                                        )}
                                        <span className="lb-xp-pill">
                                          <span aria-hidden="true">⭐</span> {row.xp} XP
                                        </span>
                                      </>
                                    )}
                                    {isFirst && (
                                      <span className="lb-row-crown" aria-hidden="true" title="Academy Leader">👑</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 5. Bottom Motivational Footer Banner */}
                <section className="lb-footer-banner" aria-label="Leaderboard motivation">
                  <div className="lb-footer-left">
                    <span className="lb-footer-chart" aria-hidden="true">📈</span>
                    <div>
                      <strong>Keep learning, keep coding!</strong>
                      <p>Your hard work will take you to the top.</p>
                    </div>
                  </div>
                  <div className="lb-footer-right">
                    <svg className="lb-footer-cup" viewBox="0 0 60 60" fill="none" aria-hidden="true">
                      <path d="M18 14H42V29C42 36.5 36.6 42 30 42C23.4 42 18 36.5 18 29V14Z" fill="#7c3aed" />
                      <path d="M18 18H12C10.5 18 9 19.5 9 21V24C9 28 12.5 31 16.5 31H18" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" />
                      <path d="M42 18H48C49.5 18 51 19.5 51 21V24C51 28 47.5 31 43.5 31H42" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" />
                      <rect x="27" y="42" width="6" height="8" fill="#6d28d9" />
                      <rect x="20" y="49" width="20" height="6" rx="2" fill="#5b21b6" />
                      <circle cx="30" cy="26" r="4" fill="#ddd6fe" />
                    </svg>
                    <button
                      type="button"
                      className="lb-footer-btn"
                      onClick={() => {
                        setLbTab("all");
                        lbTableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      View Full Leaderboard →
                    </button>
                  </div>
                </section>
              </div>
            );
          })()}

          {tab === "order" && (
            <OrdersPanel
              me={me}
              onOpenCourse={() => {
                setTab("course");
                window.location.hash = "#/student/course";
              }}
            />
          )}

          {tab === "profile" && (
            <div className="prof-shell">
              {/* 1. Student Profile Gradient Hero Banner */}
              <section className="prof-hero" aria-label="Student Profile header">
                <div className="prof-hero-left">
                  <div className="prof-hero-av-wrap">
                    <div className="prof-hero-av">
                      <Avatar user={{ name: me.name, photo }} size={86} />
                    </div>
                    <button
                      type="button"
                      className="prof-hero-cam"
                      onClick={() => profilePhotoInputRef.current?.click()}
                      title="Change profile photo"
                      aria-label="Change profile photo"
                    >
                      📷
                    </button>
                  </div>

                  <div className="prof-hero-copy">
                    <h2>
                      Student <span>Profile</span>
                    </h2>
                    <p>Manage your personal information and keep your profile up to date.</p>
                  </div>
                </div>

                <div className="prof-hero-right" aria-hidden="true">
                  <span className="prof-hero-quote">
                    Dream Big,
                    <br />
                    Learn More...
                  </span>
                  <svg className="prof-hero-scene" viewBox="0 0 180 110" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Laptop */}
                    <g transform="translate(8, 22)">
                      <rect x="12" y="0" width="96" height="62" rx="7" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2" />
                      <rect x="18" y="6" width="84" height="50" rx="4" fill="#1d4ed8" />
                      <text x="60" y="37" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800" fontFamily="monospace">&lt;/&gt;</text>
                      <rect x="0" y="62" width="120" height="9" rx="4.5" fill="#e2e8f0" />
                    </g>
                    {/* Potted Plant */}
                    <g transform="translate(128, 36)">
                      <path d="M18 32C12 20 8 10 14 2C20 10 22 22 20 32Z" fill="#22c55e" />
                      <path d="M20 32C20 20 26 8 32 4C32 14 27 24 22 32Z" fill="#16a34a" />
                      <path d="M16 32C8 24 2 18 4 12C10 15 15 24 18 32Z" fill="#4ade80" />
                      <rect x="7" y="32" width="26" height="26" rx="4" fill="#f8fafc" />
                      <rect x="5" y="30" width="30" height="5" rx="2.5" fill="#e2e8f0" />
                    </g>
                  </svg>
                </div>
              </section>

              {/* 1B. GitHub-Style Daily Learning Streak Heatmap (Main Student Profile Only) */}
              <StudentStreakHeatmap streak={streak} />

              {/* 2. Main Profile Card (Form + Profile Tips Sidebar) */}
              <section className="card prof-card" aria-label="Profile Information">
                <div className="prof-card-head">
                  <div className="prof-head-left">
                    <span className="prof-head-badge" aria-hidden="true">👤</span>
                    <div>
                      <h3>Profile Information</h3>
                      <p>Your personal details are shown below. You can update them anytime.</p>
                    </div>
                  </div>
                  <div className="prof-head-rule" aria-hidden="true" />
                  <button
                    type="button"
                    className="prof-add-portfolio-btn"
                    onClick={() => {
                      setTab("portfolio");
                      window.location.hash = "#/student/portfolio";
                    }}
                  >
                    ✨ Portfolio Add
                    {me.publicProfileStatus === "approved" && (
                      <span className="prof-port-badge is-live">Live</span>
                    )}
                    {me.publicProfileStatus === "pending" && (
                      <span className="prof-port-badge is-pending">Pending</span>
                    )}
                  </button>
                </div>

                <div className="prof-body">
                  <form className="prof-form" onSubmit={saveStudentProfile}>
                    {/* Hidden real file input */}
                    <input
                      ref={profilePhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={onPhotoFile}
                      className="prof-sr-file"
                      aria-label="Upload profile photo"
                    />

                    {/* Profile Photo Upload Row */}
                    <div className="prof-photo-row">
                      <div className="prof-photo-av">
                        <Avatar user={{ name: me.name, photo }} size={68} />
                      </div>
                      <div className="prof-photo-picker">
                        <label className="prof-photo-lbl">Profile photo</label>
                        <button
                          type="button"
                          className="prof-file-btn"
                          onClick={() => profilePhotoInputRef.current?.click()}
                        >
                          <span className="prof-choose-tag">📁 Choose File</span>
                          <span className="prof-file-name">{photoFileName || "No file chosen"}</span>
                        </button>
                        <span className="prof-file-hint">JPG, PNG (Max 2MB)</span>
                      </div>
                    </div>

                    {/* Paired 2-Column Essential Contact & CV Fields */}
                    <div className="prof-grid">
                      <div className="prof-row-field">
                        <label htmlFor="prof-name">Full name</label>
                        <div className="prof-input-wrap">
                          <span className="prof-in-ic" aria-hidden="true">👤</span>
                          <input
                            ref={profileNameInputRef}
                            id="prof-name"
                            name="name"
                            defaultValue={me.name}
                            required
                          />
                        </div>
                      </div>

                      <div className="prof-row-field">
                        <label htmlFor="prof-email">Email</label>
                        <div className="prof-input-wrap is-readonly">
                          <span className="prof-in-ic" aria-hidden="true">✉️</span>
                          <input id="prof-email" value={me.email} readOnly disabled />
                        </div>
                      </div>

                      <div className="prof-row-field">
                        <label htmlFor="prof-phone">Phone number</label>
                        <div className="prof-input-wrap">
                          <span className="prof-in-ic" aria-hidden="true">📞</span>
                          <input id="prof-phone" name="phone" defaultValue={me.phone ?? ""} placeholder="Phone number" />
                        </div>
                      </div>

                      <div className="prof-row-field">
                        <label htmlFor="prof-whatsapp">WhatsApp number</label>
                        <div className="prof-input-wrap">
                          <span className="prof-in-ic" aria-hidden="true">💬</span>
                          <input
                            id="prof-whatsapp"
                            name="whatsapp"
                            defaultValue={me.whatsapp ?? ""}
                            placeholder="+880 1XXX-XXXXXX"
                          />
                        </div>
                      </div>

                      <div className="prof-row-field" style={{ gridColumn: "1 / -1" }}>
                        <label htmlFor="prof-cv">CV URL</label>
                        <div className="prof-input-wrap">
                          <span className="prof-in-ic" aria-hidden="true">📄</span>
                          <input
                            id="prof-cv"
                            name="cvUrl"
                            defaultValue={me.cvUrl ?? ""}
                            placeholder="https://drive.google.com/..."
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bio Full Width */}
                    <div className="prof-bio-field">
                      <div className="prof-label-row">
                        <label htmlFor="prof-bio">Bio (max {BIO_MAX_WORDS} words)</label>
                        <span
                          className={`prof-word-counter ${
                            countWords(profileBio) >= BIO_MAX_WORDS || profileBio.length >= BIO_MAX_CHARS
                              ? "full"
                              : countWords(profileBio) >= BIO_MAX_WORDS - 8
                                ? "near"
                                : ""
                          }`}
                        >
                          {countWords(profileBio)}/{BIO_MAX_WORDS} words · {profileBio.length}/{BIO_MAX_CHARS}
                        </span>
                      </div>
                      <div className="prof-textarea-wrap">
                        <span className="prof-in-ic" aria-hidden="true">📝</span>
                        <textarea
                          id="prof-bio"
                          name="bio"
                          rows={3}
                          maxLength={BIO_MAX_CHARS}
                          value={profileBio}
                          onChange={(e) => setProfileBio(clampWordsAndChars(e.target.value, BIO_MAX_WORDS, BIO_MAX_CHARS))}
                          placeholder="Write a short bio about yourself…"
                        />
                      </div>
                    </div>

                    {/* Social Profiles Section */}
                    <div className="prof-section-box">
                      <div className="prof-sec-head">
                        <h4>🌐 Social Profiles</h4>
                        <span>Link your developer &amp; social accounts</span>
                      </div>
                      <div className="prof-grid">
                        <div className="prof-row-field">
                          <label htmlFor="prof-fb">Facebook URL</label>
                          <div className="prof-input-wrap">
                            <span className="prof-in-ic" aria-hidden="true">f</span>
                            <input
                              id="prof-fb"
                              name="facebook"
                              defaultValue={me.social?.facebook ?? ""}
                              placeholder="https://facebook.com/username"
                            />
                          </div>
                        </div>

                        <div className="prof-row-field">
                          <label htmlFor="prof-x">X (Twitter) URL</label>
                          <div className="prof-input-wrap">
                            <span className="prof-in-ic" aria-hidden="true">𝕏</span>
                            <input
                              id="prof-x"
                              name="x"
                              defaultValue={me.social?.x ?? me.social?.twitter ?? ""}
                              placeholder="https://x.com/username"
                            />
                          </div>
                        </div>

                        <div className="prof-row-field">
                          <label htmlFor="prof-ig">Instagram URL</label>
                          <div className="prof-input-wrap">
                            <span className="prof-in-ic" aria-hidden="true">📸</span>
                            <input
                              id="prof-ig"
                              name="instagram"
                              defaultValue={me.social?.instagram ?? ""}
                              placeholder="https://instagram.com/username"
                            />
                          </div>
                        </div>

                        <div className="prof-row-field">
                          <label htmlFor="prof-gh">GitHub URL</label>
                          <div className="prof-input-wrap">
                            <span className="prof-in-ic" aria-hidden="true">💻</span>
                            <input
                              id="prof-gh"
                              name="github"
                              defaultValue={me.social?.github || me.portfolio || ""}
                              placeholder="https://github.com/username"
                            />
                          </div>
                        </div>

                        <div className="prof-row-field">
                          <label htmlFor="prof-li">LinkedIn URL</label>
                          <div className="prof-input-wrap">
                            <span className="prof-in-ic" aria-hidden="true">in</span>
                            <input
                              id="prof-li"
                              name="linkedin"
                              defaultValue={me.social?.linkedin ?? ""}
                              placeholder="https://linkedin.com/in/username"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <button type="submit" className="prof-save-btn" disabled={savingProfile}>
                        💾 {savingProfile ? "Saving..." : "Save Profile →"}
                      </button>
                    </div>
                  </form>

                  {/* Right Sidebar: Profile Tips Card */}
                  <aside className="prof-tips-card" aria-label="Profile tips">
                    <div className="prof-tips-trophy" aria-hidden="true">
                      <svg viewBox="0 0 96 86" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M28 14H68V36C68 47 59 56 48 56C37 56 28 47 28 36V14Z" fill="url(#profTipTrophy)" />
                        <path d="M28 20H19C16 20 14 22 14 25V29C14 35 19 40 25.5 40H28" stroke="#f59e0b" strokeWidth="3.8" strokeLinecap="round" />
                        <path d="M68 20H77C80 20 82 22 82 25V29C82 35 77 40 70.5 40H68" stroke="#f59e0b" strokeWidth="3.8" strokeLinecap="round" />
                        <rect x="43" y="55" width="10" height="12" fill="#d97706" />
                        <rect x="33" y="66" width="30" height="10" rx="3.5" fill="#b45309" />
                        <path d="M48 24L51 30L57.5 31L52.8 35.5L54 42L48 38.8L42 42L43.2 35.5L38.5 31L45 30L48 24Z" fill="#fef9c3" />
                        <circle cx="14" cy="14" r="3" fill="#facc15" />
                        <circle cx="82" cy="14" r="3.5" fill="#a855f7" />
                        <circle cx="80" cy="48" r="2.5" fill="#38bdf8" />
                        <defs>
                          <linearGradient id="profTipTrophy" x1="28" y1="14" x2="68" y2="56" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#fde047" />
                            <stop offset="1" stopColor="#f59e0b" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                    <h4>Profile Tips</h4>
                    <ul className="prof-tips-list">
                      <li><span>✓</span> Add a profile photo</li>
                      <li><span>✓</span> Write a short bio</li>
                      <li><span>✓</span> Build your Portfolio page</li>
                      <li><span>✓</span> Apply for public link</li>
                    </ul>
                    <div className="prof-tips-quote">
                      “A complete profile helps you get better mentorship!”
                    </div>
                  </aside>
                </div>
              </section>
            </div>
          )}

          {tab === "portfolio" && (
            <StudentPortfolioBuilder
              me={me}
              onUpdateMe={onUpdateMe}
              reloadOverview={reloadOverview}
              onBackToProfile={() => {
                setTab("profile");
                window.location.hash = "#/student/profile";
              }}
            />
          )}

          {tab === "settings" && (
            <StudentSettingsPanel
              me={me}
              onUpdateMe={onUpdateMe}
              reloadOverview={reloadOverview}
              onOpenPortfolio={() => {
                setTab("portfolio");
                window.location.hash = "#/student/portfolio";
              }}
              changePassword={changePassword}
              logoutAll={logoutAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}

const PRESET_TRACKS = [
  "Frontend Engineering",
  "Backend & APIs",
  "Full-Stack Engineering",
  "UI/UX & Product Design",
  "Mobile Development",
  "Growth & SEO",
];

const PRESET_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const ADMIN_COURSE_BANNERS: Record<string, string> = {
  react: heroArchImg,
  ui: heroTeamImg,
  node: schoolPortalImg,
  seo: heroCommerceImg,
  live_fullstack: studentBannerImg,
  live_ui: aboutStudioImg,
};

function resolveAdminCourseBanner(course: Row | undefined, isBatch: boolean): string {
  const custom = safeImg(course?.banner);
  if (custom) return custom;
  const key = String(course?.bannerKey || "").trim();
  if (key && ADMIN_COURSE_BANNERS[key]) return ADMIN_COURSE_BANNERS[key];
  return isBatch ? studentBannerImg : heroArchImg;
}

function normalizeCourseWebUrl(raw: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.startsWith("/") || /^data:image\//i.test(s)) return s;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s) && /^[^\s/]+\.[^\s/]+/.test(s)) {
    return `https://${s}`;
  }
  return s;
}

export function AdminCoursesPanel({ me }: { me: User }) {
  const [courses, reloadCourses, setCourses] = useLoad<Row[]>("/admin/courses", []);
  const [allMembers] = useLoad<Row[]>("/members", []);
  const teamMembers = allMembers.filter((u) => u && u.role !== "client" && u.role !== "student");
  const isMentorOnlyScope = me.role !== "super_admin" && me.courseMentorOnly !== false;
  const canCreateCourses = can(me, "courses", "c") && !isMentorOnlyScope;
  const canUpdateCourses = can(me, "courses", "u");
  const canDeleteCourses = can(me, "courses", "d");
  const canManageGuardPass = !isMentorOnlyScope && can(me, "courses", "u");
  const [guardStatus, reloadGuardStatus] = useLoad<{ configured: boolean; viaEnv: boolean }>(
    "/admin/course-guard/status",
    { configured: false, viaEnv: false }
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [verifiedActionPassword, setVerifiedActionPassword] = useState("");
  const [guardModal, setGuardModal] = useState<{
    mode: "setup" | "verify" | "change";
    pendingAction?: {
      type: "edit" | "delete" | "reverify" | "deleteModule" | "deleteFolder" | "deleteVideo";
      course?: Row;
      moduleId?: string;
      folderId?: string;
      lesson?: Row;
      label?: string;
    };
  } | null>(null);
  const [guardPass, setGuardPass] = useState("");
  const [guardNextPass, setGuardNextPass] = useState("");
  const [guardConfirmPass, setGuardConfirmPass] = useState("");
  const [guardErr, setGuardErr] = useState("");
  const [guardBusy, setGuardBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const backdropDownRef = useRef<EventTarget | null>(null);
  const addContentFormRef = useRef<HTMLFormElement | null>(null);

  const [courseType, setCourseType] = useState<"recorded" | "batch">("recorded");
  const [title, setTitle] = useState("");
  const [track, setTrack] = useState("");
  const [customTrack, setCustomTrack] = useState("");
  const [level, setLevel] = useState("");
  const [duration, setDuration] = useState("");
  const [courseStartDate, setCourseStartDate] = useState("");
  const [enrollmentLastDate, setEnrollmentLastDate] = useState("");
  const [price, setPrice] = useState("");
  const [instructor, setInstructor] = useState("");
  const [instructorEdited, setInstructorEdited] = useState(false);
  const [mentorsEdited, setMentorsEdited] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [dailySchedule, setDailySchedule] = useState("");
  const [dailyTopic, setDailyTopic] = useState("");
  const [classMeetUrl, setClassMeetUrl] = useState("");
  const [seatsTotal, setSeatsTotal] = useState("");
  const [banner, setBanner] = useState("");
  const [description, setDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [lessonsText, setLessonsText] = useState("");
  const [courseModulesForm, setCourseModulesForm] = useState<
    Array<{ id: string; title: string; createdAt?: string }>
  >([]);
  const [courseFoldersForm, setCourseFoldersForm] = useState<
    Array<{ id: string; moduleId?: string; title: string; extraXp: string; createdAt?: string }>
  >([]);
  const [folderItemsDraft, setFolderItemsDraft] = useState<
    Array<{ id: string; folderId: string; title: string; itemType: "video" | "note" | "input"; videoUrl: string; script: string }>
  >([]);
  const [completionLimitDays, setCompletionLimitDays] = useState("");
  const [completionExtraXp, setCompletionExtraXp] = useState("");
  const [mentorsList, setMentorsList] = useState<CourseMentorItem[]>([]);
  const [supportMentorForm, setSupportMentorForm] = useState({
    name: "",
    role: "",
    specialty: "",
    bio: "",
    hidden: false,
  });

  // Batch & Video Manager state (Batch Info + Modules/Folders + Add/Edit Content + Mentors + Batch Support + Submissions)
  const [managingBatch, setManagingBatch] = useState<Row | null>(null);
  const [batchMgrTab, setBatchMgrTab] = useState<"daily" | "recording" | "mentors" | "support" | "submissions" | "quizResults">("recording");
  const [mgrBatchName, setMgrBatchName] = useState("");
  const [mgrDailySchedule, setMgrDailySchedule] = useState("");
  const [mgrDailyTopic, setMgrDailyTopic] = useState("");
  const [mgrClassMeetUrl, setMgrClassMeetUrl] = useState("");
  const [mgrModules, setMgrModules] = useState<
    Array<{ id: string; title: string; createdAt?: string }>
  >([]);
  const [mgrFolders, setMgrFolders] = useState<
    Array<{
      id: string;
      moduleId: string;
      title: string;
      finishTimeValue: string;
      finishTimeUnit: "hours" | "days";
      extraXp: string;
      createdAt?: string;
    }>
  >([]);
  // Scope navigation inside Add / Manage Content: root -> module edit -> folder edit
  const [mgrScope, setMgrScope] = useState<
    { kind: "root" } | { kind: "module"; moduleId: string } | { kind: "folder"; folderId: string }
  >({ kind: "root" });
  const [mgrCreatePane, setMgrCreatePane] = useState<"none" | "module" | "folder" | "video">("none");
  const [quickMgrModuleName, setQuickMgrModuleName] = useState("");
  const [quickMgrFolderName, setQuickMgrFolderName] = useState("");
  const [quickMgrFolderFinishVal, setQuickMgrFolderFinishVal] = useState("");
  const [quickMgrFolderFinishUnit, setQuickMgrFolderFinishUnit] = useState<"hours" | "days">("days");
  const [quickMgrFolderXp, setQuickMgrFolderXp] = useState("");
  const [editingMgrModuleTitle, setEditingMgrModuleTitle] = useState("");
  const [editingMgrFolderTitle, setEditingMgrFolderTitle] = useState("");
  const [editingMgrFolderFinishVal, setEditingMgrFolderFinishVal] = useState("");
  const [editingMgrFolderFinishUnit, setEditingMgrFolderFinishUnit] = useState<"hours" | "days">("days");
  const [editingMgrFolderXp, setEditingMgrFolderXp] = useState("");
  const [mgrCourseLimitDays, setMgrCourseLimitDays] = useState("");
  const [mgrCourseExtraXp, setMgrCourseExtraXp] = useState("");
  const [mgrSubmissions, setMgrSubmissions] = useState<Row[]>([]);
  const [subFilterTab, setSubFilterTab] = useState<"pending" | "marked">("pending");
  const [subSearch, setSubSearch] = useState("");
  const [activeSubPanel, setActiveSubPanel] = useState<{ id: string; mode: "student" | "submission" } | null>(null);
  const [gradeInputs, setGradeInputs] = useState<Record<string, { mark: string; maxMark: string; feedback: string }>>({});
  const [gradingSubId, setGradingSubId] = useState("");
  const [mgrQuizResults, setMgrQuizResults] = useState<Row[]>([]);
  const [selectedQuizResultId, setSelectedQuizResultId] = useState<string | null>(null);
  const [selectedQuizStudentId, setSelectedQuizStudentId] = useState<string | null>(null);
  const [loadingQuizResults, setLoadingQuizResults] = useState(false);
  const [mgrMentors, setMgrMentors] = useState<CourseMentorItem[]>([]);
  const [mgrSupportMentor, setMgrSupportMentor] = useState({
    name: "",
    role: "",
    specialty: "",
    bio: "",
    hidden: false,
  });
  const [recItemType, setRecItemType] = useState<"video" | "note" | "input" | "quiz">("video");
  const [recCreateMode, setRecCreateMode] = useState<"video" | "assignment" | "quiz">("video");
  const [recShowDesc, setRecShowDesc] = useState(true);
  const [recShowInputBox, setRecShowInputBox] = useState(false);
  const [recShowSchedule, setRecShowSchedule] = useState(false);
  const [recTitle, setRecTitle] = useState("");
  const [recVideoUrl, setRecVideoUrl] = useState("");
  const [recFinishVal, setRecFinishVal] = useState("");
  const [recFinishUnit, setRecFinishUnit] = useState<"hours" | "days">("days");
  const [recDate, setRecDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recDuration, setRecDuration] = useState("60m Recorded");
  const [recXp, setRecXp] = useState("100");
  const [recScript, setRecScript] = useState("");
  const [recInputFields, setRecInputFields] = useState<
    Array<{ id: string; label: string; kind: "text" | "textarea" | "url" | "number"; placeholder: string }>
  >([]);
  const [recQuizQuestions, setRecQuizQuestions] = useState<
    Array<{ id: string; question: string; options: string[]; correctIndex: number }>
  >([]);
  const [recRewardName, setRecRewardName] = useState("Mark");
  const [recRewardTiers, setRecRewardTiers] = useState<
    Array<{ id: string; label: string; startDate: string; endDate: string; amount: string; rewardName: string; unlimited: boolean }>
  >([]);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editRecItemType, setEditRecItemType] = useState<"video" | "note" | "input" | "quiz">("video");
  const [editRecMode, setEditRecMode] = useState<"video" | "assignment" | "quiz">("video");
  const [editRecShowDesc, setEditRecShowDesc] = useState(true);
  const [editRecShowInputBox, setEditRecShowInputBox] = useState(false);
  const [editRecShowSchedule, setEditRecShowSchedule] = useState(false);
  const [editRecTitle, setEditRecTitle] = useState("");
  const [editRecVideoUrl, setEditRecVideoUrl] = useState("");
  const [editRecFinishVal, setEditRecFinishVal] = useState("");
  const [editRecFinishUnit, setEditRecFinishUnit] = useState<"hours" | "days">("days");
  const [editRecDate, setEditRecDate] = useState("");
  const [editRecDuration, setEditRecDuration] = useState("");
  const [editRecXp, setEditRecXp] = useState("100");
  const [editRecScript, setEditRecScript] = useState("");
  const [editRecInputFields, setEditRecInputFields] = useState<
    Array<{ id: string; label: string; kind: "text" | "textarea" | "url" | "number"; placeholder: string }>
  >([]);
  const [editRecQuizQuestions, setEditRecQuizQuestions] = useState<
    Array<{ id: string; question: string; options: string[]; correctIndex: number }>
  >([]);
  const [editRecRewardName, setEditRecRewardName] = useState("Mark");
  const [editRecRewardTiers, setEditRecRewardTiers] = useState<
    Array<{ id: string; label: string; startDate: string; endDate: string; amount: string; rewardName: string; unlimited: boolean }>
  >([]);
  const [batchSupportList, setBatchSupportList] = useState<Row[]>([]);
  const [supportReplies, setSupportReplies] = useState<Record<string, string>>({});
  const [mgrBusy, setMgrBusy] = useState(false);

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setVerifiedActionPassword("");
    setCourseType("recorded");
    setTitle("");
    setTrack("");
    setCustomTrack("");
    setLevel("");
    setDuration("");
    setCourseStartDate("");
    setEnrollmentLastDate("");
    setPrice("");
    setInstructor("");
    setInstructorEdited(false);
    setMentorsEdited(false);
    setBatchName("");
    setDailySchedule("");
    setDailyTopic("");
    setClassMeetUrl("");
    setSeatsTotal("");
    setBanner("");
    setDescription("");
    setFullDescription("");
    setLessonsText("");
    setCourseModulesForm([]);
    setCourseFoldersForm([]);
    setFolderItemsDraft([]);
    setCompletionLimitDays("");
    setCompletionExtraXp("");
    setMentorsList([]);
    setSupportMentorForm({ name: "", role: "", specialty: "", bio: "", hidden: false });
  };

  const openEditCourse = (c: Row) => {
    const cType = c.courseType === "batch" || c.courseType === "live" ? "batch" : "recorded";
    const cTrack = String(c.track || "").trim();
    const isPreset = !cTrack || PRESET_TRACKS.includes(cTrack);
    const cLessons: Row[] = Array.isArray(c.lessons) ? c.lessons : [];
    const cModules: Row[] = Array.isArray(c.modules) ? c.modules : [];
    const cFolders: Row[] = Array.isArray(c.folders) ? c.folders : [];
    const supRaw = c.supportMentor && typeof c.supportMentor === "object" ? (c.supportMentor as Record<string, unknown>) : null;

    setEditingCourseId(c.id);
    setCourseType(cType);
    setTitle(String(c.title || ""));
    setTrack(isPreset ? cTrack : "__custom__");
    setCustomTrack(isPreset ? "" : cTrack);
    setLevel(String(c.level || ""));
    setDuration(String(c.duration || ""));
    setCourseStartDate(String(c.courseStartDate || ""));
    setEnrollmentLastDate(String(c.enrollmentLastDate || ""));
    const rawP = Number(c.price);
    setPrice(Number.isFinite(rawP) && rawP > 0 ? String(rawP) : "");
    setInstructor(String(c.instructor || ""));
    setInstructorEdited(false);
    setMentorsEdited(false);
    setBatchName(String(c.batchName || ""));
    setDailySchedule(String(c.dailySchedule || c.liveSchedule || ""));
    setDailyTopic(String(c.dailyTopic || c.nextSession || ""));
    setClassMeetUrl(String(c.classMeetUrl || c.liveMeetUrl || ""));
    const rawS = Number(c.seatsTotal);
    setSeatsTotal(Number.isFinite(rawS) && rawS > 0 ? String(rawS) : "");
    setBanner(String(c.banner || ""));
    setDescription(String(c.description || "").slice(0, 160));
    setFullDescription(String(c.fullDescription || ""));
    setLessonsText(
      cLessons.length > 0
        ? cLessons.map((l) => String(l.title || "").trim()).filter(Boolean).join("\n")
        : ""
    );
    setCourseModulesForm(
      cModules.map((m: Row) => ({
        id: String(m.id || `mod_${Date.now()}`),
        title: String(m.title || ""),
        createdAt: String(m.createdAt || ""),
      }))
    );
    setCourseFoldersForm(
      cFolders.map((f: Row) => ({
        id: String(f.id || `fld_${Date.now()}`),
        moduleId: String(f.moduleId || ""),
        title: String(f.title || ""),
        extraXp: Number(f.extraXp || 0) > 0 ? String(f.extraXp) : "",
        createdAt: String(f.createdAt || ""),
      }))
    );
    setFolderItemsDraft([]);
    setCompletionLimitDays(Number(c.completionLimitDays || 0) > 0 ? String(c.completionLimitDays) : "");
    setCompletionExtraXp(Number(c.completionExtraXp || 0) > 0 ? String(c.completionExtraXp) : "");
    setMentorsList(resolveCourseMentors(c).map((m) => ({ ...m })));
    setSupportMentorForm(
      supRaw
        ? {
            name: String(supRaw.name ?? ""),
            role: String(supRaw.role ?? ""),
            specialty: String(supRaw.specialty ?? ""),
            bio: String(supRaw.bio ?? ""),
            hidden: Boolean(supRaw.hidden),
          }
        : {
            name: "",
            role: "",
            specialty: "",
            bio: "",
            hidden: false,
          }
    );
    setShowAddModal(true);
  };

  const openGuardModal = (
    mode: "setup" | "verify" | "change",
    pendingAction?: {
      type: "edit" | "delete" | "reverify" | "deleteModule" | "deleteFolder" | "deleteVideo";
      course?: Row;
      moduleId?: string;
      folderId?: string;
      lesson?: Row;
      label?: string;
    }
  ) => {
    setGuardPass("");
    setGuardNextPass("");
    setGuardConfirmPass("");
    setGuardErr("");
    setGuardModal({ mode, pendingAction });
  };

  const requestProtectedAction = (type: "edit" | "delete", course: Row) => {
    openGuardModal(guardStatus.configured ? "verify" : "setup", { type, course });
  };

  useEffect(() => {
    if (!showAddModal && !managingBatch && !guardModal) return;
    const onKey = (ev: globalThis.KeyboardEvent) => {
      if (ev.key === "Escape") {
        if (guardModal) {
          setGuardModal(null);
          return;
        }
        setShowAddModal(false);
        setEditingCourseId(null);
        setVerifiedActionPassword("");
        setManagingBatch(null);
        setEditingVideoId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showAddModal, managingBatch, guardModal]);

  const loadBatchSupport = async (courseId: string) => {
    try {
      const list = await api<Row[]>(`/batch-support?courseId=${encodeURIComponent(courseId)}`);
      if (Array.isArray(list)) setBatchSupportList(list);
    } catch {
      // ignore
    }
  };

  const loadCourseSubmissions = async (courseId: string) => {
    try {
      const list = await api<Row[]>(`/admin/courses/${encodeURIComponent(courseId)}/submissions`);
      if (Array.isArray(list)) setMgrSubmissions(list);
    } catch {
      // ignore
    }
  };

  const formatSubDateTime = (iso: unknown, fallbackDate?: unknown): string => {
    const raw = String(iso || "").trim();
    if (raw) {
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleString("en-US", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      return raw.slice(0, 16).replace("T", " ");
    }
    return String(fallbackDate || "—");
  };

  const extractSafeLinks = (val: string): string[] => {
    const matches = val.match(/https?:\/\/[^\s<>"']+/gi) || [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const rawUrl of matches) {
      const cleaned = rawUrl.replace(/[),.;]+$/, "");
      const safe = safeHref(cleaned);
      if (safe && !seen.has(safe)) {
        seen.add(safe);
        out.push(safe);
      }
    }
    return out;
  };

  const openSubGradeForm = (sub: Row) => {
    setGradeInputs((prev) => {
      if (prev[sub.id]) return prev;
      const defaultMark =
        sub.marked && sub.awardedMark !== null && sub.awardedMark !== undefined
          ? String(sub.awardedMark)
          : "";
      const defaultMax = String(Math.max(1, Number(sub.maxMark || 60)));
      return {
        ...prev,
        [sub.id]: {
          mark: defaultMark,
          maxMark: defaultMax,
          feedback: String(sub.examinerFeedback || ""),
        },
      };
    });
  };

  const saveSubmissionGrade = async (sub: Row) => {
    if (!managingBatch) return;
    const draft = gradeInputs[sub.id] || {
      mark: sub.marked ? String(sub.awardedMark ?? 0) : "",
      maxMark: String(Math.max(1, Number(sub.maxMark || 60))),
      feedback: String(sub.examinerFeedback || ""),
    };
    const numericMark = Number(draft.mark);
    const numericMax = Number(draft.maxMark || sub.maxMark || 60);
    if (draft.mark.trim() === "" || !Number.isFinite(numericMark) || numericMark < 0) {
      err(new Error("Please enter a valid mark (0 or higher)."));
      return;
    }
    if (!Number.isFinite(numericMax) || numericMax <= 0) {
      err(new Error("Please enter a valid maximum mark."));
      return;
    }
    if (numericMark > numericMax) {
      err(new Error(`Mark (${numericMark}) cannot be greater than total mark (${numericMax}).`));
      return;
    }
    setGradingSubId(sub.id);
    try {
      await api(`/admin/courses/${encodeURIComponent(managingBatch.id)}/submissions/grade`, "POST", {
        studentId: sub.studentId,
        lessonId: sub.lessonId,
        mark: numericMark,
        maxMark: numericMax,
        feedback: draft.feedback.trim(),
      });
      await loadCourseSubmissions(managingBatch.id);
      setActiveSubPanel((prev) => (prev && prev.id === sub.id && !sub.marked ? null : prev));
      ok(
        sub.marked
          ? `Mark updated: ${numericMark}/${numericMax} ${sub.rewardName || "Mark"} ✔`
          : `Marked ${numericMark}/${numericMax} ${sub.rewardName || "Mark"} · Moved to Marked ✔`
      );
    } catch (e2) {
      err(e2);
    } finally {
      setGradingSubId("");
    }
  };

  const loadCourseQuizResults = async (courseId: string) => {
    setLoadingQuizResults(true);
    try {
      const res = await api<{ ok: boolean; quizzes?: Row[] }>(
        `/admin/courses/${encodeURIComponent(courseId)}/quiz-results`
      );
      if (Array.isArray(res?.quizzes)) setMgrQuizResults(res.quizzes);
      else setMgrQuizResults([]);
    } catch {
      // ignore
    } finally {
      setLoadingQuizResults(false);
    }
  };

  const syncCourseState = (updatedCourse: Row) => {
    setCourses((prev) => prev.map((c) => (c.id === updatedCourse.id ? updatedCourse : c)));
    setManagingBatch((prev) => (prev && prev.id === updatedCourse.id ? updatedCourse : prev));
  };

  const openBatchManager = (course: Row, initialTab?: "daily" | "recording" | "mentors" | "support" | "submissions" | "quizResults") => {
    const isBatchCourse = course.courseType === "batch" || course.courseType === "live";
    const supRaw =
      course.supportMentor && typeof course.supportMentor === "object"
        ? (course.supportMentor as Record<string, unknown>)
        : null;
    const cModules: Row[] = Array.isArray(course.modules) ? course.modules : [];
    const cFolders: Row[] = Array.isArray(course.folders) ? course.folders : [];
    const mappedModules = cModules.map((m: Row) => ({
      id: String(m.id || `mod_${Date.now()}`),
      title: String(m.title || ""),
      createdAt: String(m.createdAt || ""),
    }));
    const mappedFolders = cFolders.map((f: Row) => ({
      id: String(f.id || `fld_${Date.now()}`),
      moduleId: String(f.moduleId || ""),
      title: String(f.title || ""),
      finishTimeValue: Number(f.finishTimeValue || 0) > 0 ? String(f.finishTimeValue) : "",
      finishTimeUnit: (String(f.finishTimeUnit || "days") === "hours" ? "hours" : "days") as "hours" | "days",
      extraXp: Number(f.extraXp || 0) > 0 ? String(f.extraXp) : "",
      createdAt: String(f.createdAt || ""),
    }));
    setManagingBatch(course);
    setBatchMgrTab(initialTab || "recording");
    setSubFilterTab("pending");
    setSubSearch("");
    setActiveSubPanel(null);
    setGradeInputs({});
    setMgrBatchName(String(course.batchName ?? ""));
    setMgrDailySchedule(String(course.dailySchedule ?? course.liveSchedule ?? ""));
    setMgrDailyTopic(String(course.dailyTopic ?? course.nextSession ?? ""));
    setMgrClassMeetUrl(String(course.classMeetUrl ?? course.liveMeetUrl ?? ""));
    setMgrModules(mappedModules);
    setMgrFolders(mappedFolders);
    setMgrScope({ kind: "root" });
    setMgrCreatePane("none");
    setQuickMgrModuleName("");
    setQuickMgrFolderName("");
    setQuickMgrFolderFinishVal("");
    setQuickMgrFolderFinishUnit("days");
    setQuickMgrFolderXp("");
    setEditingMgrModuleTitle("");
    setEditingMgrFolderTitle("");
    setEditingMgrFolderFinishVal("");
    setEditingMgrFolderFinishUnit("days");
    setEditingMgrFolderXp("");
    setMgrCourseLimitDays(Number(course.completionLimitDays || 0) > 0 ? String(course.completionLimitDays) : "");
    setMgrCourseExtraXp(Number(course.completionExtraXp || 0) > 0 ? String(course.completionExtraXp) : "");
    setMgrMentors(resolveCourseMentors(course).map((m) => ({ ...m })));
    setMgrSupportMentor(
      supRaw
        ? {
            name: String(supRaw.name ?? ""),
            role: String(supRaw.role ?? ""),
            specialty: String(supRaw.specialty ?? ""),
            bio: String(supRaw.bio ?? ""),
            hidden: Boolean(supRaw.hidden),
          }
        : {
            name: "",
            role: "",
            specialty: "",
            bio: "",
            hidden: false,
          }
    );
    setRecItemType("video");
    setRecTitle("");
    setRecVideoUrl("");
    setRecFinishVal("");
    setRecFinishUnit("days");
    setRecDate(new Date().toISOString().slice(0, 10));
    setRecDuration(isBatchCourse ? "60m Recorded" : "35m");
    setRecXp("100");
    setRecScript("");
    setRecInputFields([]);
    setRecRewardName("Mark");
    setRecRewardTiers([]);
    setEditingVideoId(null);
    setSelectedQuizResultId(null);
    setSelectedQuizStudentId(null);
    loadCourseSubmissions(course.id);
    loadCourseQuizResults(course.id);
    if (isBatchCourse) {
      loadBatchSupport(course.id);
    } else {
      setBatchSupportList([]);
    }
  };

  const updateFormMentor = (idx: number, patch: Partial<CourseMentorItem>) => {
    setMentorsEdited(true);
    setMentorsList((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const nextId = String(item.id || "").startsWith("m_auto_")
          ? `m_${Date.now()}_${idx + 1}`
          : item.id;
        return { ...item, id: nextId, ...patch };
      })
    );
  };

  const uploadCourseMentorPhoto = async (
    idx: number,
    e: ChangeEvent<HTMLInputElement>,
    target: "form" | "mgr"
  ) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const dataUrl = await resize(f, 256);
      if (target === "form") {
        updateFormMentor(idx, { avatar: dataUrl });
      } else {
        setMgrMentors((prev) =>
          prev.map((item, i) => (i === idx ? { ...item, avatar: dataUrl } : item))
        );
      }
      ok("Instructor photo attached ✔");
    } catch (e2) {
      err(e2);
    }
  };

  const saveCourseMentorsMgr = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!managingBatch) return;
    const isB = managingBatch.courseType === "batch" || managingBatch.courseType === "live";
    const hasBlankName = mgrMentors.some((m) => !m.name.trim());
    if (hasBlankName) {
      err(new Error("Please enter a name for every instructor/mentor card, or remove unused cards."));
      return;
    }
    const cleaned = mgrMentors
      .map((m, idx) => ({
        ...m,
        id: String(m.id || "").startsWith("m_auto_") ? `m_${Date.now()}_${idx + 1}` : m.id,
        name: m.name.trim(),
      }))
      .filter((m) => Boolean(m.name));
    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; course: Row }>(`/admin/courses/${managingBatch.id}/mentors`, "PUT", {
        mentors: cleaned.map((m) => ({
          id: m.id,
          name: m.name,
          role: m.role.trim(),
          specialty: m.specialty.trim(),
          bio: m.bio.trim(),
          avatar: normalizeCourseWebUrl(m.avatar || ""),
          ...(m.memberId ? { memberId: m.memberId } : {}),
          ...(m.memberEmail ? { memberEmail: m.memberEmail } : {}),
        })),
        mentorsCustomized: true,
        ...(cleaned.length === 0 ? { instructor: "" } : {}),
        ...(isB ? { supportMentor: mgrSupportMentor } : {}),
      });
      if (res?.course) {
        syncCourseState(res.course);
        setMgrMentors(resolveCourseMentors(res.course).map((m) => ({ ...m })));
      }
      await reloadCourses();
      ok("Meet Your Instructors & Mentors updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setMgrBusy(false);
    }
  };

  const saveDailyClass = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!managingBatch) return;
    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; course: Row }>(`/admin/batches/${managingBatch.id}/daily-class`, "POST", {
        batchName: mgrBatchName,
        dailySchedule: mgrDailySchedule,
        dailyTopic: mgrDailyTopic,
        classMeetUrl: mgrClassMeetUrl,
      });
      if (res?.course) syncCourseState(res.course);
      await reloadCourses();
      ok("Batch info updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setMgrBusy(false);
    }
  };

  const uploadVideoFile = async (e: ChangeEvent<HTMLInputElement>, target: "new" | "edit") => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 500 * 1024 * 1024) {
      err(new Error("Video file is too large (max 500 MB). You can also paste a YouTube/Drive/MP4 URL."));
      return;
    }
    setUploadingVideo(true);
    try {
      const tokRes = await api<{
        ok?: boolean;
        mode?: "blob" | "local" | "unconfigured";
        clientToken?: string;
        pathname?: string;
        error?: string;
      }>("/admin/course-videos/blob-token", "POST", {
        fileName: file.name,
        contentType: file.type || "video/mp4",
        size: file.size,
      });

      if (tokRes?.mode === "unconfigured") {
        throw new Error(
          tokRes.error || "Video storage is not configured on the server (BLOB_READ_WRITE_TOKEN required)."
        );
      }

      let uploadedUrl = "";

      if (tokRes?.mode === "blob" && tokRes.clientToken && tokRes.pathname) {
        const blob = await put(tokRes.pathname, file, {
          access: "public",
          token: tokRes.clientToken,
          contentType: file.type || "video/mp4",
          multipart: file.size > 8 * 1024 * 1024,
        });
        uploadedUrl = blob.url;
      } else {
        if (file.size > 150 * 1024 * 1024) {
          throw new Error("Local fallback video upload limit is 150 MB. Configure BLOB_READ_WRITE_TOKEN for larger files.");
        }
        const tok = getToken();
        const headers: Record<string, string> = {
          "Content-Type": file.type || "application/octet-stream",
          "X-Requested-With": "XMLHttpRequest",
          "x-file-name": file.name,
        };
        if (tok) headers.Authorization = `Bearer ${tok}`;
        const resp = await fetch(apiUrl("/admin/course-videos/upload"), {
          method: "POST",
          credentials: import.meta.env.VITE_API_BASE_URL ? "include" : "same-origin",
          headers,
          body: file,
        });
        const json = await resp.json().catch(() => ({}));
        if (!resp.ok || !json?.videoUrl) {
          throw new Error(json?.error || "Video upload failed.");
        }
        uploadedUrl = String(json.videoUrl);
      }

      if (target === "new") {
        setRecVideoUrl(uploadedUrl);
        if (!recTitle.trim()) {
          setRecTitle(file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
        }
      } else {
        setEditRecVideoUrl(uploadedUrl);
      }
      ok("Video uploaded ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setUploadingVideo(false);
    }
  };

  const persistMgrStructure = async (
    nextModules: Array<{ id: string; title: string; createdAt?: string }>,
    nextFolders: Array<{
      id: string;
      moduleId: string;
      title: string;
      finishTimeValue: string;
      finishTimeUnit: "hours" | "days";
      extraXp: string;
      createdAt?: string;
    }>,
    successMsg: string,
    actionPassword?: string
  ) => {
    if (!managingBatch) return false;
    const cleanedModules = nextModules
      .filter((m) => m.title.trim())
      .map((m) => ({
        id: m.id,
        title: m.title.trim(),
        createdAt: m.createdAt || new Date().toISOString(),
      }));
    const validModIds = new Set(cleanedModules.map((m) => m.id));
    const cleanedFolders = nextFolders
      .filter((f) => f.title.trim())
      .map((f) => ({
        id: f.id,
        moduleId: f.moduleId && validModIds.has(f.moduleId) ? f.moduleId : "",
        title: f.title.trim(),
        finishTimeValue: Math.max(0, Number(f.finishTimeValue || 0)),
        finishTimeUnit: f.finishTimeUnit === "hours" ? "hours" : "days",
        extraXp: Math.max(0, Number(f.extraXp || 0)),
        createdAt: f.createdAt || new Date().toISOString(),
      }));
    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; course: Row }>(
        `/admin/courses/${managingBatch.id}/structure`,
        "PUT",
        {
          modules: cleanedModules,
          folders: cleanedFolders,
          completionLimitDays: Math.max(0, Number(mgrCourseLimitDays || 0)),
          completionExtraXp: Math.max(0, Number(mgrCourseExtraXp || 0)),
          ...(actionPassword !== undefined ? { actionPassword } : {}),
        }
      );
      if (res?.course) {
        syncCourseState(res.course);
        const updatedM: Row[] = Array.isArray(res.course.modules) ? res.course.modules : [];
        const updatedF: Row[] = Array.isArray(res.course.folders) ? res.course.folders : [];
        setMgrModules(
          updatedM.map((m: Row) => ({
            id: String(m.id),
            title: String(m.title || ""),
            createdAt: String(m.createdAt || ""),
          }))
        );
        setMgrFolders(
          updatedF.map((f: Row) => ({
            id: String(f.id),
            moduleId: String(f.moduleId || ""),
            title: String(f.title || ""),
            finishTimeValue: Number(f.finishTimeValue || 0) > 0 ? String(f.finishTimeValue) : "",
            finishTimeUnit: (String(f.finishTimeUnit || "days") === "hours" ? "hours" : "days") as "hours" | "days",
            extraXp: Number(f.extraXp || 0) > 0 ? String(f.extraXp) : "",
            createdAt: String(f.createdAt || ""),
          }))
        );
      } else {
        setMgrModules(nextModules);
        setMgrFolders(nextFolders);
      }
      await reloadCourses();
      if (successMsg) ok(successMsg);
      return true;
    } catch (e2) {
      err(e2);
      return false;
    } finally {
      setMgrBusy(false);
    }
  };

  const openModuleEditScope = (mod: { id: string; title: string }) => {
    setMgrScope({ kind: "module", moduleId: mod.id });
    setMgrCreatePane("none");
    setEditingMgrModuleTitle(mod.title);
    setEditingVideoId(null);
  };

  const openFolderEditScope = (fld: {
    id: string;
    title: string;
    finishTimeValue: string;
    finishTimeUnit: "hours" | "days";
    extraXp: string;
  }) => {
    setMgrScope({ kind: "folder", folderId: fld.id });
    setMgrCreatePane("none");
    setEditingMgrFolderTitle(fld.title);
    setEditingMgrFolderFinishVal(fld.finishTimeValue || "");
    setEditingMgrFolderFinishUnit(fld.finishTimeUnit || "days");
    setEditingMgrFolderXp(fld.extraXp || "");
    setEditingVideoId(null);
  };

  const quickAddMgrModule = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!managingBatch) return;
    const cleanTitle = quickMgrModuleName.trim();
    if (!cleanTitle) {
      err(new Error("Enter a Module name first."));
      return;
    }
    const newMod = {
      id: `mod_${Date.now()}_${mgrModules.length + 1}`,
      title: cleanTitle,
      createdAt: new Date().toISOString(),
    };
    const saved = await persistMgrStructure(
      [...mgrModules, newMod],
      mgrFolders,
      `Module "${cleanTitle}" created ✔ Click Edit on it to add Folders or Videos.`
    );
    if (saved) {
      setQuickMgrModuleName("");
      setMgrCreatePane("none");
    }
  };

  const saveRenameMgrModule = async (modId: string) => {
    const cleanTitle = editingMgrModuleTitle.trim();
    if (!cleanTitle) {
      err(new Error("Module name cannot be empty."));
      return;
    }
    const nextModules = mgrModules.map((m) => (m.id === modId ? { ...m, title: cleanTitle } : m));
    await persistMgrStructure(nextModules, mgrFolders, `Module updated to "${cleanTitle}" ✔`);
  };

  const performDeleteMgrModule = async (modId: string, actionPassword: string) => {
    const target = mgrModules.find((m) => m.id === modId);
    const nextModules = mgrModules.filter((m) => m.id !== modId);
    const nextFolders = mgrFolders.filter((f) => f.moduleId !== modId);
    const saved = await persistMgrStructure(
      nextModules,
      nextFolders,
      `Removed module "${target?.title || "Module"}" ✔`,
      actionPassword
    );
    if (!saved) {
      throw new Error("Could not delete module. Please verify password.");
    }
    if (mgrScope.kind === "module" && mgrScope.moduleId === modId) {
      setMgrScope({ kind: "root" });
      setMgrCreatePane("none");
    }
  };

  const deleteMgrModule = (modId: string) => {
    const target = mgrModules.find((m) => m.id === modId);
    openGuardModal(guardStatus.configured ? "verify" : "setup", {
      type: "deleteModule",
      moduleId: modId,
      label: `Module "${target?.title || "Module"}"`,
    });
  };

  const quickAddMgrFolder = async (e?: FormEvent, targetModuleId?: string) => {
    if (e) e.preventDefault();
    if (!managingBatch) return;
    const modId =
      targetModuleId !== undefined
        ? targetModuleId
        : mgrScope.kind === "module"
          ? mgrScope.moduleId
          : "";
    const cleanTitle = quickMgrFolderName.trim();
    if (!cleanTitle) {
      err(new Error("Enter a Folder name first."));
      return;
    }
    const newFld = {
      id: `fld_${Date.now()}_${mgrFolders.length + 1}`,
      moduleId: modId,
      title: cleanTitle,
      finishTimeValue: quickMgrFolderFinishVal.trim(),
      finishTimeUnit: quickMgrFolderFinishUnit,
      extraXp: quickMgrFolderXp.trim(),
      createdAt: new Date().toISOString(),
    };
    const saved = await persistMgrStructure(
      mgrModules,
      [...mgrFolders, newFld],
      `Folder "${cleanTitle}" created ✔ Click Edit on it to add Videos inside.`
    );
    if (saved) {
      setQuickMgrFolderName("");
      setQuickMgrFolderFinishVal("");
      setQuickMgrFolderFinishUnit("days");
      setQuickMgrFolderXp("");
      setMgrCreatePane("none");
    }
  };

  const saveRenameMgrFolder = async (fldId: string) => {
    const cleanTitle = editingMgrFolderTitle.trim();
    if (!cleanTitle) {
      err(new Error("Folder name cannot be empty."));
      return;
    }
    const nextFolders = mgrFolders.map((f) =>
      f.id === fldId
        ? {
            ...f,
            title: cleanTitle,
            finishTimeValue: editingMgrFolderFinishVal.trim(),
            finishTimeUnit: editingMgrFolderFinishUnit,
            extraXp: editingMgrFolderXp.trim(),
          }
        : f
    );
    await persistMgrStructure(mgrModules, nextFolders, `Folder "${cleanTitle}" updated ✔`);
  };

  const performDeleteMgrFolder = async (fldId: string, actionPassword: string) => {
    const target = mgrFolders.find((f) => f.id === fldId);
    const parentModId = target?.moduleId || "";
    const nextFolders = mgrFolders.filter((f) => f.id !== fldId);
    const saved = await persistMgrStructure(
      mgrModules,
      nextFolders,
      `Removed folder "${target?.title || "Folder"}" ✔`,
      actionPassword
    );
    if (!saved) {
      throw new Error("Could not delete folder. Please verify password.");
    }
    if (mgrScope.kind === "folder" && mgrScope.folderId === fldId) {
      setMgrScope(parentModId ? { kind: "module", moduleId: parentModId } : { kind: "root" });
      setMgrCreatePane("none");
    }
  };

  const deleteMgrFolder = (fldId: string) => {
    const target = mgrFolders.find((f) => f.id === fldId);
    openGuardModal(guardStatus.configured ? "verify" : "setup", {
      type: "deleteFolder",
      folderId: fldId,
      label: `Folder "${target?.title || "Folder"}"`,
    });
  };

  const uploadBatchRecording = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!managingBatch) return;

    const isAssignment = recCreateMode === "assignment";
    const isQuiz = recCreateMode === "quiz";
    const activeInputs = isAssignment && recShowInputBox ? recInputFields : [];
    const activeQuiz = isQuiz
      ? recQuizQuestions
          .filter((q) => q.question.trim() || q.options.some((o) => o.trim()))
          .map((q) => ({
            id: q.id,
            question: q.question.trim(),
            options: q.options.map((o, idx) => o.trim() || `Option ${String.fromCharCode(65 + idx)}`),
            correctIndex: Math.max(0, Math.min(q.options.length - 1, q.correctIndex)),
          }))
      : [];
    const activeDesc = isAssignment ? (recShowDesc ? recScript.trim() : "") : recScript.trim();
    const toBoundIso = (raw: string, isEnd: boolean) => {
      const v = raw.trim();
      if (!v) return "";
      const norm = v.includes("T") ? v : `${v}T${isEnd ? "23:59" : "00:00"}`;
      const d = new Date(norm);
      return Number.isFinite(d.getTime()) ? d.toISOString() : "";
    };
    const activeTiers =
      isAssignment && recShowSchedule
        ? recRewardTiers
            .filter((t) => t.startDate.trim() || t.endDate.trim() || Number(t.amount || 0) > 0 || t.rewardName.trim())
            .map((t) => ({
              id: t.id,
              label:
                t.label.trim() ||
                (t.startDate && t.endDate
                  ? `${t.startDate.replace("T", " ")} → ${t.endDate.replace("T", " ")}`
                  : (t.startDate || t.endDate || "Schedule").replace("T", " ")),
              startDate: t.startDate.trim(),
              endDate: t.endDate.trim(),
              startAtIso: toBoundIso(t.startDate, false),
              endAtIso: toBoundIso(t.endDate, true),
              amount: Math.max(0, Number(t.amount || 0)),
              rewardName: t.rewardName.trim() || "Mark",
              unlimited: false,
            }))
        : [];

    if (isAssignment && !activeDesc && activeInputs.length === 0) {
      err(new Error("Please enable Description or Input Box (or both) before creating."));
      return;
    }
    if (isQuiz && !recTitle.trim()) {
      err(new Error("Please enter an MCQ Name before publishing."));
      return;
    }
    if (isQuiz && activeQuiz.length === 0) {
      err(new Error("Please add at least one MCQ question (click + Add MCQ)."));
      return;
    }

    const computedItemType: "video" | "note" | "input" | "quiz" = isQuiz
      ? "quiz"
      : isAssignment
        ? activeInputs.length > 0
          ? "input"
          : "note"
        : "video";

    // Auto-place item exactly where it is created (Root, inside Module, or inside Folder)
    let targetModuleId = "";
    let targetFolderId = "";
    if (mgrScope.kind === "module") {
      targetModuleId = mgrScope.moduleId;
      targetFolderId = "";
    } else if (mgrScope.kind === "folder") {
      targetFolderId = mgrScope.folderId;
      const fld = mgrFolders.find((f) => f.id === mgrScope.folderId);
      targetModuleId = fld?.moduleId || "";
    }

    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; course: Row }>(`/admin/batches/${managingBatch.id}/recordings`, "POST", {
        itemType: computedItemType,
        moduleId: targetModuleId,
        folderId: targetFolderId,
        title: recTitle.trim(),
        videoUrl: isAssignment || isQuiz ? "" : recVideoUrl.trim(),
        finishTimeValue: isAssignment ? 0 : Math.max(0, Number(recFinishVal || 0)),
        finishTimeUnit: recFinishUnit,
        recordedDate: recDate,
        duration: isQuiz
          ? `${activeQuiz.length} MCQ${activeQuiz.length === 1 ? "" : "s"}`
          : isAssignment
            ? activeInputs.length > 0
              ? "Assignment"
              : "Text Note"
            : recDuration.trim() || "45m",
        xp: isAssignment ? 0 : Math.max(0, Number(recXp || 0)),
        script: activeDesc,
        inputFields: activeInputs,
        quizQuestions: activeQuiz,
        rewardName: activeTiers[0]?.rewardName || recRewardName.trim() || "Mark",
        rewardTiers: activeTiers,
      });
      if (res?.course) syncCourseState(res.course);
      setRecTitle("");
      setRecVideoUrl("");
      setRecFinishVal("");
      setRecFinishUnit("days");
      setRecScript("");
      setRecInputFields([]);
      setRecQuizQuestions([]);
      setRecRewardTiers([]);
      setRecShowDesc(true);
      setRecShowInputBox(false);
      setRecShowSchedule(false);
      setMgrCreatePane("none");
      await reloadCourses();
      ok(
        computedItemType === "quiz"
          ? "MCQ Quiz created ✔"
          : computedItemType === "note"
            ? "Text Note created ✔"
            : computedItemType === "input"
              ? "Text Note & Assignment created ✔"
              : "Video created ✔"
      );
    } catch (e2) {
      err(e2);
    } finally {
      setMgrBusy(false);
    }
  };

  const startEditVideo = (lesson: Row) => {
    const inferredType =
      lesson.itemType === "note" || lesson.itemType === "input" || lesson.itemType === "video" || lesson.itemType === "quiz"
        ? (lesson.itemType as "video" | "note" | "input" | "quiz")
        : Array.isArray(lesson.quizQuestions) && lesson.quizQuestions.length > 0
          ? "quiz"
          : Array.isArray(lesson.inputFields) && lesson.inputFields.length > 0
            ? "input"
            : lesson.videoUrl
              ? "video"
              : "note";
    const isAssignMode = inferredType === "note" || inferredType === "input";
    const isQuizMode = inferredType === "quiz";
    const mappedInputs = Array.isArray(lesson.inputFields)
      ? lesson.inputFields.map((f: Row, idx: number) => ({
          id: String(f.id || `inp_${Date.now()}_${idx}`),
          label: String(f.label || ""),
          kind: (["text", "textarea", "url", "number"].includes(String(f.kind)) ? String(f.kind) : "text") as
            | "text"
            | "textarea"
            | "url"
            | "number",
          placeholder: String(f.placeholder || ""),
        }))
      : [];
    const mappedQuiz = Array.isArray(lesson.quizQuestions)
      ? lesson.quizQuestions.map((q: Row, idx: number) => {
          const opts = Array.isArray(q.options) && q.options.length >= 2 ? q.options.map((o: unknown) => String(o || "")) : ["", "", "", ""];
          return {
            id: String(q.id || `mcq_${Date.now()}_${idx}`),
            question: String(q.question || ""),
            options: opts,
            correctIndex: Math.max(0, Math.min(opts.length - 1, Number(q.correctIndex ?? 0))),
          };
        })
      : [];
    const normLocalDt = (raw: unknown, isEnd: boolean) => {
      const s = String(raw || "").trim();
      if (!s) return "";
      if (s.includes("T")) return s.slice(0, 16);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T${isEnd ? "23:59" : "00:00"}`;
      return s;
    };
    const mappedTiers = Array.isArray(lesson.rewardTiers)
      ? lesson.rewardTiers.map((t: Row, idx: number) => ({
          id: String(t.id || `tier_${Date.now()}_${idx}`),
          label: String(t.label || ""),
          startDate: normLocalDt(t.startDate, false),
          endDate: normLocalDt(t.endDate, true),
          amount: String(Number(t.amount ?? 0)),
          rewardName: String(t.rewardName || lesson.rewardName || "Mark"),
          unlimited: Boolean(t.unlimited),
        }))
      : [];

    setEditingVideoId(String(lesson.id));
    setEditRecItemType(inferredType);
    setEditRecMode(isQuizMode ? "quiz" : isAssignMode ? "assignment" : "video");
    setEditRecShowDesc(Boolean(String(lesson.script || "").trim()) || (!isAssignMode || mappedInputs.length === 0));
    setEditRecShowInputBox(mappedInputs.length > 0);
    setEditRecShowSchedule(mappedTiers.length > 0);
    setEditRecTitle(String(lesson.title || ""));
    setEditRecVideoUrl(String(lesson.videoUrl || ""));
    setEditRecFinishVal(Number(lesson.finishTimeValue || 0) > 0 ? String(lesson.finishTimeValue) : "");
    setEditRecFinishUnit(String(lesson.finishTimeUnit || "days") === "hours" ? "hours" : "days");
    setEditRecDate(String(lesson.recordedDate || ""));
    setEditRecDuration(String(lesson.duration || "45m"));
    setEditRecXp(String(Math.max(0, Number(lesson.xp ?? 100))));
    setEditRecScript(String(lesson.script || ""));
    setEditRecInputFields(mappedInputs);
    setEditRecQuizQuestions(mappedQuiz);
    setEditRecRewardName(String(lesson.rewardName || "Mark"));
    setEditRecRewardTiers(mappedTiers);
  };

  const saveEditedVideo = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!managingBatch || !editingVideoId) return;

    const isAssignment = editRecMode === "assignment";
    const isQuiz = editRecMode === "quiz";
    const activeInputs = isAssignment && editRecShowInputBox ? editRecInputFields : [];
    const activeQuiz = isQuiz
      ? editRecQuizQuestions
          .filter((q) => q.question.trim() || q.options.some((o) => o.trim()))
          .map((q) => ({
            id: q.id,
            question: q.question.trim(),
            options: q.options.map((o, idx) => o.trim() || `Option ${String.fromCharCode(65 + idx)}`),
            correctIndex: Math.max(0, Math.min(q.options.length - 1, q.correctIndex)),
          }))
      : [];
    const activeDesc = isAssignment ? (editRecShowDesc ? editRecScript.trim() : "") : editRecScript.trim();
    const toEditBoundIso = (raw: string, isEnd: boolean) => {
      const v = raw.trim();
      if (!v) return "";
      const norm = v.includes("T") ? v : `${v}T${isEnd ? "23:59" : "00:00"}`;
      const d = new Date(norm);
      return Number.isFinite(d.getTime()) ? d.toISOString() : "";
    };
    const activeTiers =
      isAssignment && editRecShowSchedule
        ? editRecRewardTiers
            .filter((t) => t.startDate.trim() || t.endDate.trim() || Number(t.amount || 0) > 0 || t.rewardName.trim())
            .map((t) => ({
              id: t.id,
              label:
                t.label.trim() ||
                (t.startDate && t.endDate
                  ? `${t.startDate.replace("T", " ")} → ${t.endDate.replace("T", " ")}`
                  : (t.startDate || t.endDate || "Schedule").replace("T", " ")),
              startDate: t.startDate.trim(),
              endDate: t.endDate.trim(),
              startAtIso: toEditBoundIso(t.startDate, false),
              endAtIso: toEditBoundIso(t.endDate, true),
              amount: Math.max(0, Number(t.amount || 0)),
              rewardName: t.rewardName.trim() || "Mark",
              unlimited: false,
            }))
        : [];

    if (isAssignment && !activeDesc && activeInputs.length === 0) {
      err(new Error("Please keep Description or Input Box enabled before saving."));
      return;
    }
    if (isQuiz && !editRecTitle.trim()) {
      err(new Error("Please enter an MCQ Name before saving."));
      return;
    }
    if (isQuiz && activeQuiz.length === 0) {
      err(new Error("Please add at least one MCQ question before saving."));
      return;
    }

    const computedItemType: "video" | "note" | "input" | "quiz" = isQuiz
      ? "quiz"
      : isAssignment
        ? activeInputs.length > 0
          ? "input"
          : "note"
        : "video";

    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; course: Row }>(
        `/admin/courses/${managingBatch.id}/videos/${editingVideoId}`,
        "PUT",
        {
          itemType: computedItemType,
          title: editRecTitle.trim(),
          videoUrl: isAssignment || isQuiz ? "" : editRecVideoUrl.trim(),
          finishTimeValue: isAssignment ? 0 : Math.max(0, Number(editRecFinishVal || 0)),
          finishTimeUnit: editRecFinishUnit,
          recordedDate: editRecDate.trim(),
          duration: isQuiz
            ? `${activeQuiz.length} MCQ${activeQuiz.length === 1 ? "" : "s"}`
            : isAssignment
              ? activeInputs.length > 0
                ? "Assignment"
                : "Text Note"
              : editRecDuration.trim(),
          xp: isAssignment ? 0 : Math.max(0, Number(editRecXp || 0)),
          script: activeDesc,
          inputFields: activeInputs,
          quizQuestions: activeQuiz,
          rewardName: activeTiers[0]?.rewardName || editRecRewardName.trim() || "Mark",
          rewardTiers: activeTiers,
        }
      );
      if (res?.course) syncCourseState(res.course);
      setEditingVideoId(null);
      await reloadCourses();
      ok("Item updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setMgrBusy(false);
    }
  };

  const performDeleteCourseVideo = async (lesson: Row, actionPassword: string) => {
    if (!managingBatch) return;
    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; course: Row }>(
        `/admin/courses/${managingBatch.id}/videos/${lesson.id}`,
        "DELETE",
        { actionPassword }
      );
      if (res?.course) syncCourseState(res.course);
      if (editingVideoId === lesson.id) setEditingVideoId(null);
      await reloadCourses();
      ok(`Removed "${lesson.title || "item"}" from course`);
    } finally {
      setMgrBusy(false);
    }
  };

  const deleteCourseVideo = (lesson: Row) => {
    openGuardModal(guardStatus.configured ? "verify" : "setup", {
      type: "deleteVideo",
      lesson,
      label: `"${lesson.title || "Item"}"`,
    });
  };

  const replyBatchSupport = async (ticketId: string, resolveStatus?: "resolved" | "open") => {
    const text = (supportReplies[ticketId] || "").trim();
    if (!text && !resolveStatus) return;
    setMgrBusy(true);
    try {
      const res = await api<{ ok: boolean; ticket: Row }>(`/batch-support/${ticketId}/reply`, "POST", {
        text,
        status: resolveStatus,
      });
      if (res?.ticket) {
        setBatchSupportList((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
      }
      setSupportReplies((prev) => ({ ...prev, [ticketId]: "" }));
      ok(resolveStatus === "resolved" ? "Support resolved ✔" : "Reply sent ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setMgrBusy(false);
    }
  };

  const uploadBanner = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setUploadingBanner(true);
    try {
      let dataUrl = "";
      try {
        dataUrl = await resize(f, 960);
      } catch {
        if (f.size <= 2 * 1024 * 1024 && /^image\/(png|jpeg|jpg|webp|gif)$/i.test(f.type)) {
          dataUrl = await new Promise<string>((res, rej) => {
            const reader = new FileReader();
            reader.onload = () => res(String(reader.result || ""));
            reader.onerror = () => rej(new Error("Could not read image file."));
            reader.readAsDataURL(f);
          });
        } else {
          throw new Error("Unsupported or unreadable image. Please use PNG, JPG, WebP, or GIF.");
        }
      }
      if (!dataUrl) throw new Error("Failed to load banner image.");
      setBanner(dataUrl);
      ok("Banner image attached ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setUploadingBanner(false);
    }
  };

  const effectiveTrack = track === "__custom__" ? customTrack.trim() : track;
  const parsedLessons = lessonsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const rawNumericPrice = Number(price);
  const numericPrice = price.trim() === "" || !Number.isFinite(rawNumericPrice) ? 0 : Math.max(0, rawNumericPrice);
  const isBatch = courseType === "batch";
  const editingCourseObj = editingCourseId ? courses.find((x) => x.id === editingCourseId) : undefined;
  const normalizedBanner = normalizeCourseWebUrl(banner);
  const previewBanner =
    safeImg(normalizedBanner) ||
    (banner.trim() === ""
      ? (isBatch ? studentBannerImg : heroArchImg)
      : resolveAdminCourseBanner(editingCourseObj, isBatch));

  const saveCourse = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mentorsList.some((m) => !m.name.trim())) {
      err(new Error("Please enter a name for every mentor card, or remove unused cards."));
      return;
    }
    setBusy(true);
    try {
      const rawMentors = mentorsList
        .map((m, idx) => ({
          id: String(m.id || "").startsWith("m_auto_") && mentorsEdited ? `m_${Date.now()}_${idx + 1}` : m.id,
          name: m.name.trim(),
          role: m.role.trim(),
          specialty: m.specialty.trim(),
          bio: m.bio.trim(),
          avatar: normalizeCourseWebUrl(m.avatar || ""),
          ...(m.memberId ? { memberId: m.memberId } : {}),
          ...(m.memberEmail ? { memberEmail: m.memberEmail } : {}),
        }))
        .filter((m) => Boolean(m.name));
      const trimmedInstructor = instructor.trim();
      const hadCustomMentors = Boolean(
        editingCourseObj && (editingCourseObj.mentorsCustomized || Array.isArray(editingCourseObj.mentors))
      );

      let cleanedMentors: typeof rawMentors | undefined;
      let mentorsCustomized = false;
      let finalInstructor = trimmedInstructor;

      if (mentorsEdited) {
        cleanedMentors = rawMentors;
        mentorsCustomized = true;
        if (!instructorEdited) {
          finalInstructor = rawMentors.map((m) => m.name).join(" & ");
        }
      } else if (instructorEdited) {
        if (!trimmedInstructor) {
          cleanedMentors = [];
          mentorsCustomized = hadCustomMentors || Boolean(editingCourseId);
          finalInstructor = "";
        } else if (mentorsList.length === 0) {
          cleanedMentors = undefined;
          mentorsCustomized = false;
          finalInstructor = trimmedInstructor;
        } else if (hadCustomMentors) {
          cleanedMentors = rawMentors;
          mentorsCustomized = true;
          finalInstructor = trimmedInstructor;
        } else {
          cleanedMentors = undefined;
          mentorsCustomized = false;
          finalInstructor = trimmedInstructor;
        }
      } else if (hadCustomMentors) {
        cleanedMentors = rawMentors;
        mentorsCustomized = true;
        finalInstructor = trimmedInstructor;
      } else {
        cleanedMentors = undefined;
        mentorsCustomized = false;
        finalInstructor = trimmedInstructor;
      }

      const rawSeats = Number(seatsTotal);
      const parsedSeats = seatsTotal.trim() === "" || !Number.isFinite(rawSeats) ? 0 : Math.max(0, rawSeats);
      const combinedLessons: Array<string | Record<string, unknown>> = [
        ...parsedLessons,
        ...folderItemsDraft
          .filter((it) => it.title.trim() || it.script.trim() || it.videoUrl.trim())
          .map((it) => ({
            id: it.id,
            folderId: it.folderId,
            title: it.title.trim() || (it.itemType === "note" ? "Folder Note" : "Folder Lesson"),
            itemType: it.itemType,
            videoUrl: it.videoUrl.trim(),
            script: it.script.trim(),
          })),
      ];
      const payload = {
        title: title.trim(),
        track: effectiveTrack,
        level,
        duration: duration.trim(),
        courseStartDate: courseStartDate.trim(),
        enrollmentLastDate: enrollmentLastDate.trim(),
        courseType,
        batchName: batchName.trim(),
        ...(courseType === "batch"
          ? {
              dailySchedule: dailySchedule.trim(),
              dailyTopic: dailyTopic.trim(),
              classMeetUrl: normalizeCourseWebUrl(classMeetUrl),
              seatsTotal: parsedSeats,
              supportMentor: supportMentorForm,
            }
          : {}),
        price: numericPrice,
        instructor: finalInstructor,
        ...(cleanedMentors !== undefined ? { mentors: cleanedMentors } : {}),
        mentorsCustomized,
        banner: normalizedBanner,
        description: description.slice(0, 160),
        fullDescription,
        modules: courseModulesForm
          .filter((m) => m.title.trim())
          .map((m) => ({
            id: m.id,
            title: m.title.trim(),
            createdAt: m.createdAt || new Date().toISOString(),
          })),
        folders: courseFoldersForm
          .filter((f) => f.title.trim())
          .map((f) => ({
            id: f.id,
            moduleId: String(f.moduleId || ""),
            title: f.title.trim(),
            extraXp: Math.max(0, Number(f.extraXp || 0)),
            createdAt: f.createdAt || new Date().toISOString(),
          })),
        completionLimitDays: Math.max(0, Number(completionLimitDays || 0)),
        completionExtraXp: Math.max(0, Number(completionExtraXp || 0)),
        lessons: combinedLessons,
      };
      if (editingCourseId) {
        const res = await api<{ ok: boolean; course: Row }>(`/courses/${editingCourseId}`, "PUT", {
          ...payload,
          actionPassword: verifiedActionPassword,
        });
        if (res?.course) {
          syncCourseState(res.course);
        }
        await reloadCourses();
        ok("Course updated ✔");
      } else {
        const created = await api<Row>("/courses", "POST", payload);
        if (created?.id) {
          setCourses((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
        }
        await reloadCourses();
        ok("Course added ✔");
      }
      resetCourseForm();
      setShowAddModal(false);
    } catch (e2: any) {
      const msg = String(e2?.message || "");
      if (editingCourseId && msg.toLowerCase().includes("password")) {
        openGuardModal(guardStatus.configured ? "verify" : "setup", { type: "reverify" });
      }
      err(e2);
    } finally {
      setBusy(false);
    }
  };

  const submitCourseGuard = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!guardModal) return;
    setGuardErr("");
    setGuardBusy(true);
    try {
      const pending = guardModal.pendingAction;
      if (guardModal.mode === "setup") {
        if (guardPass.length < 6) {
          setGuardErr("Password must be at least 6 characters.");
          return;
        }
        if (guardPass !== guardConfirmPass) {
          setGuardErr("Passwords do not match.");
          return;
        }
        await api("/admin/course-guard/setup", "POST", { password: guardPass });
        reloadGuardStatus();
        if (pending?.type === "edit" && pending.course) {
          setVerifiedActionPassword(guardPass);
          setGuardModal(null);
          openEditCourse(pending.course);
          ok("Course protection password saved ✔");
        } else if (pending?.type === "reverify") {
          setVerifiedActionPassword(guardPass);
          setGuardModal(null);
          ok("Course protection password saved ✔ Click Save again.");
        } else if (pending?.type === "delete" && pending.course) {
          await api(`/courses/${pending.course.id}`, "DELETE", { actionPassword: guardPass });
          setGuardModal(null);
          await reloadCourses();
          ok("Course deleted");
        } else if (pending?.type === "deleteModule" && pending.moduleId) {
          await performDeleteMgrModule(pending.moduleId, guardPass);
          setGuardModal(null);
        } else if (pending?.type === "deleteFolder" && pending.folderId) {
          await performDeleteMgrFolder(pending.folderId, guardPass);
          setGuardModal(null);
        } else if (pending?.type === "deleteVideo" && pending.lesson) {
          await performDeleteCourseVideo(pending.lesson, guardPass);
          setGuardModal(null);
        } else {
          setGuardModal(null);
          ok("Course protection password saved ✔");
        }
      } else if (guardModal.mode === "verify") {
        if (!guardPass) {
          setGuardErr("Please enter the course edit/delete password.");
          return;
        }
        if (pending?.type === "delete" && pending.course) {
          await api(`/courses/${pending.course.id}`, "DELETE", { actionPassword: guardPass });
          setGuardModal(null);
          await reloadCourses();
          ok("Course deleted");
        } else if (pending?.type === "deleteModule" && pending.moduleId) {
          await api("/admin/course-guard/verify", "POST", { password: guardPass });
          await performDeleteMgrModule(pending.moduleId, guardPass);
          setGuardModal(null);
        } else if (pending?.type === "deleteFolder" && pending.folderId) {
          await api("/admin/course-guard/verify", "POST", { password: guardPass });
          await performDeleteMgrFolder(pending.folderId, guardPass);
          setGuardModal(null);
        } else if (pending?.type === "deleteVideo" && pending.lesson) {
          await performDeleteCourseVideo(pending.lesson, guardPass);
          setGuardModal(null);
        } else if (pending?.type === "edit" && pending.course) {
          await api("/admin/course-guard/verify", "POST", { password: guardPass });
          setVerifiedActionPassword(guardPass);
          setGuardModal(null);
          openEditCourse(pending.course);
        } else if (pending?.type === "reverify") {
          await api("/admin/course-guard/verify", "POST", { password: guardPass });
          setVerifiedActionPassword(guardPass);
          setGuardModal(null);
          ok("Verified ✔ Click Save Course Changes to apply.");
        } else {
          setGuardModal(null);
        }
      } else {
        if (guardNextPass.length < 6) {
          setGuardErr("New password must be at least 6 characters.");
          return;
        }
        if (guardNextPass !== guardConfirmPass) {
          setGuardErr("New passwords do not match.");
          return;
        }
        await api("/admin/course-guard/change", "POST", {
          currentPassword: guardPass,
          newPassword: guardNextPass,
        });
        setGuardModal(null);
        ok("Course protection password updated ✔");
      }
    } catch (e2: any) {
      setGuardErr(e2?.message || "Verification failed.");
    } finally {
      setGuardBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div>
          <h2>Courses &amp; Batches ({courses.length})</h2>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            Manage Recorded Courses and Batch Programs (Course Uploads, Mentors &amp; Batch Support).
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          {!guardStatus.viaEnv && canManageGuardPass && (
            <button
              type="button"
              className="crs-uni-edit-btn"
              onClick={() => openGuardModal(guardStatus.configured ? "change" : "setup")}
            >
              {guardStatus.configured ? "🔑 Change Course Password" : "🔒 Set Course Password"}
            </button>
          )}
          {canCreateCourses && (
            <button
              type="button"
              className="crs-add-open-btn"
              onClick={() => {
                resetCourseForm();
                setShowAddModal(true);
              }}
            >
              + Add Course
            </button>
          )}
        </div>
      </div>

      {isMentorOnlyScope && (
        <div
          className="card"
          style={{
            padding: "12px 16px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            border: "1px solid rgba(59, 130, 246, 0.3)",
            background: "rgba(59, 130, 246, 0.06)",
          }}
        >
          <span className="small" style={{ lineHeight: 1.5 }}>
            <strong>Mentor-Only Access Active:</strong> Showing only Recorded Courses &amp; Batch Courses where you are assigned as a Mentor.
          </span>
        </div>
      )}

      {guardModal && (() => {
        const isDeleteAction = Boolean(
          guardModal.pendingAction?.type &&
            ["delete", "deleteModule", "deleteFolder", "deleteVideo"].includes(
              guardModal.pendingAction.type
            )
        );
        const deleteTargetLabel =
          guardModal.pendingAction?.label || `"${guardModal.pendingAction?.course?.title || "course"}"`;
        return (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1300 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="crs-guard-modal-title"
          onMouseDown={(e) => {
            backdropDownRef.current = e.target;
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && backdropDownRef.current === e.currentTarget) {
              setGuardModal(null);
            }
          }}
        >
          <div className="modal-card crs-guard-modal" onClick={(e) => e.stopPropagation()}>
            <header className="crs-add-hero">
              <div className="crs-add-hero-left">
                <span className="crs-add-hero-plus" aria-hidden="true">
                  {isDeleteAction ? "🗑" : "🔒"}
                </span>
                <div>
                  <h3 id="crs-guard-modal-title">
                    {guardModal.mode === "setup"
                      ? "Set Course Edit / Delete Password"
                      : guardModal.mode === "change"
                        ? "Change Course Action Password"
                        : isDeleteAction
                          ? "Confirm Deletion"
                          : "Verify Password to Edit Course"}
                  </h3>
                  <p>
                    {guardModal.mode === "setup"
                      ? "Set a protection password required before editing or deleting any course or content."
                      : guardModal.mode === "change"
                        ? "Verify your current course action password to set a new one."
                        : isDeleteAction
                          ? `Enter password to permanently delete ${deleteTargetLabel}.`
                          : `Enter password to edit "${guardModal.pendingAction?.course?.title || "course"}".`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="crs-add-close-btn"
                onClick={() => setGuardModal(null)}
                aria-label="Close password verification dialog"
              >
                ✕ Close
              </button>
            </header>

            <form className="crs-guard-form" onSubmit={submitCourseGuard}>
              {guardErr && <div className="crs-guard-err">{guardErr}</div>}

              {guardModal.mode === "setup" && (
                <>
                  <div className="crs-add-field">
                    <label htmlFor="crs-guard-setup-pass">Course Action Password *</label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-indigo" aria-hidden="true">🔒</span>
                      <input
                        id="crs-guard-setup-pass"
                        type="password"
                        value={guardPass}
                        onChange={(e) => setGuardPass(e.target.value)}
                        placeholder="Enter password (min 6 characters)"
                        autoFocus
                        required
                      />
                    </div>
                  </div>
                  <div className="crs-add-field">
                    <label htmlFor="crs-guard-setup-confirm">Confirm Password *</label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-cyan" aria-hidden="true">✓</span>
                      <input
                        id="crs-guard-setup-confirm"
                        type="password"
                        value={guardConfirmPass}
                        onChange={(e) => setGuardConfirmPass(e.target.value)}
                        placeholder="Re-enter password"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              {guardModal.mode === "verify" && (
                <div className="crs-add-field">
                  <label htmlFor="crs-guard-verify-pass">Course Edit / Delete Password *</label>
                  <div className="crs-add-input-box">
                    <span className="crs-add-in-ic is-indigo" aria-hidden="true">🔒</span>
                    <input
                      id="crs-guard-verify-pass"
                      type="password"
                      value={guardPass}
                      onChange={(e) => setGuardPass(e.target.value)}
                      placeholder="Enter course action password"
                      autoFocus
                      required
                    />
                  </div>
                </div>
              )}

              {guardModal.mode === "change" && (
                <>
                  <div className="crs-add-field">
                    <label htmlFor="crs-guard-cur-pass">Current Password *</label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-indigo" aria-hidden="true">🔒</span>
                      <input
                        id="crs-guard-cur-pass"
                        type="password"
                        value={guardPass}
                        onChange={(e) => setGuardPass(e.target.value)}
                        placeholder="Enter current password"
                        autoFocus
                        required
                      />
                    </div>
                  </div>
                  <div className="crs-add-field">
                    <label htmlFor="crs-guard-new-pass">New Password *</label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-purple" aria-hidden="true">🔑</span>
                      <input
                        id="crs-guard-new-pass"
                        type="password"
                        value={guardNextPass}
                        onChange={(e) => setGuardNextPass(e.target.value)}
                        placeholder="Enter new password (min 6 characters)"
                        required
                      />
                    </div>
                  </div>
                  <div className="crs-add-field">
                    <label htmlFor="crs-guard-new-confirm">Confirm New Password *</label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-cyan" aria-hidden="true">✓</span>
                      <input
                        id="crs-guard-new-confirm"
                        type="password"
                        value={guardConfirmPass}
                        onChange={(e) => setGuardConfirmPass(e.target.value)}
                        placeholder="Re-enter new password"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="crs-add-form-foot">
                <button
                  type="submit"
                  className={isDeleteAction ? "crs-guard-danger-btn" : "crs-add-submit-btn"}
                  disabled={guardBusy}
                >
                  {guardBusy
                    ? "Verifying..."
                    : guardModal.mode === "setup"
                      ? "🔒 Save Password & Continue →"
                      : guardModal.mode === "change"
                        ? "🔑 Update Password →"
                        : isDeleteAction
                          ? "🗑 Verify & Delete"
                          : "🔓 Unlock & Edit Course →"}
                </button>
                <button
                  type="button"
                  className="crs-add-cancel-btn"
                  onClick={() => setGuardModal(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {showAddModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-course-modal-title"
          onMouseDown={(e) => {
            backdropDownRef.current = e.target;
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && backdropDownRef.current === e.currentTarget) {
              setShowAddModal(false);
            }
          }}
        >
          <div className="modal-card crs-add-modal" onClick={(e) => e.stopPropagation()}>
            {/* Glowing Header Banner */}
            <header className="crs-add-hero">
              <div className="crs-add-hero-left">
                <span className="crs-add-hero-plus" aria-hidden="true">
                  {editingCourseId ? "✎" : "+"}
                </span>
                <div>
                  <h3 id="add-course-modal-title">
                    {editingCourseId ? "Edit Course / Batch" : "Add New Course / Batch"}
                  </h3>
                  <p>
                    {editingCourseId
                      ? "All fields are optional — update what you need and verify the preview on the right."
                      : "All fields are optional — fill in only what you need and see the live preview on the right."}
                  </p>
                </div>
              </div>

              <div className="crs-add-hero-art" aria-hidden="true">
                <svg viewBox="0 0 140 90" fill="none">
                  <rect x="26" y="56" width="84" height="16" rx="4" fill="#6366f1" opacity="0.85" />
                  <rect x="32" y="42" width="76" height="15" rx="4" fill="#ec4899" opacity="0.85" />
                  <polygon points="70,8 118,24 70,40 22,24" fill="#3b82f6" stroke="#93c5fd" strokeWidth="1.5" />
                  <path d="M44,30 L44,41 C44,46 96,46 96,41 L96,30 Z" fill="#1d4ed8" />
                  <line x1="28" y1="26" x2="28" y2="48" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </div>

              <button
                type="button"
                className="crs-add-close-btn"
                onClick={() => setShowAddModal(false)}
                aria-label="Close Add Course panel"
              >
                ✕ Close
              </button>
            </header>

            <div className="crs-add-split">
              {/* Left: Cosmic Form Card */}
              <form className="crs-add-form-card" onSubmit={saveCourse}>
                <div className="crs-add-grid">
                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#38bdf8" }} aria-hidden="true">🎬</span>
                      Course Format (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-cyan" aria-hidden="true">▶</span>
                      <select
                        value={courseType}
                        onChange={(e) => setCourseType(e.target.value === "batch" ? "batch" : "recorded")}
                      >
                        <option value="recorded">Recorded Course (Video + Script)</option>
                        <option value="batch">Batch Course (Recorded Classes + Support)</option>
                      </select>
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#fbbf24" }} aria-hidden="true">✏️</span>
                      Course Title (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-indigo" aria-hidden="true">🎓</span>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Optional (e.g. Full-Stack React Bootcamp)"
                      />
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#f59e0b" }} aria-hidden="true">📁</span>
                      Track / Category (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-purple" aria-hidden="true">⚛</span>
                      <select value={track} onChange={(e) => setTrack(e.target.value)}>
                        <option value="">None / Optional</option>
                        {PRESET_TRACKS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                        <option value="__custom__">Custom Category...</option>
                      </select>
                    </div>
                    {track === "__custom__" && (
                      <div className="crs-add-input-box" style={{ marginTop: 6 }}>
                        <span className="crs-add-in-ic is-purple" aria-hidden="true">✎</span>
                        <input
                          value={customTrack}
                          onChange={(e) => setCustomTrack(e.target.value)}
                          placeholder="Optional custom track name..."
                        />
                      </div>
                    )}
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#34d399" }} aria-hidden="true">📊</span>
                      Level (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-amber" aria-hidden="true">★</span>
                      <select value={level} onChange={(e) => setLevel(e.target.value)}>
                        <option value="">None / Optional</option>
                        {!PRESET_LEVELS.includes(level) && level && (
                          <option value={level}>{level}</option>
                        )}
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#f87171" }} aria-hidden="true">🕒</span>
                      Duration (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-blue" aria-hidden="true">📅</span>
                      <input
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="Optional (e.g. 6 Weeks)"
                      />
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#f472b6" }} aria-hidden="true">🏷</span>
                      Price (optional — 0 / blank for Free)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-amber" aria-hidden="true">৳</span>
                      <input
                        type="number"
                        min={0}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="0 (Free if blank)"
                      />
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#38bdf8" }} aria-hidden="true">📅</span>
                      Course Start Date (Arrival Date, optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-cyan" aria-hidden="true">📅</span>
                      <input
                        type="date"
                        value={courseStartDate}
                        onChange={(e) => setCourseStartDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#fbbf24" }} aria-hidden="true">⏳</span>
                      Admission Last Date (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-amber" aria-hidden="true">⏳</span>
                      <input
                        type="date"
                        value={enrollmentLastDate}
                        onChange={(e) => setEnrollmentLastDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#a78bfa" }} aria-hidden="true">👤</span>
                      Instructor (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-purple" aria-hidden="true">👤</span>
                      <input
                        value={instructor}
                        placeholder="Optional (leave blank if none)"
                        onChange={(e) => {
                          const val = e.target.value;
                          setInstructor(val);
                          setInstructorEdited(true);
                          if (mentorsList.length === 0) {
                            setMentorsEdited(false);
                          } else if (
                            !mentorsEdited &&
                            mentorsList.length === 1 &&
                            mentorsList[0]?.id?.startsWith("m_auto_")
                          ) {
                            if (!val.trim()) {
                              setMentorsList([]);
                            } else {
                              setMentorsList([{ ...mentorsList[0], name: val }]);
                            }
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="crs-add-field">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#60a5fa" }} aria-hidden="true">🏷</span>
                      Batch Name (optional)
                    </label>
                    <div className="crs-add-input-box">
                      <span className="crs-add-in-ic is-indigo" aria-hidden="true">📦</span>
                      <input
                        value={batchName}
                        onChange={(e) => setBatchName(e.target.value)}
                        placeholder="Optional (e.g. Batch-1)"
                      />
                    </div>
                  </div>

                  {isBatch && (
                    <>
                      <div className="crs-add-field">
                        <label>
                          <span className="crs-add-lic" style={{ color: "#38bdf8" }} aria-hidden="true">📅</span>
                          Class Publish Schedule
                        </label>
                        <div className="crs-add-input-box">
                          <span className="crs-add-in-ic is-cyan" aria-hidden="true">🕒</span>
                          <input
                            value={dailySchedule}
                            onChange={(e) => setDailySchedule(e.target.value)}
                            placeholder="Optional (e.g. Sun, Tue, Thu · 8:30 PM)"
                          />
                        </div>
                      </div>

                      <div className="crs-add-field">
                        <label>
                          <span className="crs-add-lic" style={{ color: "#34d399" }} aria-hidden="true">💺</span>
                          Total Batch Seats (optional)
                        </label>
                        <div className="crs-add-input-box">
                          <span className="crs-add-in-ic is-amber" aria-hidden="true">#</span>
                          <input
                            type="number"
                            min={0}
                            value={seatsTotal}
                            onChange={(e) => setSeatsTotal(e.target.value)}
                            placeholder="Optional (e.g. 30)"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="crs-add-field full">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#60a5fa" }} aria-hidden="true">🖼</span>
                      Banner Image (URL or Upload, optional)
                    </label>
                    <div className="crs-add-banner-row">
                      <div className="crs-add-input-box" style={{ flex: 1 }}>
                        <span className="crs-add-in-ic is-indigo" aria-hidden="true">🌐</span>
                        <input
                          value={banner.startsWith("data:") ? "" : banner}
                          onChange={(e) => setBanner(e.target.value)}
                          placeholder={banner.startsWith("data:") ? "Uploaded image attached (or paste new URL)" : "Optional — https://... or upload image"}
                        />
                      </div>
                      <label className="crs-add-upload-btn" style={{ opacity: uploadingBanner ? 0.65 : 1 }}>
                        {uploadingBanner ? "Uploading..." : "☁ Upload Banner"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif,image/*"
                          style={{ display: "none" }}
                          disabled={uploadingBanner}
                          onChange={uploadBanner}
                        />
                      </label>
                      {banner && (
                        <button
                          type="button"
                          className="crs-add-cancel-btn"
                          onClick={() => setBanner("")}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {banner.startsWith("data:") && (
                      <span style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: 700 }}>
                        ✓ Uploaded banner image attached (preview updated on right)
                      </span>
                    )}
                  </div>

                  <div className="crs-add-field full">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span className="crs-add-lic" style={{ color: "#93c5fd" }} aria-hidden="true">📝</span>
                        Short Description (optional, max 160 chars)
                      </label>
                      <span
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          color: description.length >= 150 ? "#fbbf24" : "#94a3b8",
                        }}
                      >
                        {description.length}/160
                      </span>
                    </div>
                    <div className="crs-add-input-box is-textarea">
                      <textarea
                        rows={2}
                        maxLength={160}
                        value={description}
                        onChange={(e) => setDescription(e.target.value.slice(0, 160))}
                        placeholder="Optional short summary shown on course cards (max 160 characters)..."
                      />
                    </div>
                  </div>

                  <div className="crs-add-field full">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span className="crs-add-lic" style={{ color: "#34d399" }} aria-hidden="true">📄</span>
                        Full Description (optional, shown in View Details)
                      </label>
                      <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#94a3b8" }}>
                        {fullDescription.length}/4000
                      </span>
                    </div>
                    <div className="crs-add-input-box is-textarea">
                      <textarea
                        rows={4}
                        maxLength={4000}
                        value={fullDescription}
                        onChange={(e) => setFullDescription(e.target.value.slice(0, 4000))}
                        placeholder="Write detailed course overview, prerequisites, projects, and outcomes shown when students click View Details..."
                      />
                    </div>
                  </div>

                  <div className="crs-add-field full">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span className="crs-add-lic" style={{ color: "#38bdf8" }} aria-hidden="true">👨‍🏫</span>
                        Meet Your Instructors &amp; Mentors (optional custom cards)
                      </label>
                      <button
                        type="button"
                        className="crs-add-cancel-btn"
                        style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                        onClick={() => {
                          setMentorsEdited(true);
                          setMentorsList((prev) => [
                            ...prev,
                            {
                              id: `m_${Date.now()}_${prev.length + 1}`,
                              name: prev.length === 0 ? (instructor || me.name) : "",
                              initials: "M",
                              role: prev.length === 0 ? "Lead Course Instructor" : isBatch ? "Co-Mentor & Code Reviewer" : "Co-Instructor",
                              specialty: effectiveTrack ? `${effectiveTrack} Specialist` : "",
                              bio: "",
                              avatar: "",
                            },
                          ]);
                        }}
                      >
                        + Add Mentor Card
                      </button>
                    </div>
                    {mentorsList.length === 0 ? (
                      <p style={{ margin: "4px 0 0", fontSize: "0.76rem", color: "#94a3b8" }}>
                        {mentorsEdited
                          ? 'All mentor cards removed (none will appear on Course Details). Click "+ Add Mentor Card" to add one, or type an Instructor above to auto-generate.'
                          : 'Auto-generated from Instructor name above, or click "+ Add Mentor Card" to customize Role, Specialty, Bio & Photo.'}
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: 10, marginTop: 6 }}>
                        {mentorsList.map((m, idx) => (
                          <div key={m.id || idx} className="crs-mentor-editor-card is-dark">
                            <div className="crs-mentor-editor-top">
                              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <strong>Mentor #{idx + 1}</strong>
                                {m.memberId && (
                                  <span style={{ fontSize: "0.72rem", color: "#34d399", fontWeight: 600 }}>
                                    ✓ Linked Team Member
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                className="crs-add-cancel-btn"
                                style={{ padding: "3px 9px", fontSize: "0.74rem" }}
                                onClick={() => {
                                  const nextList = mentorsList.filter((_, i) => i !== idx);
                                  setMentorsEdited(true);
                                  setMentorsList(nextList);
                                  if (nextList.length === 0 && !instructorEdited) {
                                    setInstructor("");
                                  }
                                }}
                              >
                                Remove
                              </button>
                            </div>
                            <div className="crs-mentor-editor-grid">
                              {teamMembers.length > 0 && (
                                <div className="crs-add-field full">
                                  <label>Link Team Member (grants Mentor access)</label>
                                  <div className="crs-add-input-box">
                                    <select
                                      value={m.memberId || ""}
                                      onChange={(e) => {
                                        const pickedId = e.target.value;
                                        if (!pickedId) {
                                          updateFormMentor(idx, { memberId: "", memberEmail: "" });
                                          return;
                                        }
                                        const tm = teamMembers.find((u) => String(u.id) === pickedId);
                                        if (!tm) return;
                                        updateFormMentor(idx, {
                                          memberId: String(tm.id),
                                          memberEmail: String(tm.email || ""),
                                          name: String(tm.name || m.name || ""),
                                          specialty: m.specialty || String(tm.position || tm.department || ""),
                                          avatar: m.avatar || String(tm.photo || ""),
                                        });
                                      }}
                                    >
                                      <option value="">— Custom / External Mentor (not linked) —</option>
                                      {teamMembers.map((tm) => (
                                        <option key={tm.id} value={tm.id}>
                                          {tm.name} ({ROLE_LABEL[tm.role] ?? tm.role}{tm.position ? ` · ${tm.position}` : ""})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              )}
                              <div className="crs-add-field">
                                <label>Name *</label>
                                <div className="crs-add-input-box">
                                  <input
                                    value={m.name}
                                    required
                                    onChange={(e) => updateFormMentor(idx, { name: e.target.value })}
                                    placeholder="Instructor name"
                                  />
                                </div>
                              </div>
                              <div className="crs-add-field">
                                <label>Role Badge</label>
                                <div className="crs-add-input-box">
                                  <input
                                    value={m.role}
                                    onChange={(e) => updateFormMentor(idx, { role: e.target.value })}
                                    placeholder="Lead Course Instructor"
                                  />
                                </div>
                              </div>
                              <div className="crs-add-field">
                                <label>Specialty</label>
                                <div className="crs-add-input-box">
                                  <input
                                    value={m.specialty}
                                    onChange={(e) => updateFormMentor(idx, { specialty: e.target.value })}
                                    placeholder="Frontend Engineering Specialist"
                                  />
                                </div>
                              </div>
                              <div className="crs-add-field">
                                <label>Photo URL or Upload</label>
                                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                  <div className="crs-add-input-box" style={{ flex: 1 }}>
                                    <input
                                      value={m.avatar?.startsWith("data:") ? "" : m.avatar || ""}
                                      onChange={(e) => updateFormMentor(idx, { avatar: e.target.value })}
                                      placeholder={m.avatar?.startsWith("data:") ? "Photo attached" : "https://..."}
                                    />
                                  </div>
                                  <label className="crs-add-upload-btn" style={{ padding: "8px 10px", fontSize: "0.75rem" }}>
                                    ☁ Photo
                                    <input
                                      type="file"
                                      accept="image/*"
                                      style={{ display: "none" }}
                                      onChange={(e) => uploadCourseMentorPhoto(idx, e, "form")}
                                    />
                                  </label>
                                </div>
                              </div>
                              <div className="crs-add-field full">
                                <label>Bio</label>
                                <div className="crs-add-input-box is-textarea">
                                  <textarea
                                    rows={2}
                                    value={m.bio}
                                    onChange={(e) => updateFormMentor(idx, { bio: e.target.value })}
                                    placeholder="Short mentor bio..."
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {isBatch && (
                      <div className="crs-mentor-editor-card is-dark" style={{ marginTop: 8 }}>
                        <div className="crs-mentor-editor-top">
                          <strong>Batch Support Mentors Card</strong>
                          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.78rem", color: "#cbd5e1" }}>
                            <input
                              type="checkbox"
                              checked={!supportMentorForm.hidden}
                              onChange={(e) =>
                                setSupportMentorForm((prev) => ({ ...prev, hidden: !e.target.checked }))
                              }
                            />
                            Show support card
                          </label>
                        </div>
                        {!supportMentorForm.hidden && (
                          <div className="crs-mentor-editor-grid">
                            <div className="crs-add-field">
                              <label>Card Title</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={supportMentorForm.name}
                                  onChange={(e) =>
                                    setSupportMentorForm((prev) => ({ ...prev, name: e.target.value }))
                                  }
                                  placeholder={`Dedicated ${batchName || "Batch-1"} Support Mentors`}
                                />
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Badge</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={supportMentorForm.role}
                                  onChange={(e) =>
                                    setSupportMentorForm((prev) => ({ ...prev, role: e.target.value }))
                                  }
                                  placeholder="Daily Q&A & Debugging"
                                />
                              </div>
                            </div>
                            <div className="crs-add-field full">
                              <label>Specialty</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={supportMentorForm.specialty}
                                  onChange={(e) =>
                                    setSupportMentorForm((prev) => ({ ...prev, specialty: e.target.value }))
                                  }
                                  placeholder="Batch Support Desk · Code & Project Reviews"
                                />
                              </div>
                            </div>
                            <div className="crs-add-field full">
                              <label>Description</label>
                              <div className="crs-add-input-box is-textarea">
                                <textarea
                                  rows={2}
                                  value={supportMentorForm.bio}
                                  onChange={(e) =>
                                    setSupportMentorForm((prev) => ({ ...prev, bio: e.target.value }))
                                  }
                                  placeholder="Help desk mentors respond inside your Batch Support workspace..."
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="crs-add-field full">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span className="crs-add-lic" style={{ color: "#fbbf24" }} aria-hidden="true">📁</span>
                        Module Folders (no time limit) &amp; Timely Course Extra XP (optional)
                      </label>
                      <button
                        type="button"
                        className="crs-add-cancel-btn"
                        style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                        onClick={() =>
                          setCourseFoldersForm((prev) => [
                            ...prev,
                            {
                              id: `fld_${Date.now()}_${prev.length + 1}`,
                              title: "",
                              extraXp: "",
                              createdAt: new Date().toISOString(),
                            },
                          ])
                        }
                      >
                        + Create Folder
                      </button>
                    </div>
                    <p style={{ margin: "2px 0 6px", fontSize: "0.75rem", color: "#94a3b8" }}>
                      Folders have no time limit. Completing the full course within the optional Course Time Limit simply awards Extra XP — the course never turns off or expires.
                    </p>
                    <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
                      <div className="crs-add-input-box">
                        <span className="crs-add-in-ic is-amber" aria-hidden="true">⏱</span>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={completionLimitDays}
                          onChange={(e) => setCompletionLimitDays(e.target.value)}
                          placeholder="Course Bonus Days (e.g. 7 — never locks)"
                        />
                      </div>
                      <div className="crs-add-input-box">
                        <span className="crs-add-in-ic is-cyan" aria-hidden="true">⭐</span>
                        <input
                          type="number"
                          min={0}
                          value={completionExtraXp}
                          onChange={(e) => setCompletionExtraXp(e.target.value)}
                          placeholder="Timely Extra XP Bonus (e.g. 200)"
                        />
                      </div>
                    </div>
                    {courseFoldersForm.length > 0 && (
                      <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
                        {courseFoldersForm.map((fld, idx) => {
                          const itemsInFld = folderItemsDraft.filter((it) => it.folderId === fld.id);
                          return (
                            <div key={fld.id} className="crs-mentor-editor-card is-dark" style={{ padding: 10, display: "grid", gap: 8 }}>
                              <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1.4fr 0.9fr auto", gap: 8, alignItems: "center" }}>
                                <div className="crs-add-input-box">
                                  <input
                                    value={fld.title}
                                    onChange={(e) =>
                                      setCourseFoldersForm((prev) =>
                                        prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                                      )
                                    }
                                    placeholder={`Folder ${idx + 1} Name`}
                                  />
                                </div>
                                <div className="crs-add-input-box">
                                  <input
                                    type="number"
                                    min={0}
                                    value={fld.extraXp}
                                    onChange={(e) =>
                                      setCourseFoldersForm((prev) =>
                                        prev.map((x, i) => (i === idx ? { ...x, extraXp: e.target.value } : x))
                                      )
                                    }
                                    placeholder="Folder Bonus XP (optional)"
                                  />
                                </div>
                                <button
                                  type="button"
                                  className="crs-uni-delete-btn"
                                  style={{ padding: "7px 10px" }}
                                  onClick={() => {
                                    setCourseFoldersForm((prev) => prev.filter((_, i) => i !== idx));
                                    setFolderItemsDraft((prev) => prev.filter((it) => it.folderId !== fld.id));
                                  }}
                                >
                                  🗑
                                </button>
                              </div>

                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                                <span style={{ fontSize: "0.74rem", color: "#93c5fd" }}>
                                  Items in this folder ({itemsInFld.length})
                                </span>
                                <button
                                  type="button"
                                  className="crs-add-cancel-btn"
                                  style={{ padding: "4px 10px", fontSize: "0.73rem" }}
                                  onClick={() =>
                                    setFolderItemsDraft((prev) => [
                                      ...prev,
                                      {
                                        id: `l${Date.now()}_${prev.length + 1}`,
                                        folderId: fld.id,
                                        title: "",
                                        itemType: "video",
                                        videoUrl: "",
                                        script: "",
                                      },
                                    ])
                                  }
                                >
                                  + Add Class / Note inside {fld.title.trim() || `Folder ${idx + 1}`}
                                </button>
                              </div>

                              {itemsInFld.map((it) => (
                                <div
                                  key={it.id}
                                  className="resp-grid-stack"
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "0.7fr 1.2fr 1.2fr auto",
                                    gap: 6,
                                    alignItems: "center",
                                  }}
                                >
                                  <div className="crs-add-input-box">
                                    <select
                                      value={it.itemType}
                                      onChange={(e) =>
                                        setFolderItemsDraft((prev) =>
                                          prev.map((x) =>
                                            x.id === it.id
                                              ? { ...x, itemType: e.target.value as "video" | "note" | "input" }
                                              : x
                                          )
                                        )
                                      }
                                    >
                                      <option value="video">🎬 Video</option>
                                      <option value="note">📝 Note</option>
                                      <option value="input">📥 Task</option>
                                    </select>
                                  </div>
                                  <div className="crs-add-input-box">
                                    <input
                                      value={it.title}
                                      onChange={(e) =>
                                        setFolderItemsDraft((prev) =>
                                          prev.map((x) => (x.id === it.id ? { ...x, title: e.target.value } : x))
                                        )
                                      }
                                      placeholder="Title (optional)"
                                    />
                                  </div>
                                  <div className="crs-add-input-box">
                                    <input
                                      value={it.itemType === "video" ? it.videoUrl : it.script}
                                      onChange={(e) =>
                                        setFolderItemsDraft((prev) =>
                                          prev.map((x) =>
                                            x.id === it.id
                                              ? it.itemType === "video"
                                                ? { ...x, videoUrl: e.target.value }
                                                : { ...x, script: e.target.value }
                                              : x
                                          )
                                        )
                                      }
                                      placeholder={it.itemType === "video" ? "Video URL (optional)" : "Note / Instructions"}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    className="crs-uni-delete-btn"
                                    style={{ padding: "5px 8px" }}
                                    onClick={() =>
                                      setFolderItemsDraft((prev) => prev.filter((x) => x.id !== it.id))
                                    }
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="crs-add-field full">
                    <label>
                      <span className="crs-add-lic" style={{ color: "#a78bfa" }} aria-hidden="true">📚</span>
                      {isBatch
                        ? "Initial Recorded Classes (one per line, optional)"
                        : "Recorded Classes / Modules (one per line, optional)"}
                    </label>
                    <div className="crs-add-input-box is-textarea">
                      <textarea
                        rows={3}
                        value={lessonsText}
                        onChange={(e) => setLessonsText(e.target.value)}
                        placeholder="Optional — leave blank to add videos, folders, notes & tasks anytime via Manage Videos"
                      />
                    </div>
                  </div>
                </div>

                <div className="crs-add-form-foot">
                  <button type="submit" className="crs-add-submit-btn" disabled={busy || uploadingBanner}>
                    {busy
                      ? "Saving..."
                      : uploadingBanner
                        ? "Uploading Banner..."
                        : editingCourseId
                          ? "💾 Save Course Changes →"
                          : isBatch
                            ? "🚀 Add Batch Course →"
                            : "🚀 Add Recorded Course →"}
                  </button>
                  <button
                    type="button"
                    className="crs-add-cancel-btn"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingCourseId(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>

              {/* Right: Student Portal Preview */}
              <aside className="crs-add-preview-panel" aria-label="Course preview">
                <CourseShowcaseCard
                  title={title}
                  description={description}
                  track={effectiveTrack}
                  level={level}
                  duration={duration}
                  price={numericPrice}
                  bannerSrc={previewBanner}
                  isBatch={isBatch}
                  batchName={batchName}
                  batchSchedule={dailySchedule}
                  courseStartDate={courseStartDate}
                  enrollmentLastDate={enrollmentLastDate}
                  batchStatus={isBatch ? "Enroll Now" : undefined}
                  previewBar={{ viewLabel: isBatch ? "Batch Course View" : "Recorded Course View" }}
                  lockBadge={
                    numericPrice === 0
                      ? { label: "✓ Free Access", tone: "open" }
                      : isBatch
                        ? { label: `🎓 ${batchName || "Batch"}`, tone: "batch" }
                        : { label: "🔒 Recorded Course", tone: "lock" }
                  }
                  footerAction={
                    <button type="button" className="crs-uni-cta" style={{ pointerEvents: "none" }}>
                      <span className="crs-uni-cta-label">
                        {isBatch
                          ? `🎓 Enroll Now${batchName.trim() ? ` (${batchName.trim()})` : ""} · ${numericPrice === 0 ? "Free" : money(numericPrice)}`
                          : numericPrice === 0
                            ? "🎓 Enroll Free & Watch Recorded"
                            : `🛒 Buy Recorded Course · ${money(numericPrice)}`}
                      </span>
                      <span className="crs-uni-cta-arrow" aria-hidden="true">→</span>
                    </button>
                  }
                />
              </aside>
            </div>
          </div>
        </div>
      )}

      {/* Admin Batch & Video Manager Modal (Daily Class + Add/Edit Videos + Batch Support) */}
      {managingBatch && (() => {
        const isManagingBatchCourse = managingBatch.courseType === "batch" || managingBatch.courseType === "live";
        const courseLessons: Row[] = Array.isArray(managingBatch.lessons) ? managingBatch.lessons : [];
        return (
          <div
            className="modal-backdrop crs-batch-full-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="batch-mgr-title"
            onMouseDown={(e) => {
              backdropDownRef.current = e.target;
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget && backdropDownRef.current === e.currentTarget) {
                setManagingBatch(null);
              }
            }}
          >
            <div className="modal-card crs-add-modal crs-batch-full-modal" onClick={(e) => e.stopPropagation()}>
              <header className="crs-add-hero">
                <div className="crs-add-hero-left">
                  <span className="crs-add-hero-plus" aria-hidden="true">
                    {isManagingBatchCourse ? "📦" : "🎬"}
                  </span>
                  <div>
                    <h3 id="batch-mgr-title">
                      {isManagingBatchCourse
                        ? `${managingBatch.batchName || "Batch-1"} Manager — ${managingBatch.title}`
                        : `Course Video Manager — ${managingBatch.title}`}
                    </h3>
                    <p>
                      {isManagingBatchCourse
                        ? "Upload or edit batch recorded classes, update batch info & mentors, and reply to Batch Support."
                        : "Add new videos (upload MP4/WebM or paste YouTube/Drive/MP4 URL), edit existing lessons, and organize course notes."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="crs-add-close-btn"
                  onClick={() => setManagingBatch(null)}
                >
                  ✕ Close
                </button>
              </header>

              <div className="crs-batch-mgr-body">
                <div className="crs-batch-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={batchMgrTab === "recording"}
                    className={`crs-batch-tab ${batchMgrTab === "recording" ? "on" : ""}`}
                    onClick={() => setBatchMgrTab("recording")}
                  >
                    🎬 Add / Manage Content ({courseLessons.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={batchMgrTab === "submissions"}
                    className={`crs-batch-tab ${batchMgrTab === "submissions" ? "on" : ""}`}
                    onClick={() => {
                      setBatchMgrTab("submissions");
                      loadCourseSubmissions(managingBatch.id);
                    }}
                  >
                    📥 Submissions ({mgrSubmissions.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={batchMgrTab === "quizResults"}
                    className={`crs-batch-tab ${batchMgrTab === "quizResults" ? "on" : ""}`}
                    onClick={() => {
                      setBatchMgrTab("quizResults");
                      setSelectedQuizResultId(null);
                      setSelectedQuizStudentId(null);
                      loadCourseQuizResults(managingBatch.id);
                    }}
                  >
                    ❓ Quiz Results ({mgrQuizResults.reduce((s, q) => s + Number(q.submissionCount || 0), 0)})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={batchMgrTab === "mentors"}
                    className={`crs-batch-tab ${batchMgrTab === "mentors" ? "on" : ""}`}
                    onClick={() => setBatchMgrTab("mentors")}
                  >
                    👨‍🏫 Mentors ({mgrMentors.length})
                  </button>
                  {isManagingBatchCourse && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={batchMgrTab === "support"}
                      className={`crs-batch-tab ${batchMgrTab === "support" ? "on" : ""}`}
                      onClick={() => {
                        setBatchMgrTab("support");
                        loadBatchSupport(managingBatch.id);
                      }}
                    >
                      🛟 Batch Support ({batchSupportList.length})
                    </button>
                  )}
                  {isManagingBatchCourse && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={batchMgrTab === "daily"}
                      className={`crs-batch-tab ${batchMgrTab === "daily" ? "on" : ""}`}
                      onClick={() => setBatchMgrTab("daily")}
                    >
                      📦 Batch Info
                    </button>
                  )}
                </div>

                {batchMgrTab === "daily" && isManagingBatchCourse && (
                  <form className="crs-add-form-card" onSubmit={saveDailyClass}>
                    <div className="crs-add-grid">
                      <div className="crs-add-field">
                        <label>Batch Name</label>
                        <div className="crs-add-input-box">
                          <input value={mgrBatchName} onChange={(e) => setMgrBatchName(e.target.value)} placeholder="Batch-1" required />
                        </div>
                      </div>
                      <div className="crs-add-field">
                        <label>Class Publish Schedule</label>
                        <div className="crs-add-input-box">
                          <input value={mgrDailySchedule} onChange={(e) => setMgrDailySchedule(e.target.value)} placeholder="Optional" />
                        </div>
                      </div>
                    </div>
                    <div className="crs-add-form-foot">
                      <button type="submit" className="crs-add-submit-btn" disabled={mgrBusy}>
                        {mgrBusy ? "Saving..." : "💾 Save Batch Info"}
                      </button>
                    </div>
                  </form>
                )}

                {batchMgrTab === "submissions" && (() => {
                  const pendingSubs = mgrSubmissions.filter((s) => !s.marked);
                  const markedSubs = mgrSubmissions.filter((s) => Boolean(s.marked));
                  const baseList = subFilterTab === "pending" ? pendingSubs : markedSubs;
                  const q = subSearch.trim().toLowerCase();
                  const filteredSubs = q
                    ? baseList.filter((s) => {
                        const hay = `${s.studentName || ""} ${s.studentEmail || ""} ${s.studentPhone || ""} ${s.studentCode || ""} ${s.lessonTitle || ""}`.toLowerCase();
                        return hay.includes(q);
                      })
                    : baseList;

                  const renderAnswerEntries = (answersObj: Record<string, any>, inputFields: Row[]) => {
                    const fieldMap = new Map<string, string>();
                    for (const f of inputFields) {
                      if (f?.id) fieldMap.set(String(f.id), String(f.label || f.id));
                    }
                    const entries = Object.entries(answersObj || {});
                    if (entries.length === 0) {
                      return <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>No input answers attached.</div>;
                    }
                    return entries.map(([key, val], i) => {
                      const rawStr = String(val ?? "").trim();
                      const label = fieldMap.get(key) || (key.startsWith("inp_") ? `Answer #${i + 1}` : key);
                      const links = extractSafeLinks(rawStr);
                      const isPureUrl = links.length === 1 && links[0] === safeHref(rawStr);
                      return (
                        <div
                          key={key}
                          style={{
                            fontSize: "0.82rem",
                            color: "#e2e8f0",
                            background: "rgba(15, 23, 42, 0.78)",
                            border: "1px solid rgba(148, 163, 184, 0.16)",
                            padding: "9px 12px",
                            borderRadius: 10,
                            display: "grid",
                            gap: 6,
                          }}
                        >
                          <div style={{ fontSize: "0.74rem", color: "#94a3b8", fontWeight: 600 }}>{label}</div>
                          {!isPureUrl && (
                            <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.5 }}>
                              {rawStr || "—"}
                            </div>
                          )}
                          {links.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                              {links.map((url) => (
                                <a
                                  key={url}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 6,
                                    padding: "5px 10px",
                                    borderRadius: 8,
                                    background: "rgba(56, 189, 248, 0.14)",
                                    border: "1px solid rgba(56, 189, 248, 0.35)",
                                    color: "#7dd3fc",
                                    fontSize: "0.78rem",
                                    fontWeight: 600,
                                    textDecoration: "none",
                                    wordBreak: "break-all",
                                  }}
                                >
                                  <span>🔗 {url}</span>
                                  <span style={{ flexShrink: 0 }}>↗</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    });
                  };

                  return (
                    <div className="crs-add-form-card" style={{ gap: 14 }}>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                          <button
                            type="button"
                            className={`crs-batch-tab ${subFilterTab === "pending" ? "on" : ""}`}
                            onClick={() => {
                              setSubFilterTab("pending");
                              setActiveSubPanel(null);
                            }}
                          >
                            📥 Submissions ({pendingSubs.length})
                          </button>
                          <button
                            type="button"
                            className={`crs-batch-tab ${subFilterTab === "marked" ? "on" : ""}`}
                            onClick={() => {
                              setSubFilterTab("marked");
                              setActiveSubPanel(null);
                            }}
                          >
                            ✅ Marked ({markedSubs.length})
                          </button>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", flex: "1 1 260px", justifyContent: "flex-end" }}>
                          <div className="crs-add-input-box" style={{ flex: "1 1 210px", maxWidth: 320 }}>
                            <span className="crs-add-in-ic is-indigo" aria-hidden="true">🔍</span>
                            <input
                              value={subSearch}
                              onChange={(e) => setSubSearch(e.target.value)}
                              placeholder={`Search ${subFilterTab === "pending" ? "submissions" : "marked"} (name, email, task)...`}
                            />
                          </div>
                          {subSearch && (
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                              onClick={() => setSubSearch("")}
                            >
                              ✕ Clear
                            </button>
                          )}
                          <button
                            type="button"
                            className="crs-add-cancel-btn"
                            style={{ padding: "6px 10px", fontSize: "0.76rem" }}
                            onClick={() => loadCourseSubmissions(managingBatch.id)}
                          >
                            ↻ Refresh
                          </button>
                        </div>
                      </div>

                      {filteredSubs.length === 0 ? (
                        <div
                          style={{
                            padding: "22px 16px",
                            borderRadius: 12,
                            border: "1px dashed rgba(148, 163, 184, 0.25)",
                            textAlign: "center",
                            color: "#94a3b8",
                            fontSize: "0.84rem",
                          }}
                        >
                          {q
                            ? `No ${subFilterTab === "pending" ? "unmarked submissions" : "marked submissions"} matched "${subSearch.trim()}".`
                            : subFilterTab === "pending"
                              ? "All student submissions are marked! Check the Marked tab to view or edit grades."
                              : "No submissions have been marked yet. Mark a submission from the Submissions tab to move it here."}
                        </div>
                      ) : (
                        <div style={{ display: "grid", gap: 12 }}>
                          {filteredSubs.map((sub) => {
                            const isStudentOpen = activeSubPanel?.id === sub.id && activeSubPanel?.mode === "student";
                            const isSubmissionOpen = activeSubPanel?.id === sub.id && activeSubPanel?.mode === "submission";
                            const isResubmitted = Number(sub.submitCount || 1) > 1 || Boolean(sub.resubmittedAt);
                            const resubCount = Math.max(0, Number(sub.submitCount || 1) - 1);
                            const maxMark = Math.max(1, Number(sub.maxMark || 60));
                            const rewardLabel = String(sub.rewardName || "Mark");
                            const historyList: Row[] = Array.isArray(sub.history) ? sub.history : [];
                            const lastMarkedHistory: Row | null =
                              [...historyList]
                                .reverse()
                                .find((h) => Boolean(h?.marked) && h?.awardedMark !== null && h?.awardedMark !== undefined) ||
                              null;
                            const inputFields: Row[] = Array.isArray(sub.inputFields) ? sub.inputFields : [];
                            const draft = gradeInputs[sub.id] || {
                              mark: sub.marked && sub.awardedMark !== null ? String(sub.awardedMark) : "",
                              maxMark: String(maxMark),
                              feedback: String(sub.examinerFeedback || ""),
                            };
                            const prog = sub.studentCourseProgress || {};
                            const socialObj = sub.studentSocial && typeof sub.studentSocial === "object" ? sub.studentSocial : {};
                            const safePortfolio = sub.studentPortfolio ? safeHref(String(sub.studentPortfolio)) : "";

                            return (
                              <div key={sub.id} className="crs-mentor-editor-card is-dark" style={{ gap: 12 }}>
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    gap: 12,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <div style={{ display: "grid", gap: 4 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                      <strong style={{ fontSize: "0.95rem", color: "#f8fafc" }}>{sub.studentName}</strong>
                                      {sub.studentEmail && (
                                        <span style={{ color: "#94a3b8", fontSize: "0.78rem" }}>({sub.studentEmail})</span>
                                      )}
                                      {isResubmitted && (
                                        <span
                                          style={{
                                            fontSize: "0.72rem",
                                            fontWeight: 700,
                                            padding: "2px 8px",
                                            borderRadius: 999,
                                            background: "rgba(245, 158, 11, 0.16)",
                                            border: "1px solid rgba(245, 158, 11, 0.4)",
                                            color: "#fbbf24",
                                          }}
                                        >
                                          🔄 Resubmitted{resubCount > 1 ? ` (×${resubCount})` : ""}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: "0.8rem", color: "#93c5fd" }}>
                                      Task: <strong>{sub.lessonTitle}</strong>
                                    </div>
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: "0.76rem", color: "#cbd5e1" }}>
                                      <span>📅 Submitted: {formatSubDateTime(sub.firstSubmittedAt, sub.firstSubmittedDate)}</span>
                                      {isResubmitted && (
                                        <span style={{ color: "#fcd34d" }}>
                                          🔄 Resubmitted: {formatSubDateTime(sub.resubmittedAt || sub.submittedAt, sub.resubmittedDate || sub.submittedDate)}
                                        </span>
                                      )}
                                      {sub.marked && sub.markedAt && (
                                        <span style={{ color: "#86efac" }}>
                                          ✅ Marked: {formatSubDateTime(sub.markedAt)} {sub.markedBy ? `by ${sub.markedBy}` : ""}
                                        </span>
                                      )}
                                    </div>
                                    {lastMarkedHistory && (
                                      <div
                                        style={{
                                          marginTop: 4,
                                          padding: "7px 11px",
                                          borderRadius: 8,
                                          background: "rgba(16, 185, 129, 0.1)",
                                          border: "1px solid rgba(16, 185, 129, 0.28)",
                                          fontSize: "0.76rem",
                                          color: "#d1fae5",
                                          display: "grid",
                                          gap: 3,
                                        }}
                                      >
                                        <div>
                                          <strong style={{ color: "#6ee7b7" }}>
                                            📋 Previous Result (Attempt #{lastMarkedHistory.attempt || 1}):{" "}
                                            {lastMarkedHistory.awardedMark} / {Number(lastMarkedHistory.maxMark || maxMark)}{" "}
                                            {String(lastMarkedHistory.rewardName || rewardLabel)}
                                          </strong>
                                          {lastMarkedHistory.markedAt && (
                                            <span style={{ color: "#94a3b8", marginLeft: 8 }}>
                                              · {formatSubDateTime(lastMarkedHistory.markedAt)}
                                              {lastMarkedHistory.markedBy ? ` by ${lastMarkedHistory.markedBy}` : ""}
                                            </span>
                                          )}
                                        </div>
                                        <div style={{ color: String(lastMarkedHistory.examinerFeedback || "").trim() ? "#bae6fd" : "#94a3b8" }}>
                                          <strong>💬 Previous Feedback:</strong>{" "}
                                          {String(lastMarkedHistory.examinerFeedback || "").trim() || "No feedback given"}
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                                    <span
                                      className="crs-tier-pill"
                                      style={
                                        sub.marked
                                          ? {
                                              background: "rgba(16, 185, 129, 0.16)",
                                              borderColor: "rgba(16, 185, 129, 0.45)",
                                              color: "#6ee7b7",
                                            }
                                          : {
                                              background: "rgba(59, 130, 246, 0.14)",
                                              borderColor: "rgba(59, 130, 246, 0.4)",
                                              color: "#93c5fd",
                                            }
                                      }
                                    >
                                      {sub.marked
                                        ? `✅ ${sub.awardedMark} / ${maxMark} ${rewardLabel}`
                                        : `⏳ — / ${maxMark} ${rewardLabel}`}
                                    </span>

                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                      <button
                                        type="button"
                                        className="crs-add-cancel-btn"
                                        style={{
                                          padding: "5px 11px",
                                          fontSize: "0.76rem",
                                          borderColor: isStudentOpen ? "#38bdf8" : undefined,
                                          color: isStudentOpen ? "#7dd3fc" : undefined,
                                        }}
                                        onClick={() =>
                                          setActiveSubPanel(isStudentOpen ? null : { id: sub.id, mode: "student" })
                                        }
                                      >
                                        👤 {isStudentOpen ? "Hide Student Details" : "Student Details"}
                                      </button>
                                      <button
                                        type="button"
                                        className="crs-uni-manage-btn"
                                        style={{ padding: "5px 12px", fontSize: "0.76rem" }}
                                        onClick={() => {
                                          if (isSubmissionOpen) {
                                            setActiveSubPanel(null);
                                          } else {
                                            openSubGradeForm(sub);
                                            setActiveSubPanel({ id: sub.id, mode: "submission" });
                                          }
                                        }}
                                      >
                                        📄 {isSubmissionOpen ? "Hide Submission" : sub.marked ? "Submission & Edit Mark" : "Submission & Mark"}
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {isStudentOpen && (
                                  <div
                                    style={{
                                      borderTop: "1px solid rgba(148, 163, 184, 0.18)",
                                      paddingTop: 12,
                                      display: "grid",
                                      gap: 10,
                                    }}
                                  >
                                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                                      <Avatar user={{ name: String(sub.studentName || "S"), photo: String(sub.studentPhoto || "") }} size={44} />
                                      <div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                          <strong style={{ color: "#f8fafc" }}>{sub.studentName}</strong>
                                          <span
                                            style={{
                                              fontSize: "0.7rem",
                                              padding: "2px 8px",
                                              borderRadius: 999,
                                              background: sub.studentStatus === "active" ? "rgba(16,185,129,0.16)" : "rgba(239,68,68,0.16)",
                                              color: sub.studentStatus === "active" ? "#6ee7b7" : "#fca5a5",
                                              fontWeight: 600,
                                            }}
                                          >
                                            {sub.studentStatus || "active"}
                                          </span>
                                        </div>
                                        <div style={{ fontSize: "0.76rem", color: "#94a3b8" }}>
                                          ID: {sub.studentCode || sub.studentId} {sub.studentJoined ? `· Joined ${sub.studentJoined}` : ""}
                                        </div>
                                      </div>
                                    </div>

                                    <div
                                      style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                                        gap: 8,
                                      }}
                                    >
                                      <div style={{ background: "rgba(15,23,42,0.7)", padding: "8px 10px", borderRadius: 8, fontSize: "0.78rem" }}>
                                        <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>Email</div>
                                        <div style={{ color: "#e2e8f0", wordBreak: "break-all" }}>{sub.studentEmail || "—"}</div>
                                      </div>
                                      <div style={{ background: "rgba(15,23,42,0.7)", padding: "8px 10px", borderRadius: 8, fontSize: "0.78rem" }}>
                                        <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>Phone / WhatsApp</div>
                                        <div style={{ color: "#e2e8f0" }}>
                                          {sub.studentPhone || "—"}
                                          {sub.studentWhatsapp && sub.studentWhatsapp !== sub.studentPhone ? ` · WA: ${sub.studentWhatsapp}` : ""}
                                        </div>
                                      </div>
                                      <div style={{ background: "rgba(15,23,42,0.7)", padding: "8px 10px", borderRadius: 8, fontSize: "0.78rem" }}>
                                        <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>Course Progress</div>
                                        <div style={{ color: "#7dd3fc", fontWeight: 600 }}>
                                          {prog.completedCount ?? 0}/{prog.totalLessons ?? 0} lessons ({prog.pct ?? 0}%)
                                        </div>
                                      </div>
                                      <div style={{ background: "rgba(15,23,42,0.7)", padding: "8px 10px", borderRadius: 8, fontSize: "0.78rem" }}>
                                        <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>XP Earned</div>
                                        <div style={{ color: "#fde047", fontWeight: 600 }}>
                                          {prog.courseXp ?? 0} XP (Course) · {prog.totalXp ?? 0} XP (Total)
                                        </div>
                                      </div>
                                      {sub.studentAddress && (
                                        <div style={{ background: "rgba(15,23,42,0.7)", padding: "8px 10px", borderRadius: 8, fontSize: "0.78rem" }}>
                                          <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>Address</div>
                                          <div style={{ color: "#e2e8f0" }}>{sub.studentAddress}</div>
                                        </div>
                                      )}
                                      {prog.enrolledAt && (
                                        <div style={{ background: "rgba(15,23,42,0.7)", padding: "8px 10px", borderRadius: 8, fontSize: "0.78rem" }}>
                                          <div style={{ color: "#94a3b8", fontSize: "0.7rem" }}>Enrolled Date</div>
                                          <div style={{ color: "#e2e8f0" }}>{prog.enrolledAt}</div>
                                        </div>
                                      )}
                                    </div>

                                    {(safePortfolio || Object.values(socialObj).some(Boolean)) && (
                                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                        {safePortfolio && (
                                          <a
                                            href={safePortfolio}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="crs-add-cancel-btn"
                                            style={{ padding: "4px 10px", fontSize: "0.75rem", textDecoration: "none", color: "#7dd3fc" }}
                                          >
                                            🌐 Portfolio ↗
                                          </a>
                                        )}
                                        {Object.entries(socialObj).map(([k, v]) => {
                                          const href = safeHref(String(v || ""));
                                          if (!href) return null;
                                          return (
                                            <a
                                              key={k}
                                              href={href}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="crs-add-cancel-btn"
                                              style={{ padding: "4px 10px", fontSize: "0.75rem", textDecoration: "none", color: "#7dd3fc", textTransform: "capitalize" }}
                                            >
                                              🔗 {k} ↗
                                            </a>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {isSubmissionOpen && (
                                  <div
                                    style={{
                                      borderTop: "1px solid rgba(148, 163, 184, 0.18)",
                                      paddingTop: 12,
                                      display: "grid",
                                      gap: 12,
                                    }}
                                  >
                                    <div style={{ display: "grid", gap: 8 }}>
                                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                                        <strong style={{ fontSize: "0.84rem", color: "#f8fafc" }}>
                                          {isResubmitted
                                            ? `🔄 Latest Resubmission (Attempt #${sub.submitCount})`
                                            : "📄 Submitted Links & Answers"}
                                        </strong>
                                        <span style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                                          {isResubmitted
                                            ? `Resubmitted: ${formatSubDateTime(sub.resubmittedAt || sub.submittedAt, sub.resubmittedDate || sub.submittedDate)}`
                                            : `Submitted: ${formatSubDateTime(sub.submittedAt, sub.submittedDate)}`}
                                        </span>
                                      </div>
                                      {renderAnswerEntries(sub.answers || {}, inputFields)}
                                    </div>

                                    {historyList.length > 0 && (
                                      <div
                                        style={{
                                          background: "rgba(15, 23, 42, 0.55)",
                                          border: "1px solid rgba(245, 158, 11, 0.25)",
                                          borderRadius: 10,
                                          padding: "10px 12px",
                                          display: "grid",
                                          gap: 10,
                                        }}
                                      >
                                        <strong style={{ fontSize: "0.8rem", color: "#fbbf24" }}>
                                          🕒 Previous Submission History ({historyList.length})
                                        </strong>
                                        {[...historyList].reverse().map((h, hIdx) => {
                                          const hMax = Math.max(1, Number(h.maxMark || maxMark));
                                          const hReward = String(h.rewardName || rewardLabel);
                                          const hFeedback = String(h.examinerFeedback || "").trim();
                                          const hWasMarked = Boolean(h.marked) && h.awardedMark !== null && h.awardedMark !== undefined;
                                          return (
                                            <div
                                              key={`${sub.id}_hist_${hIdx}`}
                                              style={{
                                                borderTop: hIdx > 0 ? "1px solid rgba(148, 163, 184, 0.14)" : undefined,
                                                paddingTop: hIdx > 0 ? 10 : 0,
                                                display: "grid",
                                                gap: 8,
                                              }}
                                            >
                                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: "0.76rem", color: "#cbd5e1" }}>
                                                <span>
                                                  <strong>Attempt #{h.attempt || historyList.length - hIdx}</strong> · Submitted {formatSubDateTime(h.submittedAt, h.submittedDate)}
                                                </span>
                                                {hWasMarked ? (
                                                  <span
                                                    style={{
                                                      padding: "2px 9px",
                                                      borderRadius: 999,
                                                      background: "rgba(16, 185, 129, 0.16)",
                                                      border: "1px solid rgba(16, 185, 129, 0.4)",
                                                      color: "#6ee7b7",
                                                      fontWeight: 700,
                                                    }}
                                                  >
                                                    ✅ Result: {h.awardedMark} / {hMax} {hReward}
                                                  </span>
                                                ) : (
                                                  <span style={{ color: "#94a3b8", fontSize: "0.73rem" }}>Unmarked</span>
                                                )}
                                              </div>
                                              {hWasMarked && (
                                                <div
                                                  style={{
                                                    background: "rgba(16, 185, 129, 0.08)",
                                                    border: "1px solid rgba(16, 185, 129, 0.25)",
                                                    borderRadius: 8,
                                                    padding: "8px 10px",
                                                    fontSize: "0.78rem",
                                                    display: "grid",
                                                    gap: 4,
                                                  }}
                                                >
                                                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, color: "#a7f3d0" }}>
                                                    <span>
                                                      <strong>Previous Result:</strong> {h.awardedMark} / {hMax} {hReward}
                                                    </span>
                                                    {h.markedAt && (
                                                      <span style={{ color: "#94a3b8", fontSize: "0.73rem" }}>
                                                        Marked {formatSubDateTime(h.markedAt)}{h.markedBy ? ` by ${h.markedBy}` : ""}
                                                      </span>
                                                    )}
                                                  </div>
                                                  <div style={{ color: hFeedback ? "#bae6fd" : "#94a3b8" }}>
                                                    <strong>💬 Feedback:</strong> {hFeedback || "No feedback given"}
                                                  </div>
                                                </div>
                                              )}
                                              {renderAnswerEntries(h.answers || {}, inputFields)}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}

                                    <div
                                      style={{
                                        background: "rgba(30, 41, 59, 0.72)",
                                        border: "1px solid rgba(56, 189, 248, 0.28)",
                                        borderRadius: 10,
                                        padding: "12px 14px",
                                        display: "grid",
                                        gap: 10,
                                      }}
                                    >
                                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                                        <strong style={{ fontSize: "0.84rem", color: "#f8fafc" }}>
                                          🎯 {sub.marked ? "Edit Assigned Mark" : "Give Mark"}
                                        </strong>
                                        <span style={{ fontSize: "0.78rem", color: "#93c5fd", fontWeight: 600 }}>
                                          Score: {draft.mark !== "" ? draft.mark : "—"} / {draft.maxMark || maxMark} {rewardLabel}
                                          {sub.matchedTierLabel ? ` · Window: ${sub.matchedTierLabel}` : ""}
                                        </span>
                                      </div>

                                      {canUpdateCourses ? (
                                        <>
                                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
                                            <div className="crs-add-field">
                                              <label>Give Mark *</label>
                                              <div className="crs-add-input-box">
                                                <input
                                                  type="number"
                                                  min={0}
                                                  max={Number(draft.maxMark || maxMark)}
                                                  step="0.5"
                                                  value={draft.mark}
                                                  onChange={(e) =>
                                                    setGradeInputs((prev) => ({
                                                      ...prev,
                                                      [sub.id]: { ...draft, mark: e.target.value },
                                                    }))
                                                  }
                                                  placeholder={`0 – ${draft.maxMark || maxMark}`}
                                                />
                                              </div>
                                            </div>
                                            <div className="crs-add-field">
                                              <label>Out of (Total {rewardLabel})</label>
                                              <div className="crs-add-input-box">
                                                <input
                                                  type="number"
                                                  min={1}
                                                  max={100000}
                                                  step="1"
                                                  value={draft.maxMark}
                                                  onChange={(e) =>
                                                    setGradeInputs((prev) => ({
                                                      ...prev,
                                                      [sub.id]: { ...draft, maxMark: e.target.value },
                                                    }))
                                                  }
                                                  placeholder={String(maxMark)}
                                                />
                                              </div>
                                            </div>
                                          </div>

                                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                                            <span style={{ fontSize: "0.73rem", color: "#94a3b8" }}>Quick fill:</span>
                                            {[1, 0.8, 0.5, 0].map((ratio) => {
                                              const baseMax = Math.max(1, Number(draft.maxMark || maxMark));
                                              const val = Math.round(baseMax * ratio);
                                              return (
                                                <button
                                                  key={ratio}
                                                  type="button"
                                                  className="crs-add-cancel-btn"
                                                  style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                                                  onClick={() =>
                                                    setGradeInputs((prev) => ({
                                                      ...prev,
                                                      [sub.id]: { ...draft, mark: String(val) },
                                                    }))
                                                  }
                                                >
                                                  {val}/{baseMax}
                                                </button>
                                              );
                                            })}
                                          </div>

                                          <div className="crs-add-field">
                                            <label>Examiner Feedback (optional)</label>
                                            <div className="crs-add-input-box is-textarea">
                                              <textarea
                                                rows={2}
                                                value={draft.feedback}
                                                onChange={(e) =>
                                                  setGradeInputs((prev) => ({
                                                    ...prev,
                                                    [sub.id]: { ...draft, feedback: e.target.value },
                                                  }))
                                                }
                                                placeholder="Write brief feedback or improvement tips for the student..."
                                              />
                                            </div>
                                          </div>

                                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                                            <button
                                              type="button"
                                              className="crs-add-submit-btn"
                                              disabled={gradingSubId === sub.id}
                                              onClick={() => saveSubmissionGrade(sub)}
                                            >
                                              {gradingSubId === sub.id
                                                ? "Saving..."
                                                : sub.marked
                                                  ? "💾 Update Mark"
                                                  : "✅ Give Mark & Move to Marked"}
                                            </button>
                                          </div>
                                        </>
                                      ) : (
                                        <p style={{ margin: 0, fontSize: "0.78rem", color: "#94a3b8" }}>
                                          You have read-only access to submissions. Course Update permission is required to grade.
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {batchMgrTab === "quizResults" && (() => {
                  const activeQuiz = selectedQuizResultId
                    ? mgrQuizResults.find((q) => String(q.lessonId) === selectedQuizResultId) || null
                    : null;
                  const activeQuizSubs: Row[] = activeQuiz && Array.isArray(activeQuiz.submissions) ? activeQuiz.submissions : [];
                  const activeStudentSub =
                    activeQuiz && selectedQuizStudentId
                      ? activeQuizSubs.find((s) => String(s.id) === selectedQuizStudentId) || null
                      : null;

                  return (
                    <div className="crs-add-form-card" style={{ gap: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          {activeStudentSub ? (
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                              onClick={() => setSelectedQuizStudentId(null)}
                            >
                              ← Back to Students
                            </button>
                          ) : activeQuiz ? (
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                              onClick={() => {
                                setSelectedQuizResultId(null);
                                setSelectedQuizStudentId(null);
                              }}
                            >
                              ← Back to MCQ List
                            </button>
                          ) : null}
                          <strong style={{ color: "#f8fafc", fontSize: "0.96rem" }}>
                            {activeStudentSub
                              ? `📋 ${activeStudentSub.studentName} — Detailed MCQ Report`
                              : activeQuiz
                                ? `❓ ${activeQuiz.title} — Submitted Students (${activeQuizSubs.length})`
                                : `❓ MCQ Quiz Results (${mgrQuizResults.length} Quiz${mgrQuizResults.length === 1 ? "" : "zes"})`}
                          </strong>
                        </div>
                        <button
                          type="button"
                          className="crs-add-cancel-btn"
                          style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                          onClick={() => loadCourseQuizResults(managingBatch.id)}
                          disabled={loadingQuizResults}
                        >
                          {loadingQuizResults ? "Loading..." : "↻ Refresh"}
                        </button>
                      </div>

                      {/* Level 1: MCQ Quiz Names List */}
                      {!activeQuiz && (
                        mgrQuizResults.length === 0 ? (
                          <div className="crs-hier-empty-box is-subtle">
                            No MCQ Quizzes created in this course yet. Create a Quiz under <strong>Add / Manage Content → Create Video → Quiz</strong>.
                          </div>
                        ) : (
                          <div className="crs-qr-list">
                            {mgrQuizResults.map((qz, idx) => (
                              <button
                                key={qz.lessonId}
                                type="button"
                                className="crs-qr-item-card"
                                onClick={() => {
                                  setSelectedQuizResultId(String(qz.lessonId));
                                  setSelectedQuizStudentId(null);
                                }}
                              >
                                <div className="crs-qr-item-left">
                                  <span className="crs-hier-index">{String(idx + 1).padStart(2, "0")}</span>
                                  <div>
                                    <div className="crs-qr-item-title">❓ {qz.title}</div>
                                    <div className="crs-qr-item-sub">
                                      {qz.questionCount} Question{Number(qz.questionCount) === 1 ? "" : "s"}
                                      {qz.recordedDate ? ` · ${qz.recordedDate}` : ""}
                                      {Number(qz.submissionCount || 0) > 0 ? ` · Avg Score: ${qz.avgScorePct}%` : ""}
                                    </div>
                                  </div>
                                </div>
                                <div className="crs-qr-item-right">
                                  <span className="crs-qr-count-pill">
                                    👥 {qz.submissionCount} Submitted
                                  </span>
                                  <span className="crs-qr-arrow">View →</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        )
                      )}

                      {/* Level 2: Submitted Students (ID + Mark) for Selected MCQ */}
                      {activeQuiz && !activeStudentSub && (
                        <>
                          <div className="crs-qr-summary-strip">
                            <span>Quiz: <strong>{activeQuiz.title}</strong></span>
                            <span>Questions: <strong>{activeQuiz.questionCount}</strong></span>
                            <span>Submitted: <strong>{activeQuizSubs.length}</strong></span>
                            {activeQuizSubs.length > 0 && (
                              <span>Average: <strong>{activeQuiz.avgScorePct}%</strong></span>
                            )}
                          </div>
                          {activeQuizSubs.length === 0 ? (
                            <div className="crs-hier-empty-box is-subtle">
                              No students have submitted <strong>{activeQuiz.title}</strong> yet.
                            </div>
                          ) : (
                            <div className="crs-qr-list">
                              {activeQuizSubs.map((stu, sIdx) => (
                                <button
                                  key={stu.id}
                                  type="button"
                                  className="crs-qr-item-card"
                                  onClick={() => setSelectedQuizStudentId(String(stu.id))}
                                >
                                  <div className="crs-qr-item-left">
                                    <span className="crs-hier-index">#{sIdx + 1}</span>
                                    <div>
                                      <div className="crs-qr-item-title">
                                        {stu.studentName}{" "}
                                        <span className="crs-qr-id-badge">ID: {stu.studentCode || stu.studentId}</span>
                                      </div>
                                      <div className="crs-qr-item-sub">
                                        {stu.studentEmail ? `${stu.studentEmail} · ` : ""}
                                        Submitted {stu.submittedDate || String(stu.submittedAt || "").slice(0, 10)}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="crs-qr-item-right">
                                    <span className="crs-qr-mark-pill">
                                      🏆 {stu.correctCount} / {stu.totalQuestions} ({stu.scorePct}%)
                                    </span>
                                    <span className="crs-qr-arrow">Details →</span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      {/* Level 3: Student Detailed Question-by-Question Breakdown */}
                      {activeQuiz && activeStudentSub && (
                        <div className="crs-qr-detail-wrap">
                          <div className="crs-qr-student-banner">
                            <div>
                              <div className="crs-qr-item-title">
                                {activeStudentSub.studentName}{" "}
                                <span className="crs-qr-id-badge">ID: {activeStudentSub.studentCode || activeStudentSub.studentId}</span>
                              </div>
                              <div className="crs-qr-item-sub">
                                {activeStudentSub.studentEmail} · Quiz: {activeQuiz.title} · Submitted{" "}
                                {activeStudentSub.submittedDate || String(activeStudentSub.submittedAt || "").slice(0, 10)}
                              </div>
                            </div>
                            <span className="crs-qr-mark-pill is-lg">
                              🏆 Mark: {activeStudentSub.correctCount} / {activeStudentSub.totalQuestions} ({activeStudentSub.scorePct}%)
                            </span>
                          </div>

                          <div className="crs-qr-detail-list">
                            {(Array.isArray(activeStudentSub.details) ? activeStudentSub.details : []).map((d: Row) => {
                              const opts: string[] = Array.isArray(d.options) ? d.options : [];
                              const selIdx = Number(d.selectedIndex ?? -1);
                              const corIdx = Number(d.correctIndex ?? 0);
                              return (
                                <div key={d.questionId || d.questionIndex} className={`crs-qr-q-card ${d.isCorrect ? "is-ok" : "is-err"}`}>
                                  <div className="crs-qr-q-head">
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                      <span className="crs-hier-index">Q{d.questionIndex}</span>
                                      <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>{d.question}</strong>
                                    </div>
                                    <span className={`crs-qr-status-pill ${d.isCorrect ? "is-ok" : "is-err"}`}>
                                      {d.isCorrect ? "✓ Correct (+1)" : "✕ Wrong (0)"}
                                    </span>
                                  </div>
                                  <div className="crs-qr-opts-grid">
                                    {opts.map((optText, oIdx) => {
                                      const letter = String.fromCharCode(65 + oIdx);
                                      const isCorrectOpt = oIdx === corIdx;
                                      const isStudentPick = oIdx === selIdx;
                                      return (
                                        <div
                                          key={oIdx}
                                          className={`crs-qr-opt-line ${isCorrectOpt ? "is-correct" : ""} ${isStudentPick && !isCorrectOpt ? "is-wrong" : ""}`}
                                        >
                                          <span className="crs-mcq-opt-letter">{letter}</span>
                                          <span style={{ flex: 1, color: "#e2e8f0", fontSize: "0.84rem" }}>{optText}</span>
                                          {isStudentPick && (
                                            <span className="crs-qr-tag is-picked">Student Answer</span>
                                          )}
                                          {isCorrectOpt && (
                                            <span className="crs-qr-tag is-correct">✓ Correct Answer</span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {batchMgrTab === "recording" && (() => {
                  const activeModule =
                    mgrScope.kind === "module"
                      ? mgrModules.find((m) => m.id === mgrScope.moduleId) || null
                      : null;
                  const activeFolder =
                    mgrScope.kind === "folder"
                      ? mgrFolders.find((f) => f.id === mgrScope.folderId) || null
                      : null;
                  const activeFolderParentMod = activeFolder?.moduleId
                    ? mgrModules.find((m) => m.id === activeFolder.moduleId) || null
                    : null;

                  const validModIdSet = new Set(mgrModules.map((m) => m.id));
                  const validFldIdSet = new Set(mgrFolders.map((f) => f.id));

                  const formatFinishLabel = (val: unknown, unit: unknown) => {
                    const n = Number(val || 0);
                    if (!Number.isFinite(n) || n <= 0) return "";
                    const u = String(unit || "days") === "hours" ? (n === 1 ? "Hour" : "Hours") : n === 1 ? "Day" : "Days";
                    return `${n} ${u}`;
                  };

                  // Items visible in current scope
                  const rootFolders = mgrFolders.filter((f) => !f.moduleId || !validModIdSet.has(f.moduleId));
                  const rootVideos = courseLessons.filter(
                    (l) =>
                      (!l.folderId || !validFldIdSet.has(String(l.folderId))) &&
                      (!l.moduleId || !validModIdSet.has(String(l.moduleId)))
                  );

                  const moduleFolders = activeModule
                    ? mgrFolders.filter((f) => f.moduleId === activeModule.id)
                    : [];
                  const moduleDirectVideos = activeModule
                    ? courseLessons.filter(
                        (l) =>
                          String(l.moduleId || "") === activeModule.id &&
                          (!l.folderId || !validFldIdSet.has(String(l.folderId)))
                      )
                    : [];

                  const folderVideos = activeFolder
                    ? courseLessons.filter((l) => String(l.folderId || "") === activeFolder.id)
                    : [];

                  const renderQuizBuilderSection = (
                    qTitle: string,
                    setQTitle: (v: string) => void,
                    qFinishVal: string,
                    setQFinishVal: (v: string) => void,
                    qFinishUnit: "hours" | "days",
                    setQFinishUnit: (v: "hours" | "days") => void,
                    qXp: string,
                    setQXp: (v: string) => void,
                    qDesc: string,
                    setQDesc: (v: string) => void,
                    questions: Array<{ id: string; question: string; options: string[]; correctIndex: number }>,
                    setQuestions: React.Dispatch<
                      React.SetStateAction<Array<{ id: string; question: string; options: string[]; correctIndex: number }>>
                    >
                  ) => (
                    <div style={{ display: "grid", gap: 14 }}>
                      <div className="crs-add-grid">
                        <div className="crs-add-field full">
                          <label>MCQ Name *</label>
                          <div className="crs-add-input-box">
                            <span className="crs-add-in-ic is-cyan" aria-hidden="true">❓</span>
                            <input
                              value={qTitle}
                              onChange={(e) => setQTitle(e.target.value)}
                              placeholder="e.g. HTML & CSS Weekly MCQ Test #1 (Required)"
                              required
                            />
                          </div>
                        </div>

                        <div className="crs-add-field">
                          <label>Finish Time (optional · 100% Reward on time, 25% if late)</label>
                          <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 8 }}>
                            <div className="crs-add-input-box">
                              <span className="crs-add-in-ic is-cyan" aria-hidden="true">⏱</span>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={qFinishVal}
                                onChange={(e) => setQFinishVal(e.target.value)}
                                placeholder="No limit"
                              />
                            </div>
                            <div className="crs-add-input-box">
                              <select
                                value={qFinishUnit}
                                onChange={(e) => setQFinishUnit(e.target.value as "hours" | "days")}
                              >
                                <option value="days">Days</option>
                                <option value="hours">Hours</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="crs-add-field">
                          <label>Reward (XP)</label>
                          <div className="crs-add-input-box">
                            <span className="crs-add-in-ic is-amber" aria-hidden="true">🏆</span>
                            <input
                              type="number"
                              min={0}
                              value={qXp}
                              onChange={(e) => setQXp(e.target.value)}
                              placeholder="e.g. 100"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="crs-assign-subcard is-quiz">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                          <div>
                            <strong style={{ color: "#f8fafc", fontSize: "0.92rem" }}>
                              ❓ MCQ Questions ({questions.length})
                            </strong>
                            <p style={{ margin: "2px 0 0", fontSize: "0.75rem", color: "#94a3b8" }}>
                              Click <strong>+ Add MCQ</strong>, write the Question, fill in the Options, and select the Correct Answer.
                            </p>
                          </div>
                          <button
                            type="button"
                            className="crs-add-submit-btn"
                            style={{ padding: "7px 14px", fontSize: "0.82rem" }}
                            onClick={() =>
                              setQuestions((prev) => [
                                ...prev,
                                {
                                  id: `mcq_${Date.now()}_${prev.length + 1}`,
                                  question: "",
                                  options: ["", "", "", ""],
                                  correctIndex: 0,
                                },
                              ])
                            }
                          >
                            + Add MCQ
                          </button>
                        </div>

                        {questions.length === 0 ? (
                          <div className="crs-hier-empty-box is-subtle">
                            No MCQs added yet. Click <strong>+ Add MCQ</strong> above to create your first question.
                          </div>
                        ) : (
                          <div style={{ display: "grid", gap: 12 }}>
                            {questions.map((mcq, qIdx) => (
                              <div key={mcq.id} className="crs-mcq-editor-card">
                                <div className="crs-mcq-editor-head">
                                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                    <span className="crs-hier-index">Q{qIdx + 1}</span>
                                    <strong style={{ color: "#f8fafc", fontSize: "0.88rem" }}>MCQ #{qIdx + 1}</strong>
                                    <span className="crs-mcq-correct-summary">
                                      ✓ Correct Answer: Option {String.fromCharCode(65 + mcq.correctIndex)}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    className="crs-mcq-remove-btn"
                                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                                  >
                                    🗑 Remove
                                  </button>
                                </div>

                                <div className="crs-add-field">
                                  <label>1. Question *</label>
                                  <div className="crs-add-input-box">
                                    <input
                                      value={mcq.question}
                                      onChange={(e) =>
                                        setQuestions((prev) =>
                                          prev.map((x, i) => (i === qIdx ? { ...x, question: e.target.value } : x))
                                        )
                                      }
                                      placeholder={`Write question #${qIdx + 1}...`}
                                    />
                                  </div>
                                </div>

                                <div style={{ display: "grid", gap: 8 }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                    <label style={{ fontSize: "0.78rem", fontWeight: 700, color: "#cbd5e1" }}>
                                      2. Options &amp; 3. Select Correct Answer
                                    </label>
                                    {mcq.options.length < 6 && (
                                      <button
                                        type="button"
                                        className="crs-add-cancel-btn"
                                        style={{ padding: "3px 9px", fontSize: "0.72rem" }}
                                        onClick={() =>
                                          setQuestions((prev) =>
                                            prev.map((x, i) =>
                                              i === qIdx ? { ...x, options: [...x.options, ""] } : x
                                            )
                                          )
                                        }
                                      >
                                        + Add Option
                                      </button>
                                    )}
                                  </div>

                                  {mcq.options.map((opt, oIdx) => {
                                    const isCorrect = mcq.correctIndex === oIdx;
                                    const letter = String.fromCharCode(65 + oIdx);
                                    return (
                                      <div key={oIdx} className={`crs-mcq-opt-row ${isCorrect ? "is-correct" : ""}`}>
                                        <span className="crs-mcq-opt-letter">{letter}</span>
                                        <div className="crs-add-input-box crs-mcq-opt-input">
                                          <input
                                            value={opt}
                                            onChange={(e) =>
                                              setQuestions((prev) =>
                                                prev.map((x, i) =>
                                                  i === qIdx
                                                    ? {
                                                        ...x,
                                                        options: x.options.map((oVal, j) =>
                                                          j === oIdx ? e.target.value : oVal
                                                        ),
                                                      }
                                                    : x
                                                )
                                              )
                                            }
                                            placeholder={`Option ${letter}...`}
                                          />
                                        </div>
                                        <button
                                          type="button"
                                          className={`crs-mcq-ans-pick ${isCorrect ? "is-correct" : ""}`}
                                          onClick={() =>
                                            setQuestions((prev) =>
                                              prev.map((x, i) => (i === qIdx ? { ...x, correctIndex: oIdx } : x))
                                            )
                                          }
                                        >
                                          {isCorrect ? "✓ Correct Answer" : "Select Correct"}
                                        </button>
                                        {mcq.options.length > 2 && (
                                          <button
                                            type="button"
                                            className="crs-mcq-opt-del"
                                            aria-label={`Remove option ${letter}`}
                                            title={`Remove option ${letter}`}
                                            onClick={() =>
                                              setQuestions((prev) =>
                                                prev.map((x, i) => {
                                                  if (i !== qIdx) return x;
                                                  const nextOpts = x.options.filter((_, j) => j !== oIdx);
                                                  const nextCorrect =
                                                    x.correctIndex === oIdx
                                                      ? 0
                                                      : x.correctIndex > oIdx
                                                        ? x.correctIndex - 1
                                                        : x.correctIndex;
                                                  return { ...x, options: nextOpts, correctIndex: nextCorrect };
                                                })
                                              )
                                            }
                                          >
                                            ✕
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="crs-add-field">
                        <label>Quiz Instructions / Description (optional)</label>
                        <div className="crs-add-input-box is-textarea">
                          <textarea
                            rows={2}
                            value={qDesc}
                            onChange={(e) => setQDesc(e.target.value)}
                            placeholder="Optional instructions shown below the quiz..."
                          />
                        </div>
                      </div>
                    </div>
                  );

                  const renderVideoList = (list: Row[], emptyText: string) => {
                    if (list.length === 0) {
                      return <div className="crs-hier-empty-box is-subtle">{emptyText}</div>;
                    }
                    return (
                      <div style={{ display: "grid", gap: 10 }}>
                        {list.map((l: Row, idx: number) => {
                          const hasVideo = Boolean(String(l.videoUrl || "").trim());
                          const isQuiz = l.itemType === "quiz" || (Array.isArray(l.quizQuestions) && l.quizQuestions.length > 0);
                          const isInput = !isQuiz && (l.itemType === "input" || (Array.isArray(l.inputFields) && l.inputFields.length > 0));
                          const isNote = !isQuiz && !isInput && (l.itemType === "note" || !hasVideo);
                          const finishTxt = formatFinishLabel(l.finishTimeValue, l.finishTimeUnit);
                          const rewardAmt = Math.max(0, Number(l.xp ?? 0));
                          const lTiers: Row[] = Array.isArray(l.rewardTiers) ? l.rewardTiers : [];
                          const lQuizCount = Array.isArray(l.quizQuestions) ? l.quizQuestions.length : Number(l.quizQuestionCount || 0);
                          const isEditingThis = editingVideoId === l.id;

                          return (
                            <div key={l.id || idx} style={{ display: "grid", gap: 8 }}>
                              <div className="crs-batch-rec-row">
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                    <strong>{String(idx + 1).padStart(2, "0")}.</strong>
                                    <span style={{ color: "#f8fafc", fontWeight: 700 }}>{l.title}</span>
                                    {isQuiz && (
                                      <span className="crs-folder-mini-pill">
                                        ❓ Quiz · {lQuizCount} MCQ{lQuizCount === 1 ? "" : "s"}
                                      </span>
                                    )}
                                    {finishTxt && (
                                      <span className="crs-folder-mini-pill">⏱ Finish Time: {finishTxt}</span>
                                    )}
                                    {rewardAmt > 0 && (
                                      <span className="crs-tier-pill">
                                        🏆 Reward: +{rewardAmt} XP{finishTxt ? ` (25% late: +${Math.round(rewardAmt * 0.25)} XP)` : ""}
                                      </span>
                                    )}
                                    {lTiers.map((t: Row, ti: number) => (
                                      <span key={t.id || ti} className="crs-tier-pill">
                                        📅 {t.startDate || "..."} → {t.endDate || "..."}: {t.amount} {t.rewardName || l.rewardName || "Mark"}
                                      </span>
                                    ))}
                                  </div>
                                  <div className="small" style={{ color: "#93c5fd", marginTop: 3 }}>
                                    {isQuiz
                                      ? `❓ MCQ Quiz (${lQuizCount} question${lQuizCount === 1 ? "" : "s"})`
                                      : isInput
                                        ? `📥 Assignment (${Array.isArray(l.inputFields) ? l.inputFields.length : 1} Input Box${Array.isArray(l.inputFields) && l.inputFields.length === 1 ? "" : "es"})${lTiers.length > 0 ? " · Late = No Reward" : ""}`
                                        : hasVideo
                                          ? String(l.videoUrl).startsWith("/api/course-videos/") ||
                                            String(l.videoUrl).includes(".blob.vercel-storage.com/")
                                            ? "🎥 Uploaded Video"
                                            : "▶ Video URL Attached"
                                          : isNote
                                            ? `📝 Text Note${lTiers.length > 0 ? " · Scheduled Rewards (Late = No Reward)" : ""}`
                                            : "📝 Class Notes"}
                                    {l.script ? ` · ${String(l.script).slice(0, 70)}${String(l.script).length > 70 ? "..." : ""}` : ""}
                                  </div>
                                </div>
                                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                                  <button
                                    type="button"
                                    className="crs-uni-edit-btn"
                                    style={{ padding: "6px 12px" }}
                                    onClick={() => (isEditingThis ? setEditingVideoId(null) : startEditVideo(l))}
                                  >
                                    {isEditingThis ? "Close" : "✏️ Edit"}
                                  </button>
                                  <button
                                    type="button"
                                    className="crs-uni-delete-btn"
                                    style={{ padding: "6px 10px" }}
                                    disabled={mgrBusy}
                                    onClick={() => deleteCourseVideo(l)}
                                  >
                                    🗑
                                  </button>
                                </div>
                              </div>

                              {isEditingThis && (
                                <form
                                  onSubmit={saveEditedVideo}
                                  style={{
                                    display: "grid",
                                    gap: 12,
                                    padding: 14,
                                    borderRadius: 12,
                                    border: "1px solid rgba(99, 102, 241, 0.42)",
                                    background: "rgba(15, 23, 42, 0.88)",
                                  }}
                                >
                                  <div className="crs-create-mode-tabs">
                                    <button
                                      type="button"
                                      className={`crs-create-mode-btn ${editRecMode === "video" ? "is-on" : ""}`}
                                      onClick={() => setEditRecMode("video")}
                                    >
                                      🎬 Video
                                    </button>
                                    <button
                                      type="button"
                                      className={`crs-create-mode-btn ${editRecMode === "assignment" ? "is-on" : ""}`}
                                      onClick={() => setEditRecMode("assignment")}
                                    >
                                      📝 Text Note &amp; Assignment
                                    </button>
                                    <button
                                      type="button"
                                      className={`crs-create-mode-btn ${editRecMode === "quiz" ? "is-on" : ""}`}
                                      onClick={() => {
                                        setEditRecMode("quiz");
                                        if (editRecQuizQuestions.length === 0) {
                                          setEditRecQuizQuestions([
                                            { id: `mcq_${Date.now()}`, question: "", options: ["", "", "", ""], correctIndex: 0 },
                                          ]);
                                        }
                                      }}
                                    >
                                      ❓ Quiz
                                    </button>
                                  </div>

                                  {editRecMode === "quiz" ? (
                                    renderQuizBuilderSection(
                                      editRecTitle,
                                      setEditRecTitle,
                                      editRecFinishVal,
                                      setEditRecFinishVal,
                                      editRecFinishUnit,
                                      setEditRecFinishUnit,
                                      editRecXp,
                                      setEditRecXp,
                                      editRecScript,
                                      setEditRecScript,
                                      editRecQuizQuestions,
                                      setEditRecQuizQuestions
                                    )
                                  ) : editRecMode === "video" ? (
                                    <div className="crs-add-grid">
                                      <div className="crs-add-field">
                                        <label>Video Name</label>
                                        <div className="crs-add-input-box">
                                          <input
                                            value={editRecTitle}
                                            onChange={(e) => setEditRecTitle(e.target.value)}
                                            placeholder="Video Name"
                                          />
                                        </div>
                                      </div>
                                      <div className="crs-add-field">
                                        <label>Finish Time &amp; Reward (25% if late)</label>
                                        <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1fr 0.85fr 1fr", gap: 6 }}>
                                          <div className="crs-add-input-box">
                                            <input
                                              type="number"
                                              min={0}
                                              step="0.5"
                                              value={editRecFinishVal}
                                              onChange={(e) => setEditRecFinishVal(e.target.value)}
                                              placeholder="Finish Time"
                                            />
                                          </div>
                                          <div className="crs-add-input-box">
                                            <select
                                              value={editRecFinishUnit}
                                              onChange={(e) => setEditRecFinishUnit(e.target.value as "hours" | "days")}
                                            >
                                              <option value="days">Days</option>
                                              <option value="hours">Hours</option>
                                            </select>
                                          </div>
                                          <div className="crs-add-input-box">
                                            <input
                                              type="number"
                                              min={0}
                                              value={editRecXp}
                                              onChange={(e) => setEditRecXp(e.target.value)}
                                              placeholder="Reward (XP)"
                                            />
                                          </div>
                                        </div>
                                      </div>
                                      <div className="crs-add-field full">
                                        <label>Course Video (Paste YouTube / Vimeo / Drive / MP4 URL or Upload Video File — optional)</label>
                                        <div className="crs-add-banner-row">
                                          <div className="crs-add-input-box" style={{ flex: 1 }}>
                                            <input
                                              value={editRecVideoUrl}
                                              onChange={(e) => setEditRecVideoUrl(e.target.value)}
                                              placeholder="https://youtube.com/... or https://.../video.mp4"
                                            />
                                          </div>
                                          <label className="crs-add-upload-btn" style={{ opacity: uploadingVideo ? 0.65 : 1 }}>
                                            {uploadingVideo ? "Uploading..." : "⬆ Upload Video"}
                                            <input
                                              type="file"
                                              accept="video/mp4,video/webm,video/quicktime,video/ogg,video/*"
                                              style={{ display: "none" }}
                                              disabled={uploadingVideo}
                                              onChange={(e) => uploadVideoFile(e, "edit")}
                                            />
                                          </label>
                                        </div>
                                      </div>
                                      <div className="crs-add-field full">
                                        <label>Class Notes</label>
                                        <div className="crs-add-input-box is-textarea">
                                          <textarea
                                            rows={3}
                                            value={editRecScript}
                                            onChange={(e) => setEditRecScript(e.target.value)}
                                            placeholder="Write class notes or summary..."
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div style={{ display: "grid", gap: 12 }}>
                                      <div className="crs-add-field">
                                        <label>Note / Assignment Title</label>
                                        <div className="crs-add-input-box">
                                          <input
                                            value={editRecTitle}
                                            onChange={(e) => setEditRecTitle(e.target.value)}
                                            placeholder="e.g. Week 1 Assignment or Important Note"
                                          />
                                        </div>
                                      </div>

                                      <div className="crs-assign-tool-row">
                                        <button
                                          type="button"
                                          className={`crs-assign-toggle-btn ${editRecShowDesc ? "is-on" : ""}`}
                                          onClick={() => setEditRecShowDesc((v) => !v)}
                                        >
                                          📝 Description {editRecShowDesc ? "✓" : "+"}
                                        </button>
                                        <button
                                          type="button"
                                          className={`crs-assign-toggle-btn ${editRecShowInputBox ? "is-on" : ""}`}
                                          onClick={() => {
                                            setEditRecShowInputBox((prev) => {
                                              const next = !prev;
                                              if (next && editRecInputFields.length === 0) {
                                                setEditRecInputFields([
                                                  { id: `inp_${Date.now()}`, label: "Your Answer / Link", kind: "text", placeholder: "Enter your answer..." },
                                                ]);
                                              }
                                              return next;
                                            });
                                          }}
                                        >
                                          📥 Input Box {editRecShowInputBox ? `(${editRecInputFields.length}) ✓` : "+"}
                                        </button>
                                        <button
                                          type="button"
                                          className={`crs-assign-toggle-btn is-sched ${editRecShowSchedule ? "is-on" : ""}`}
                                          onClick={() => {
                                            setEditRecShowSchedule((prev) => {
                                              const next = !prev;
                                              if (next && editRecRewardTiers.length === 0) {
                                                setEditRecRewardTiers([
                                                  { id: `tier_${Date.now()}`, label: "", startDate: "", endDate: "", amount: "60", rewardName: "Mark", unlimited: false },
                                                ]);
                                              }
                                              return next;
                                            });
                                          }}
                                        >
                                          📅 Schedule &amp; Reward {editRecShowSchedule ? `(${editRecRewardTiers.length}) ✓` : "+"}
                                        </button>
                                      </div>

                                      {editRecShowDesc && (
                                        <div className="crs-add-field">
                                          <label>Description / Text Note</label>
                                          <div className="crs-add-input-box is-textarea">
                                            <textarea
                                              rows={4}
                                              value={editRecScript}
                                              onChange={(e) => setEditRecScript(e.target.value)}
                                              placeholder="Write description, instructions, or note content..."
                                            />
                                          </div>
                                        </div>
                                      )}

                                      {editRecShowInputBox && (
                                        <div className="crs-assign-subcard">
                                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                            <strong style={{ color: "#f8fafc", fontSize: "0.86rem" }}>📥 Input Boxes</strong>
                                            <button
                                              type="button"
                                              className="crs-add-cancel-btn"
                                              style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                                              onClick={() =>
                                                setEditRecInputFields((prev) => [
                                                  ...prev,
                                                  { id: `inp_${Date.now()}_${prev.length}`, label: `Input Box ${prev.length + 1}`, kind: "text", placeholder: "Enter answer..." },
                                                ])
                                              }
                                            >
                                              + Add Input Box
                                            </button>
                                          </div>
                                          {editRecInputFields.map((box, bIdx) => (
                                            <div key={box.id} className="crs-assign-row-grid">
                                              <div className="crs-add-input-box">
                                                <input
                                                  value={box.label}
                                                  onChange={(e) =>
                                                    setEditRecInputFields((prev) =>
                                                      prev.map((x, i) => (i === bIdx ? { ...x, label: e.target.value } : x))
                                                    )
                                                  }
                                                  placeholder="Field Label"
                                                />
                                              </div>
                                              <div className="crs-add-input-box">
                                                <select
                                                  value={box.kind}
                                                  onChange={(e) =>
                                                    setEditRecInputFields((prev) =>
                                                      prev.map((x, i) =>
                                                        i === bIdx ? { ...x, kind: e.target.value as "text" | "textarea" | "url" | "number" } : x
                                                      )
                                                    )
                                                  }
                                                >
                                                  <option value="text">Short Text</option>
                                                  <option value="textarea">Long Answer</option>
                                                  <option value="url">URL / Link</option>
                                                  <option value="number">Number</option>
                                                </select>
                                              </div>
                                              <div className="crs-add-input-box">
                                                <input
                                                  value={box.placeholder}
                                                  onChange={(e) =>
                                                    setEditRecInputFields((prev) =>
                                                      prev.map((x, i) => (i === bIdx ? { ...x, placeholder: e.target.value } : x))
                                                    )
                                                  }
                                                  placeholder="Placeholder"
                                                />
                                              </div>
                                              <button
                                                type="button"
                                                className="crs-uni-delete-btn"
                                                style={{ padding: "6px 10px" }}
                                                onClick={() => setEditRecInputFields((prev) => prev.filter((_, i) => i !== bIdx))}
                                              >
                                                ✕
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {editRecShowSchedule && (
                                        <div className="crs-assign-subcard">
                                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                            <div>
                                              <strong style={{ color: "#f8fafc", fontSize: "0.86rem" }}>📅 Multi-Date Schedule &amp; Rewards</strong>
                                              <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                                                Each date range has its own Mark &amp; Reward. After all dates end, submission gets <strong>No Reward (0)</strong>.
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              className="crs-add-cancel-btn"
                                              style={{ padding: "5px 10px", fontSize: "0.76rem" }}
                                              onClick={() =>
                                                setEditRecRewardTiers((prev) => [
                                                  ...prev,
                                                  { id: `tier_${Date.now()}_${prev.length}`, label: "", startDate: "", endDate: "", amount: "", rewardName: "Mark", unlimited: false },
                                                ])
                                              }
                                            >
                                              + Add Date Range
                                            </button>
                                          </div>
                                          <div className="crs-sched-tier-head">
                                            <span>Start Date &amp; Hour</span>
                                            <span>End Date &amp; Hour</span>
                                            <span>Mark / Amount</span>
                                            <span>Reward Name</span>
                                            <span />
                                          </div>
                                          {editRecRewardTiers.map((t, tIdx) => (
                                            <div key={t.id} className="crs-sched-tier-row">
                                              <div className="crs-add-input-box">
                                                <input
                                                  type="datetime-local"
                                                  value={t.startDate}
                                                  onChange={(e) =>
                                                    setEditRecRewardTiers((prev) =>
                                                      prev.map((x, i) => (i === tIdx ? { ...x, startDate: e.target.value } : x))
                                                    )
                                                  }
                                                />
                                              </div>
                                              <div className="crs-add-input-box">
                                                <input
                                                  type="datetime-local"
                                                  value={t.endDate}
                                                  onChange={(e) =>
                                                    setEditRecRewardTiers((prev) =>
                                                      prev.map((x, i) => (i === tIdx ? { ...x, endDate: e.target.value } : x))
                                                    )
                                                  }
                                                />
                                              </div>
                                              <div className="crs-add-input-box">
                                                <input
                                                  type="number"
                                                  min={0}
                                                  value={t.amount}
                                                  onChange={(e) =>
                                                    setEditRecRewardTiers((prev) =>
                                                      prev.map((x, i) => (i === tIdx ? { ...x, amount: e.target.value } : x))
                                                    )
                                                  }
                                                  placeholder="Mark (e.g. 60)"
                                                />
                                              </div>
                                              <div className="crs-add-input-box">
                                                <input
                                                  value={t.rewardName}
                                                  onChange={(e) =>
                                                    setEditRecRewardTiers((prev) =>
                                                      prev.map((x, i) => (i === tIdx ? { ...x, rewardName: e.target.value } : x))
                                                    )
                                                  }
                                                  placeholder="Reward (e.g. Mark / Badge)"
                                                />
                                              </div>
                                              <button
                                                type="button"
                                                className="crs-mcq-opt-del"
                                                aria-label="Remove schedule range"
                                                onClick={() => setEditRecRewardTiers((prev) => prev.filter((_, i) => i !== tIdx))}
                                              >
                                                ✕
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  <div className="crs-add-form-foot">
                                    <button type="submit" className="crs-add-submit-btn" disabled={mgrBusy || uploadingVideo}>
                                      {mgrBusy ? "Saving..." : "💾 Save Changes"}
                                    </button>
                                    <button
                                      type="button"
                                      className="crs-add-cancel-btn"
                                      onClick={() => setEditingVideoId(null)}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </form>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  };

                  const renderFolderCards = (
                    list: Array<{
                      id: string;
                      moduleId: string;
                      title: string;
                      finishTimeValue: string;
                      finishTimeUnit: "hours" | "days";
                      extraXp: string;
                      createdAt?: string;
                    }>,
                    emptyText: string
                  ) => {
                    if (list.length === 0) {
                      return <div className="crs-hier-empty-box is-subtle">{emptyText}</div>;
                    }
                    return (
                      <div style={{ display: "grid", gap: 10 }}>
                        {list.map((fld, idx) => {
                          const fldItemCount = courseLessons.filter((l) => String(l.folderId || "") === fld.id).length;
                          const finishTxt = formatFinishLabel(fld.finishTimeValue, fld.finishTimeUnit);
                          const rewardNum = Math.max(0, Number(fld.extraXp || 0));
                          return (
                            <div key={fld.id} className="crs-hier-fld-card">
                              <div className="crs-hier-fld-head" style={{ cursor: "default" }}>
                                <div className="crs-hier-mod-title-row">
                                  <span className="crs-hier-index">{String(idx + 1).padStart(2, "0")}</span>
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                      <strong style={{ color: "#f8fafc", fontSize: "0.92rem" }}>📁 {fld.title}</strong>
                                      {fldItemCount === 0 ? (
                                        <span className="crs-hier-empty-pill">Empty Folder</span>
                                      ) : (
                                        <span className="crs-folder-mini-pill">
                                          🎬 {fldItemCount} Video{fldItemCount === 1 ? "" : "s"}
                                        </span>
                                      )}
                                      {finishTxt && (
                                        <span className="crs-folder-mini-pill">⏱ Finish Time: {finishTxt}</span>
                                      )}
                                      {rewardNum > 0 && (
                                        <span className="crs-tier-pill">
                                          🏆 Reward: +{rewardNum} XP{finishTxt ? ` (25% late: +${Math.round(rewardNum * 0.25)} XP)` : ""}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: 2 }}>
                                      Click <strong>Edit</strong> to open this folder and create Videos inside it.
                                    </div>
                                  </div>
                                </div>
                                <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                                  <button
                                    type="button"
                                    className="crs-uni-manage-btn"
                                    style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                                    onClick={() => openFolderEditScope(fld)}
                                  >
                                    ✏️ Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="crs-uni-delete-btn"
                                    style={{ padding: "6px 10px" }}
                                    disabled={mgrBusy}
                                    onClick={() => deleteMgrFolder(fld.id)}
                                  >
                                    🗑
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  };

                  // Reusable Create Folder Panel (scoped to Root or activeModule)
                  const renderCreateFolderPane = (contextLabel: string, targetModId: string) => (
                    <form
                      className="crs-add-form-card crs-create-pane-card"
                      onSubmit={(e) => quickAddMgrFolder(e, targetModId)}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <div>
                          <strong style={{ color: "#f8fafc", fontSize: "0.98rem" }}>
                            📁 Create Folder {contextLabel ? `— ${contextLabel}` : ""}
                          </strong>
                          <p style={{ margin: "3px 0 0", fontSize: "0.78rem", color: "#94a3b8" }}>
                            Complete all videos inside this folder within Finish Time to receive 100% Reward. Completing after Finish Time grants 25% of the Reward.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="crs-add-cancel-btn"
                          style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                          onClick={() => setMgrCreatePane("none")}
                        >
                          ✕ Close
                        </button>
                      </div>

                      <div className="crs-add-grid">
                        <div className="crs-add-field full">
                          <label>Folder Name *</label>
                          <div className="crs-add-input-box">
                            <span className="crs-add-in-ic is-amber" aria-hidden="true">📁</span>
                            <input
                              required
                              value={quickMgrFolderName}
                              onChange={(e) => setQuickMgrFolderName(e.target.value)}
                              placeholder="e.g. Html Full, CSS Basics, React State"
                            />
                          </div>
                        </div>

                        <div className="crs-add-field">
                          <label>Finish Time (100% Reward on time, 25% if late)</label>
                          <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 8 }}>
                            <div className="crs-add-input-box">
                              <span className="crs-add-in-ic is-cyan" aria-hidden="true">⏱</span>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={quickMgrFolderFinishVal}
                                onChange={(e) => setQuickMgrFolderFinishVal(e.target.value)}
                                placeholder="e.g. 5 (blank = no limit)"
                              />
                            </div>
                            <div className="crs-add-input-box">
                              <select
                                value={quickMgrFolderFinishUnit}
                                onChange={(e) => setQuickMgrFolderFinishUnit(e.target.value as "hours" | "days")}
                              >
                                <option value="days">Days</option>
                                <option value="hours">Hours</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="crs-add-field">
                          <label>Reward (XP)</label>
                          <div className="crs-add-input-box">
                            <span className="crs-add-in-ic is-amber" aria-hidden="true">🏆</span>
                            <input
                              type="number"
                              min={0}
                              value={quickMgrFolderXp}
                              onChange={(e) => setQuickMgrFolderXp(e.target.value)}
                              placeholder="e.g. 200 (Late 25% = 50 XP)"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="crs-add-form-foot">
                        <button type="submit" className="crs-add-submit-btn" disabled={mgrBusy}>
                          {mgrBusy ? "Creating..." : "📁 Create Folder →"}
                        </button>
                        <button
                          type="button"
                          className="crs-add-cancel-btn"
                          onClick={() => setMgrCreatePane("none")}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  );

                  // Reusable Create Video / Text Note & Assignment / Quiz Panel (NO folder selector dropdown — automatically placed in current scope!)
                  const renderCreateVideoPane = (contextLabel: string) => (
                    <form
                      className="crs-add-form-card crs-create-pane-card"
                      onSubmit={uploadBatchRecording}
                      ref={addContentFormRef}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <div>
                          <strong style={{ color: "#f8fafc", fontSize: "0.98rem" }}>
                            {recCreateMode === "video"
                              ? "🎬 Create Video"
                              : recCreateMode === "quiz"
                                ? "❓ Create Quiz (MCQ)"
                                : "📝 Text Note & Assignment"}{" "}
                            {contextLabel ? `— ${contextLabel}` : ""}
                          </strong>
                          <p style={{ margin: "3px 0 0", fontSize: "0.78rem", color: "#94a3b8" }}>
                            Automatically saved inside <strong>{contextLabel || "Course Root"}</strong>. Choose Video, Text Note &amp; Assignment, or Quiz below.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="crs-add-cancel-btn"
                          style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                          onClick={() => setMgrCreatePane("none")}
                        >
                          ✕ Close
                        </button>
                      </div>

                      {/* 3 Mode Buttons: Video | Text Note & Assignment | Quiz */}
                      <div className="crs-create-mode-tabs">
                        <button
                          type="button"
                          className={`crs-create-mode-btn ${recCreateMode === "video" ? "is-on" : ""}`}
                          onClick={() => {
                            setRecCreateMode("video");
                            setRecItemType("video");
                          }}
                        >
                          🎬 Video
                        </button>
                        <button
                          type="button"
                          className={`crs-create-mode-btn ${recCreateMode === "assignment" ? "is-on" : ""}`}
                          onClick={() => {
                            setRecCreateMode("assignment");
                            setRecItemType("note");
                          }}
                        >
                          📝 Text Note &amp; Assignment
                        </button>
                        <button
                          type="button"
                          className={`crs-create-mode-btn ${recCreateMode === "quiz" ? "is-on" : ""}`}
                          onClick={() => {
                            setRecCreateMode("quiz");
                            setRecItemType("quiz");
                            if (recQuizQuestions.length === 0) {
                              setRecQuizQuestions([
                                { id: `mcq_${Date.now()}`, question: "", options: ["", "", "", ""], correctIndex: 0 },
                              ]);
                            }
                          }}
                        >
                          ❓ Quiz
                        </button>
                      </div>

                      {recCreateMode === "quiz" ? (
                        renderQuizBuilderSection(
                          recTitle,
                          setRecTitle,
                          recFinishVal,
                          setRecFinishVal,
                          recFinishUnit,
                          setRecFinishUnit,
                          recXp,
                          setRecXp,
                          recScript,
                          setRecScript,
                          recQuizQuestions,
                          setRecQuizQuestions
                        )
                      ) : recCreateMode === "video" ? (
                        <div className="crs-add-grid">
                          <div className="crs-add-field full">
                            <label>Video Name *</label>
                            <div className="crs-add-input-box">
                              <span className="crs-add-in-ic is-cyan" aria-hidden="true">🎬</span>
                              <input
                                required
                                value={recTitle}
                                onChange={(e) => setRecTitle(e.target.value)}
                                placeholder="e.g. Class 01: HTML Structure & Semantic Tags"
                              />
                            </div>
                          </div>

                          <div className="crs-add-field">
                            <label>Finish Time (100% Reward on time, 25% if late)</label>
                            <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 8 }}>
                              <div className="crs-add-input-box">
                                <span className="crs-add-in-ic is-cyan" aria-hidden="true">⏱</span>
                                <input
                                  type="number"
                                  min={0}
                                  step="0.5"
                                  value={recFinishVal}
                                  onChange={(e) => setRecFinishVal(e.target.value)}
                                  placeholder="e.g. 2 (blank = no limit)"
                                />
                              </div>
                              <div className="crs-add-input-box">
                                <select
                                  value={recFinishUnit}
                                  onChange={(e) => setRecFinishUnit(e.target.value as "hours" | "days")}
                                >
                                  <option value="days">Days</option>
                                  <option value="hours">Hours</option>
                                </select>
                              </div>
                            </div>
                          </div>

                          <div className="crs-add-field">
                            <label>Reward (XP)</label>
                            <div className="crs-add-input-box">
                              <span className="crs-add-in-ic is-amber" aria-hidden="true">🏆</span>
                              <input
                                type="number"
                                min={0}
                                value={recXp}
                                onChange={(e) => setRecXp(e.target.value)}
                                placeholder="e.g. 100 (Late 25% = 25 XP)"
                              />
                            </div>
                          </div>

                          <div className="crs-add-field full">
                            <label>Course Video (Paste YouTube / Vimeo / Drive / MP4 URL or Upload Video File — optional)</label>
                            <div className="crs-add-banner-row">
                              <div className="crs-add-input-box" style={{ flex: 1 }}>
                                <span className="crs-add-in-ic is-cyan" aria-hidden="true">🎬</span>
                                <input
                                  value={recVideoUrl}
                                  onChange={(e) => setRecVideoUrl(e.target.value)}
                                  placeholder="https://youtube.com/watch?v=... or https://.../video.mp4 or upload →"
                                />
                              </div>
                              <label className="crs-add-upload-btn" style={{ opacity: uploadingVideo ? 0.65 : 1 }}>
                                {uploadingVideo ? "Uploading Video..." : "⬆ Upload Video"}
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm,video/quicktime,video/ogg,video/*"
                                  style={{ display: "none" }}
                                  disabled={uploadingVideo}
                                  onChange={(e) => uploadVideoFile(e, "new")}
                                />
                              </label>
                            </div>
                          </div>

                          <div className="crs-add-field full">
                            <label>Class Notes</label>
                            <div className="crs-add-input-box is-textarea">
                              <textarea
                                rows={4}
                                value={recScript}
                                onChange={(e) => setRecScript(e.target.value)}
                                placeholder="Write class notes, summary, code links, or instructions..."
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: "grid", gap: 14 }}>
                          <div className="crs-add-field">
                            <label>Note / Assignment Title (optional)</label>
                            <div className="crs-add-input-box">
                              <span className="crs-add-in-ic is-amber" aria-hidden="true">📝</span>
                              <input
                                value={recTitle}
                                onChange={(e) => setRecTitle(e.target.value)}
                                placeholder="e.g. Assignment 01: Portfolio Layout or Study Notes"
                              />
                            </div>
                          </div>

                          {/* Description, Input Box, and Schedule & Reward Buttons */}
                          <div className="crs-assign-tool-row">
                            <button
                              type="button"
                              className={`crs-assign-toggle-btn ${recShowDesc ? "is-on" : ""}`}
                              onClick={() => setRecShowDesc((v) => !v)}
                            >
                              📝 Description {recShowDesc ? "✓ Added" : "+ Add"}
                            </button>
                            <button
                              type="button"
                              className={`crs-assign-toggle-btn ${recShowInputBox ? "is-on" : ""}`}
                              onClick={() => {
                                setRecShowInputBox((prev) => {
                                  const next = !prev;
                                  if (next && recInputFields.length === 0) {
                                    setRecInputFields([
                                      {
                                        id: `inp_${Date.now()}`,
                                        label: "Assignment Link / Answer",
                                        kind: "text",
                                        placeholder: "Paste your GitHub / Live link or write answer...",
                                      },
                                    ]);
                                  }
                                  return next;
                                });
                              }}
                            >
                              📥 Input Box {recShowInputBox ? `(${recInputFields.length}) ✓` : "+ Add"}
                            </button>
                            <button
                              type="button"
                              className={`crs-assign-toggle-btn is-sched ${recShowSchedule ? "is-on" : ""}`}
                              onClick={() => {
                                setRecShowSchedule((prev) => {
                                  const next = !prev;
                                  if (next && recRewardTiers.length === 0) {
                                    setRecRewardTiers([
                                      {
                                        id: `tier_${Date.now()}`,
                                        label: "",
                                        startDate: "",
                                        endDate: "",
                                        amount: "60",
                                        rewardName: "Mark",
                                        unlimited: false,
                                      },
                                    ]);
                                  }
                                  return next;
                                });
                              }}
                            >
                              📅 Schedule &amp; Reward {recShowSchedule ? `(${recRewardTiers.length}) ✓` : "+ Add"}
                            </button>
                          </div>

                          {!recShowDesc && !recShowInputBox && (
                            <div className="crs-hier-empty-box is-subtle">
                              Click <strong>📝 Description</strong> to add a text note, <strong>📥 Input Box</strong> to add student submission boxes, or both together. Click <strong>📅 Schedule &amp; Reward</strong> to set multiple date ranges with custom marks &amp; rewards.
                            </div>
                          )}

                          {/* Description Editor */}
                          {recShowDesc && (
                            <div className="crs-assign-subcard">
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>📝 Description</strong>
                                <button
                                  type="button"
                                  className="crs-add-cancel-btn"
                                  style={{ padding: "4px 10px", fontSize: "0.74rem" }}
                                  onClick={() => setRecShowDesc(false)}
                                >
                                  Hide Description
                                </button>
                              </div>
                              <div className="crs-add-input-box is-textarea">
                                <textarea
                                  rows={4}
                                  value={recScript}
                                  onChange={(e) => setRecScript(e.target.value)}
                                  placeholder="Write note text, assignment requirements, reference links, or grading rules..."
                                />
                              </div>
                            </div>
                          )}

                          {/* Input Box Builder */}
                          {recShowInputBox && (
                            <div className="crs-assign-subcard">
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>
                                  📥 Input Box Fields ({recInputFields.length})
                                </strong>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button
                                    type="button"
                                    className="crs-add-submit-btn"
                                    style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                                    onClick={() =>
                                      setRecInputFields((prev) => [
                                        ...prev,
                                        {
                                          id: `inp_${Date.now()}_${prev.length}`,
                                          label: `Input Box ${prev.length + 1}`,
                                          kind: "text",
                                          placeholder: "Enter your answer...",
                                        },
                                      ])
                                    }
                                  >
                                    + Add Input Box
                                  </button>
                                  <button
                                    type="button"
                                    className="crs-add-cancel-btn"
                                    style={{ padding: "5px 10px", fontSize: "0.74rem" }}
                                    onClick={() => setRecShowInputBox(false)}
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                              <div style={{ display: "grid", gap: 8 }}>
                                {recInputFields.map((box, bIdx) => (
                                  <div key={box.id} className="crs-assign-row-grid">
                                    <div className="crs-add-input-box">
                                      <input
                                        value={box.label}
                                        onChange={(e) =>
                                          setRecInputFields((prev) =>
                                            prev.map((x, i) => (i === bIdx ? { ...x, label: e.target.value } : x))
                                          )
                                        }
                                        placeholder="Box Label (e.g. GitHub Link)"
                                      />
                                    </div>
                                    <div className="crs-add-input-box">
                                      <select
                                        value={box.kind}
                                        onChange={(e) =>
                                          setRecInputFields((prev) =>
                                            prev.map((x, i) =>
                                              i === bIdx
                                                ? { ...x, kind: e.target.value as "text" | "textarea" | "url" | "number" }
                                                : x
                                            )
                                          )
                                        }
                                      >
                                        <option value="text">Short Text</option>
                                        <option value="textarea">Long Answer</option>
                                        <option value="url">URL / Link</option>
                                        <option value="number">Number</option>
                                      </select>
                                    </div>
                                    <div className="crs-add-input-box">
                                      <input
                                        value={box.placeholder}
                                        onChange={(e) =>
                                          setRecInputFields((prev) =>
                                            prev.map((x, i) => (i === bIdx ? { ...x, placeholder: e.target.value } : x))
                                          )
                                        }
                                        placeholder="Placeholder text..."
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      className="crs-uni-delete-btn"
                                      style={{ padding: "6px 10px" }}
                                      onClick={() => setRecInputFields((prev) => prev.filter((_, i) => i !== bIdx))}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Multi-Date Range Schedule & Separate Rewards */}
                          {recShowSchedule && (
                            <div className="crs-assign-subcard is-sched">
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <div>
                                  <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>
                                    📅 Multi-Date Schedule &amp; Separate Rewards ({recRewardTiers.length})
                                  </strong>
                                  <p style={{ margin: "2px 0 0", fontSize: "0.75rem", color: "#94a3b8" }}>
                                    Example: 02/12/26 – 05/12/26 → 60 Mark · 06/12/26 – 08/12/26 → 50 Mark (each date range can have its own Reward). Submitting after all dates end gives <strong>No Reward (0)</strong>.
                                  </p>
                                </div>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button
                                    type="button"
                                    className="crs-add-submit-btn"
                                    style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                                    onClick={() =>
                                      setRecRewardTiers((prev) => [
                                        ...prev,
                                        {
                                          id: `tier_${Date.now()}_${prev.length}`,
                                          label: "",
                                          startDate: "",
                                          endDate: "",
                                          amount: prev.length === 0 ? "60" : prev.length === 1 ? "50" : "",
                                          rewardName: "Mark",
                                          unlimited: false,
                                        },
                                      ])
                                    }
                                  >
                                    + Add Date Range
                                  </button>
                                  <button
                                    type="button"
                                    className="crs-add-cancel-btn"
                                    style={{ padding: "5px 10px", fontSize: "0.74rem" }}
                                    onClick={() => setRecShowSchedule(false)}
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>

                              <div className="crs-sched-tier-head">
                                <span>Start Date &amp; Hour</span>
                                <span>End Date &amp; Hour</span>
                                <span>Mark / Amount</span>
                                <span>Reward Name</span>
                                <span />
                              </div>

                              <div style={{ display: "grid", gap: 8 }}>
                                {recRewardTiers.map((t, tIdx) => (
                                  <div key={t.id} className="crs-sched-tier-row">
                                    <div className="crs-add-input-box">
                                      <input
                                        type="datetime-local"
                                        value={t.startDate}
                                        onChange={(e) =>
                                          setRecRewardTiers((prev) =>
                                            prev.map((x, i) => (i === tIdx ? { ...x, startDate: e.target.value } : x))
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="crs-add-input-box">
                                      <input
                                        type="datetime-local"
                                        value={t.endDate}
                                        onChange={(e) =>
                                          setRecRewardTiers((prev) =>
                                            prev.map((x, i) => (i === tIdx ? { ...x, endDate: e.target.value } : x))
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="crs-add-input-box">
                                      <input
                                        type="number"
                                        min={0}
                                        value={t.amount}
                                        onChange={(e) =>
                                          setRecRewardTiers((prev) =>
                                            prev.map((x, i) => (i === tIdx ? { ...x, amount: e.target.value } : x))
                                          )
                                        }
                                        placeholder="e.g. 60"
                                      />
                                    </div>
                                    <div className="crs-add-input-box">
                                      <input
                                        value={t.rewardName}
                                        onChange={(e) =>
                                          setRecRewardTiers((prev) =>
                                            prev.map((x, i) => (i === tIdx ? { ...x, rewardName: e.target.value } : x))
                                          )
                                        }
                                        placeholder="e.g. Mark, Gold Badge, XP"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      className="crs-mcq-opt-del"
                                      aria-label="Remove schedule range"
                                      onClick={() => setRecRewardTiers((prev) => prev.filter((_, i) => i !== tIdx))}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="crs-add-form-foot">
                        <button type="submit" className="crs-add-submit-btn" disabled={mgrBusy || uploadingVideo}>
                          {mgrBusy
                            ? "Creating..."
                            : recCreateMode === "video"
                              ? "🎬 Create Video →"
                              : recCreateMode === "quiz"
                                ? "❓ Create Quiz →"
                                : "📝 Create Text Note / Assignment →"}
                        </button>
                        <button
                          type="button"
                          className="crs-add-cancel-btn"
                          onClick={() => setMgrCreatePane("none")}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  );

                  // ========== SCOPE 3: FOLDER EDIT VIEW ==========
                  if (mgrScope.kind === "folder" && activeFolder) {
                    const folderBreadcrumb = activeFolderParentMod
                      ? `📦 ${activeFolderParentMod.title} › 📁 ${activeFolder.title}`
                      : `📁 ${activeFolder.title}`;
                    return (
                      <div style={{ display: "grid", gap: 16 }}>
                        <div className="crs-scope-header-bar">
                          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "7px 14px" }}
                              onClick={() => {
                                if (activeFolderParentMod) {
                                  openModuleEditScope(activeFolderParentMod);
                                } else {
                                  setMgrScope({ kind: "root" });
                                  setMgrCreatePane("none");
                                }
                              }}
                            >
                              ← Back{activeFolderParentMod ? ` to ${activeFolderParentMod.title}` : " to All Content"}
                            </button>
                            <span className="crs-hier-dest-pill">{folderBreadcrumb}</span>
                          </div>
                          <div className="crs-mgr-action-bar">
                            <button
                              type="button"
                              className={`crs-mgr-big-btn is-video ${mgrCreatePane === "video" ? "is-active" : ""}`}
                              onClick={() => {
                                setRecItemType("video");
                                setMgrCreatePane((p) => (p === "video" ? "none" : "video"));
                              }}
                            >
                              🎬 Create Video
                            </button>
                          </div>
                        </div>

                        {/* Folder Settings Editor (Folder Name, Finish Time, Reward) */}
                        <div className="crs-add-form-card" style={{ gap: 10 }}>
                          <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>
                            📁 Edit Folder Details
                          </strong>
                          <div className="resp-grid-stack" style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 0.7fr 0.9fr auto", gap: 8, alignItems: "end" }}>
                            <div className="crs-add-field">
                              <label>Folder Name</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={editingMgrFolderTitle}
                                  onChange={(e) => setEditingMgrFolderTitle(e.target.value)}
                                  placeholder="Folder Name"
                                />
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Finish Time</label>
                              <div className="crs-add-input-box">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.5"
                                  value={editingMgrFolderFinishVal}
                                  onChange={(e) => setEditingMgrFolderFinishVal(e.target.value)}
                                  placeholder="No limit"
                                />
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Unit</label>
                              <div className="crs-add-input-box">
                                <select
                                  value={editingMgrFolderFinishUnit}
                                  onChange={(e) => setEditingMgrFolderFinishUnit(e.target.value as "hours" | "days")}
                                >
                                  <option value="days">Days</option>
                                  <option value="hours">Hours</option>
                                </select>
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Reward (XP)</label>
                              <div className="crs-add-input-box">
                                <input
                                  type="number"
                                  min={0}
                                  value={editingMgrFolderXp}
                                  onChange={(e) => setEditingMgrFolderXp(e.target.value)}
                                  placeholder="0"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              className="crs-add-submit-btn"
                              style={{ padding: "9px 14px" }}
                              disabled={mgrBusy}
                              onClick={() => saveRenameMgrFolder(activeFolder.id)}
                            >
                              💾 Save
                            </button>
                          </div>
                        </div>

                        {mgrCreatePane === "video" && renderCreateVideoPane(`📁 ${activeFolder.title}`)}

                        <div className="crs-add-form-card" style={{ gap: 12 }}>
                          <strong style={{ color: "#f8fafc", fontSize: "0.94rem" }}>
                            🎬 Videos inside &ldquo;{activeFolder.title}&rdquo; ({folderVideos.length})
                          </strong>
                          {renderVideoList(
                            folderVideos,
                            "This folder is empty. Click \"🎬 Create Video\" above to add videos inside this folder."
                          )}
                        </div>
                      </div>
                    );
                  }

                  // ========== SCOPE 2: MODULE EDIT VIEW ==========
                  if (mgrScope.kind === "module" && activeModule) {
                    return (
                      <div style={{ display: "grid", gap: 16 }}>
                        <div className="crs-scope-header-bar">
                          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "7px 14px" }}
                              onClick={() => {
                                setMgrScope({ kind: "root" });
                                setMgrCreatePane("none");
                              }}
                            >
                              ← Back to All Content
                            </button>
                            <span className="crs-hier-dest-pill">📦 {activeModule.title}</span>
                          </div>
                          <div className="crs-mgr-action-bar">
                            <button
                              type="button"
                              className={`crs-mgr-big-btn is-folder ${mgrCreatePane === "folder" ? "is-active" : ""}`}
                              onClick={() => setMgrCreatePane((p) => (p === "folder" ? "none" : "folder"))}
                            >
                              📁 Create Folder
                            </button>
                            <button
                              type="button"
                              className={`crs-mgr-big-btn is-video ${mgrCreatePane === "video" ? "is-active" : ""}`}
                              onClick={() => {
                                setRecItemType("video");
                                setMgrCreatePane((p) => (p === "video" ? "none" : "video"));
                              }}
                            >
                              🎬 Create Video
                            </button>
                          </div>
                        </div>

                        {/* Module Rename Bar (No Time Limit on Modules) */}
                        <div className="crs-add-form-card" style={{ gap: 10 }}>
                          <strong style={{ color: "#f8fafc", fontSize: "0.9rem" }}>
                            📦 Edit Module Name (Modules have no time limit)
                          </strong>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                            <div className="crs-add-input-box" style={{ flex: 1, minWidth: 220 }}>
                              <input
                                value={editingMgrModuleTitle}
                                onChange={(e) => setEditingMgrModuleTitle(e.target.value)}
                                placeholder="Module Name"
                              />
                            </div>
                            <button
                              type="button"
                              className="crs-add-submit-btn"
                              style={{ padding: "9px 16px" }}
                              disabled={mgrBusy}
                              onClick={() => saveRenameMgrModule(activeModule.id)}
                            >
                              💾 Save Module Name
                            </button>
                          </div>
                        </div>

                        {mgrCreatePane === "folder" &&
                          renderCreateFolderPane(`inside 📦 ${activeModule.title}`, activeModule.id)}
                        {mgrCreatePane === "video" &&
                          renderCreateVideoPane(`inside 📦 ${activeModule.title}`)}

                        {/* Folders inside this Module */}
                        <div className="crs-add-form-card" style={{ gap: 12 }}>
                          <strong style={{ color: "#f8fafc", fontSize: "0.94rem" }}>
                            📁 Folders inside &ldquo;{activeModule.title}&rdquo; ({moduleFolders.length})
                          </strong>
                          {renderFolderCards(
                            moduleFolders,
                            "No folders in this module yet. Click \"📁 Create Folder\" above to add one."
                          )}
                        </div>

                        {/* Videos created directly inside this Module */}
                        <div className="crs-add-form-card" style={{ gap: 12 }}>
                          <strong style={{ color: "#f8fafc", fontSize: "0.94rem" }}>
                            🎬 Videos inside &ldquo;{activeModule.title}&rdquo; ({moduleDirectVideos.length})
                          </strong>
                          {renderVideoList(
                            moduleDirectVideos,
                            "No direct videos in this module yet. Click \"🎬 Create Video\" above to add one."
                          )}
                        </div>
                      </div>
                    );
                  }

                  // ========== SCOPE 1: ROOT VIEW (3 TOP BUTTONS: Create Module, Create Folders, Create Video) ==========
                  return (
                    <div style={{ display: "grid", gap: 16 }}>
                      {/* 3 Primary Create Action Buttons */}
                      <div className="crs-mgr-top-actions-card">
                        <div>
                          <strong style={{ color: "#f8fafc", fontSize: "0.98rem" }}>
                            Create Course Content
                          </strong>
                          <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "#94a3b8" }}>
                            Choose what to create: Modules have no time limit, Folders &amp; Videos support Finish Time &amp; Reward (25% if completed late).
                          </p>
                        </div>
                        <div className="crs-mgr-action-bar">
                          <button
                            type="button"
                            className={`crs-mgr-big-btn is-module ${mgrCreatePane === "module" ? "is-active" : ""}`}
                            onClick={() => setMgrCreatePane((p) => (p === "module" ? "none" : "module"))}
                          >
                            📦 Create Module
                          </button>
                          <button
                            type="button"
                            className={`crs-mgr-big-btn is-folder ${mgrCreatePane === "folder" ? "is-active" : ""}`}
                            onClick={() => setMgrCreatePane((p) => (p === "folder" ? "none" : "folder"))}
                          >
                            📁 Create Folders
                          </button>
                          <button
                            type="button"
                            className={`crs-mgr-big-btn is-video ${mgrCreatePane === "video" ? "is-active" : ""}`}
                            onClick={() => {
                              setRecItemType("video");
                              setMgrCreatePane((p) => (p === "video" ? "none" : "video"));
                            }}
                          >
                            🎬 Create Video
                          </button>
                        </div>
                      </div>

                      {/* Create Module Pane */}
                      {mgrCreatePane === "module" && (
                        <form className="crs-add-form-card crs-create-pane-card" onSubmit={quickAddMgrModule}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                            <div>
                              <strong style={{ color: "#f8fafc", fontSize: "0.98rem" }}>📦 Create Module</strong>
                              <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "#94a3b8" }}>
                                Modules have no time limit. After creating, click Edit on the Module to create Folders or Videos inside it.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                              onClick={() => setMgrCreatePane("none")}
                            >
                              ✕ Close
                            </button>
                          </div>
                          <div className="crs-add-field">
                            <label>Module Name *</label>
                            <div className="crs-add-input-box">
                              <span className="crs-add-in-ic is-cyan" aria-hidden="true">📦</span>
                              <input
                                required
                                value={quickMgrModuleName}
                                onChange={(e) => setQuickMgrModuleName(e.target.value)}
                                placeholder="e.g. Module 01: Web Fundamentals"
                              />
                            </div>
                          </div>
                          <div className="crs-add-form-foot">
                            <button type="submit" className="crs-add-submit-btn" disabled={mgrBusy}>
                              {mgrBusy ? "Creating..." : "📦 Create Module →"}
                            </button>
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              onClick={() => setMgrCreatePane("none")}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Create Root Folder Pane */}
                      {mgrCreatePane === "folder" && renderCreateFolderPane("Root Level", "")}

                      {/* Create Root Video Pane */}
                      {mgrCreatePane === "video" && renderCreateVideoPane("Root Level")}

                      {/* Modules List */}
                      <div className="crs-add-form-card" style={{ gap: 12 }}>
                        <strong style={{ color: "#f8fafc", fontSize: "0.95rem" }}>
                          📦 Modules ({mgrModules.length})
                        </strong>
                        {mgrModules.length === 0 ? (
                          <div className="crs-hier-empty-box is-subtle">
                            No modules created yet. Click <strong>📦 Create Module</strong> above to add one.
                          </div>
                        ) : (
                          <div style={{ display: "grid", gap: 10 }}>
                            {mgrModules.map((mod, mIdx) => {
                              const mFolders = mgrFolders.filter((f) => f.moduleId === mod.id);
                              const mFldIds = new Set(mFolders.map((f) => f.id));
                              const mVideosCount = courseLessons.filter(
                                (l) => mFldIds.has(String(l.folderId || "")) || String(l.moduleId || "") === mod.id
                              ).length;

                              return (
                                <div key={mod.id} className="crs-hier-mod-card">
                                  <div className="crs-hier-mod-head" style={{ cursor: "default" }}>
                                    <div className="crs-hier-mod-title-row">
                                      <span className="crs-hier-index">{String(mIdx + 1).padStart(2, "0")}</span>
                                      <div style={{ minWidth: 0 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                          <strong style={{ color: "#f8fafc", fontSize: "0.94rem" }}>📦 {mod.title}</strong>
                                          {mFolders.length === 0 && mVideosCount === 0 ? (
                                            <span className="crs-hier-empty-pill">Empty Module</span>
                                          ) : (
                                            <span className="crs-folder-mini-pill">
                                              📁 {mFolders.length} Folder{mFolders.length === 1 ? "" : "s"} · 🎬 {mVideosCount} Video{mVideosCount === 1 ? "" : "s"}
                                            </span>
                                          )}
                                        </div>
                                        <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: 2 }}>
                                          Click <strong>Edit</strong> to create Folders or Videos inside this module.
                                        </div>
                                      </div>
                                    </div>
                                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                                      <button
                                        type="button"
                                        className="crs-uni-manage-btn"
                                        style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                                        onClick={() => openModuleEditScope(mod)}
                                      >
                                        ✏️ Edit
                                      </button>
                                      <button
                                        type="button"
                                        className="crs-uni-delete-btn"
                                        style={{ padding: "6px 10px" }}
                                        disabled={mgrBusy}
                                        onClick={() => deleteMgrModule(mod.id)}
                                      >
                                        🗑
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Root Folders List */}
                      <div className="crs-add-form-card" style={{ gap: 12 }}>
                        <strong style={{ color: "#f8fafc", fontSize: "0.95rem" }}>
                          📁 Folders ({rootFolders.length})
                        </strong>
                        {renderFolderCards(
                          rootFolders,
                          "No standalone folders yet. Click \"📁 Create Folders\" above, or click Edit on a Module to add folders inside a module."
                        )}
                      </div>

                      {/* Root Videos List */}
                      <div className="crs-add-form-card" style={{ gap: 12 }}>
                        <strong style={{ color: "#f8fafc", fontSize: "0.95rem" }}>
                          🎬 Videos ({rootVideos.length})
                        </strong>
                        {renderVideoList(
                          rootVideos,
                          "No standalone videos yet. Click \"🎬 Create Video\" above, or add videos inside a Module or Folder via Edit."
                        )}
                      </div>
                    </div>
                  );
                })()}

                {batchMgrTab === "mentors" && (
                  <form className="crs-add-form-card" onSubmit={saveCourseMentorsMgr}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <strong style={{ color: "#f8fafc" }}>
                          Meet Your Instructors &amp; Mentors
                        </strong>
                        <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "#94a3b8" }}>
                          Customize instructor cards shown on the Course Details page.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="crs-add-cancel-btn"
                        onClick={() =>
                          setMgrMentors((prev) => [
                            ...prev,
                            {
                              id: `m_${Date.now()}_${prev.length + 1}`,
                              name: "",
                              initials: "M",
                              role: prev.length === 0 ? "Lead Course Instructor" : "Co-Mentor",
                              specialty: `${String(managingBatch.track || "Web Engineering")} Specialist`,
                              bio: "",
                              avatar: "",
                            },
                          ])
                        }
                      >
                        + Add Instructor / Mentor
                      </button>
                    </div>

                    <div style={{ display: "grid", gap: 12 }}>
                      {mgrMentors.length === 0 && (
                        <p style={{ margin: 0, fontSize: "0.82rem", color: "#94a3b8" }}>
                          No instructor or mentor cards yet. Click &ldquo;+ Add Instructor / Mentor&rdquo; to add one, or save to hide mentor cards.
                        </p>
                      )}
                      {mgrMentors.map((m, idx) => (
                        <div key={m.id || idx} className="crs-mentor-editor-card is-dark">
                          <div className="crs-mentor-editor-top">
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <strong>Instructor / Mentor #{idx + 1}</strong>
                              {m.memberId && (
                                <span style={{ fontSize: "0.72rem", color: "#34d399", fontWeight: 600 }}>
                                  ✓ Linked Team Member
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              className="crs-add-cancel-btn"
                              style={{ padding: "4px 10px", fontSize: "0.75rem" }}
                              onClick={() => setMgrMentors((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              Remove
                            </button>
                          </div>
                          <div className="crs-mentor-editor-grid">
                            {teamMembers.length > 0 && (
                              <div className="crs-add-field full">
                                <label>Link Team Member (grants Mentor access)</label>
                                <div className="crs-add-input-box">
                                  <select
                                    value={m.memberId || ""}
                                    onChange={(e) => {
                                      const pickedId = e.target.value;
                                      if (!pickedId) {
                                        setMgrMentors((prev) =>
                                          prev.map((it, i) => (i === idx ? { ...it, memberId: "", memberEmail: "" } : it))
                                        );
                                        return;
                                      }
                                      const tm = teamMembers.find((u) => String(u.id) === pickedId);
                                      if (!tm) return;
                                      setMgrMentors((prev) =>
                                        prev.map((it, i) =>
                                          i === idx
                                            ? {
                                                ...it,
                                                memberId: String(tm.id),
                                                memberEmail: String(tm.email || ""),
                                                name: String(tm.name || it.name || ""),
                                                specialty: it.specialty || String(tm.position || tm.department || ""),
                                                avatar: it.avatar || String(tm.photo || ""),
                                              }
                                            : it
                                        )
                                      );
                                    }}
                                  >
                                    <option value="">— Custom / External Mentor (not linked) —</option>
                                    {teamMembers.map((tm) => (
                                      <option key={tm.id} value={tm.id}>
                                        {tm.name} ({ROLE_LABEL[tm.role] ?? tm.role}{tm.position ? ` · ${tm.position}` : ""})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            )}
                            <div className="crs-add-field">
                              <label>Name *</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={m.name}
                                  onChange={(e) =>
                                    setMgrMentors((prev) =>
                                      prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                                    )
                                  }
                                  placeholder="Full name"
                                  required
                                />
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Role Badge</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={m.role}
                                  onChange={(e) =>
                                    setMgrMentors((prev) =>
                                      prev.map((it, i) => (i === idx ? { ...it, role: e.target.value } : it))
                                    )
                                  }
                                  placeholder="Lead Course Instructor"
                                />
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Specialty / Subtitle</label>
                              <div className="crs-add-input-box">
                                <input
                                  value={m.specialty}
                                  onChange={(e) =>
                                    setMgrMentors((prev) =>
                                      prev.map((it, i) => (i === idx ? { ...it, specialty: e.target.value } : it))
                                    )
                                  }
                                  placeholder="Frontend Engineering Specialist"
                                />
                              </div>
                            </div>
                            <div className="crs-add-field">
                              <label>Photo URL or Upload (Optional)</label>
                              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <div className="crs-add-input-box" style={{ flex: 1 }}>
                                  <input
                                    value={m.avatar?.startsWith("data:") ? "" : m.avatar || ""}
                                    onChange={(e) =>
                                      setMgrMentors((prev) =>
                                        prev.map((it, i) => (i === idx ? { ...it, avatar: e.target.value } : it))
                                      )
                                    }
                                    placeholder={m.avatar?.startsWith("data:") ? "Photo attached" : "https://..."}
                                  />
                                </div>
                                <label className="crs-add-upload-btn" style={{ padding: "8px 10px", fontSize: "0.76rem" }}>
                                  ☁ Photo
                                  <input
                                    type="file"
                                    accept="image/*"
                                    style={{ display: "none" }}
                                    onChange={(e) => uploadCourseMentorPhoto(idx, e, "mgr")}
                                  />
                                </label>
                              </div>
                            </div>
                            <div className="crs-add-field full">
                              <label>Bio</label>
                              <div className="crs-add-input-box is-textarea">
                                <textarea
                                  rows={2}
                                  value={m.bio}
                                  onChange={(e) =>
                                    setMgrMentors((prev) =>
                                      prev.map((it, i) => (i === idx ? { ...it, bio: e.target.value } : it))
                                    )
                                  }
                                  placeholder="Short mentor introduction..."
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {isManagingBatchCourse && (
                        <div className="crs-mentor-editor-card is-dark">
                          <div className="crs-mentor-editor-top">
                            <strong>Batch Support Mentors Card</strong>
                            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.8rem", color: "#cbd5e1" }}>
                              <input
                                type="checkbox"
                                checked={!mgrSupportMentor.hidden}
                                onChange={(e) =>
                                  setMgrSupportMentor((prev) => ({ ...prev, hidden: !e.target.checked }))
                                }
                              />
                              Show support card
                            </label>
                          </div>
                          {!mgrSupportMentor.hidden && (
                            <div className="crs-mentor-editor-grid">
                              <div className="crs-add-field">
                                <label>Card Title</label>
                                <div className="crs-add-input-box">
                                  <input
                                    value={mgrSupportMentor.name}
                                    onChange={(e) =>
                                      setMgrSupportMentor((prev) => ({ ...prev, name: e.target.value }))
                                    }
                                  />
                                </div>
                              </div>
                              <div className="crs-add-field">
                                <label>Badge</label>
                                <div className="crs-add-input-box">
                                  <input
                                    value={mgrSupportMentor.role}
                                    onChange={(e) =>
                                      setMgrSupportMentor((prev) => ({ ...prev, role: e.target.value }))
                                    }
                                  />
                                </div>
                              </div>
                              <div className="crs-add-field full">
                                <label>Specialty</label>
                                <div className="crs-add-input-box">
                                  <input
                                    value={mgrSupportMentor.specialty}
                                    onChange={(e) =>
                                      setMgrSupportMentor((prev) => ({ ...prev, specialty: e.target.value }))
                                    }
                                  />
                                </div>
                              </div>
                              <div className="crs-add-field full">
                                <label>Description</label>
                                <div className="crs-add-input-box is-textarea">
                                  <textarea
                                    rows={2}
                                    value={mgrSupportMentor.bio}
                                    onChange={(e) =>
                                      setMgrSupportMentor((prev) => ({ ...prev, bio: e.target.value }))
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="crs-add-form-foot">
                      <button type="submit" className="crs-add-submit-btn" disabled={mgrBusy}>
                        {mgrBusy ? "Saving..." : "💾 Save Instructors & Mentors →"}
                      </button>
                    </div>
                  </form>
                )}

                {batchMgrTab === "support" && isManagingBatchCourse && (
                  <div className="crs-add-form-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ color: "#f8fafc" }}>
                        Student Support Inbox ({batchSupportList.length})
                      </strong>
                      <button type="button" className="crs-add-cancel-btn" onClick={() => loadBatchSupport(managingBatch.id)}>
                        ↻ Refresh
                      </button>
                    </div>

                    {batchSupportList.length === 0 ? (
                      <p style={{ color: "#94a3b8", margin: 0, fontSize: "0.86rem" }}>
                        No batch support requests submitted by students yet.
                      </p>
                    ) : (
                      <div className="crs-support-threads">
                        {batchSupportList.map((t) => {
                          const replies: Row[] = Array.isArray(t.replies) ? t.replies : [];
                          return (
                            <div key={t.id} className="crs-support-thread is-dark">
                              <div className="crs-support-thread-head">
                                <div>
                                  <strong>{t.topic}</strong>
                                  <div style={{ fontSize: "0.76rem", color: "#93c5fd" }}>
                                    {t.studentName} ({t.studentEmail})
                                  </div>
                                </div>
                                <span className={`crs-support-status ${t.status === "resolved" ? "is-done" : "is-open"}`}>
                                  {t.status === "resolved" ? "✓ Resolved" : "● Open"}
                                </span>
                              </div>
                              <p className="crs-support-msg">{t.message}</p>

                              {replies.length > 0 && (
                                <div className="crs-support-replies">
                                  {replies.map((r) => (
                                    <div key={r.id} className={`crs-support-reply ${r.staff ? "is-staff" : ""}`}>
                                      <div className="crs-support-reply-meta">
                                        <strong>{r.name}</strong>
                                        <span>{r.staff ? "Mentor / Admin" : "Student"}</span>
                                      </div>
                                      <p>{r.text}</p>
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div className="crs-support-followup">
                                <input
                                  value={supportReplies[t.id] || ""}
                                  onChange={(e) => setSupportReplies((prev) => ({ ...prev, [t.id]: e.target.value }))}
                                  placeholder="Write mentor reply..."
                                />
                                <button
                                  type="button"
                                  className="btn sm"
                                  disabled={mgrBusy}
                                  onClick={() => replyBatchSupport(t.id)}
                                >
                                  Reply
                                </button>
                                <button
                                  type="button"
                                  className="crs-add-cancel-btn"
                                  disabled={mgrBusy}
                                  onClick={() => replyBatchSupport(t.id, t.status === "resolved" ? "open" : "resolved")}
                                >
                                  {t.status === "resolved" ? "Reopen" : "✓ Resolve"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {courses.length === 0 ? (
        <div
          className="card"
          style={{ padding: 28, textAlign: "center", display: "grid", gap: 12, justifyItems: "center" }}
        >
          <p className="muted" style={{ margin: 0, maxWidth: 480, lineHeight: 1.55 }}>
            {isMentorOnlyScope
              ? "No Recorded Courses or Batch Courses are assigned to you as a Mentor yet. Once an admin adds you as a Mentor on a course or batch, it will show up here."
              : "No courses created yet."}
          </p>
          {canCreateCourses && (
            <button type="button" className="crs-add-open-btn" onClick={() => setShowAddModal(true)}>
              + Add Your First Course
            </button>
          )}
        </div>
      ) : (
        <div className="crs-uni-grid">
          {courses.map((c, idx) => {
            const cPrice = Math.max(0, Number(c.price || 0));
            const cBatch = c.courseType === "batch" || c.courseType === "live";
            const cBanner = resolveAdminCourseBanner(c, cBatch);
            return (
              <CourseShowcaseCard
                key={c.id}
                title={String(c.title || "")}
                description={String(c.description || "")}
                track={String(c.track || "")}
                level={String(c.level || "")}
                duration={String(c.duration || "")}
                price={cPrice}
                bannerSrc={cBanner}
                isBatch={cBatch}
                batchName={c.batchName || ""}
                batchSchedule={c.dailySchedule || c.liveSchedule || ""}
                courseStartDate={String(c.courseStartDate || "")}
                enrollmentLastDate={String(c.enrollmentLastDate || "")}
                seatsInfo={
                  cBatch && Number(c.seatsTotal || 0) > 0
                    ? `${c.seatsLeft ?? c.seatsTotal}/${c.seatsTotal} seats`
                    : undefined
                }
                colorTone={COURSE_CARD_TONES[idx % COURSE_CARD_TONES.length]}
                lockBadge={
                  cPrice === 0
                    ? { label: "✓ Free Access", tone: "open" }
                    : cBatch
                      ? { label: `▶ ${c.batchName || "Batch"}`, tone: "batch" }
                      : { label: "🔒 Recorded Course", tone: "lock" }
                }
                footerAction={
                  <div className="crs-admin-card-actions">
                    {canUpdateCourses && (
                      <button
                        type="button"
                        className="crs-uni-edit-btn"
                        onClick={() => requestProtectedAction("edit", c)}
                      >
                        ✏️ Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className="crs-uni-manage-btn"
                      onClick={() => openBatchManager(c, "recording")}
                    >
                      {cBatch ? "⚙ Manage Batch" : "🎬 Manage Videos"}
                    </button>
                    {canUpdateCourses && (
                      <button
                        type="button"
                        className="crs-uni-edit-btn"
                        onClick={() => openBatchManager(c, "mentors")}
                      >
                        👨‍🏫 Mentors
                      </button>
                    )}
                    {canDeleteCourses && (
                      <button
                        type="button"
                        className="crs-uni-delete-btn"
                        onClick={() => requestProtectedAction("delete", c)}
                      >
                        🗑 Delete
                      </button>
                    )}
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminStudentOrdersPanel({ me }: { me?: User }) {
  const [tab, setTab] = useState<"purchases" | "orders">("purchases");
  const [purchases, reloadPurchases] = useLoad<Row[]>("/admin/course-purchases", []);
  const [allOrders, reloadOrders] = useLoad<Row[]>("/orders", []);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [busyId, setBusyId] = useState("");
  const [openOrderId, setOpenOrderId] = useState("");

  const studentOrders = allOrders.filter((o) => o.userRole === "student");
  const filteredPurchases =
    filter === "all" ? purchases : purchases.filter((p) => (p.status || "pending") === filter);
  const pendingPurchaseCount = purchases.filter((p) => p.status === "pending").length;
  const pendingOrderCount = studentOrders.filter((o) => o.status === "pending").length;

  const reviewPurchase = async (id: string, status: "approved" | "rejected") => {
    setBusyId(id);
    try {
      await api(`/admin/course-purchases/${id}/status`, "POST", { status });
      reloadPurchases();
      ok(status === "approved" ? "Course unlocked for student ✔" : "Purchase request rejected");
    } catch (e2) {
      err(e2);
    } finally {
      setBusyId("");
    }
  };

  const updateOrderStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      await api(`/orders/${id}`, "PUT", { status });
      reloadOrders();
      ok("Student order status updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>Student Orders &amp; Course Purchases</h2>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            Approve student course purchases and manage mentorship or service orders placed by students.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span className="pill s-pending">{pendingPurchaseCount} Pending Purchases</span>
          <span className="pill s-active">{pendingOrderCount} Pending Orders</span>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: 0 }}>
        <button type="button" className={tab === "purchases" ? "on" : ""} onClick={() => setTab("purchases")}>
          🎓 Course Purchases ({purchases.length})
        </button>
        <button type="button" className={tab === "orders" ? "on" : ""} onClick={() => setTab("orders")}>
          🛒 Service &amp; Mentorship Orders ({studentOrders.length})
        </button>
      </div>

      {tab === "purchases" && (
        <div className="card" style={{ display: "grid", gap: 14 }}>
          <div className="tabs" style={{ marginBottom: 0 }}>
            {(["all", "pending", "approved", "rejected"] as const).map((f) => (
              <button key={f} type="button" className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                {f === "all" ? `All (${purchases.length})` : `${f[0].toUpperCase()}${f.slice(1)}`}
              </button>
            ))}
          </div>

          <div className="tablewrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Fee</th>
                  <th>Payment &amp; TXN</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="muted">No course purchase requests matching this filter.</td>
                  </tr>
                ) : (
                  filteredPurchases.map((p) => (
                    <tr key={p.id}>
                      <td className="mono">{p.number}</td>
                      <td>
                        <strong>{p.userName}</strong>
                        <div className="small muted">{p.userEmail}</div>
                      </td>
                      <td>{p.courseTitle}</td>
                      <td className="num">{money(p.amount)}</td>
                      <td>
                        <strong>{p.paymentMethod}</strong> · <span className="mono">{p.transactionId}</span>
                        {p.senderPhone && <div className="small muted">{p.senderPhone}</div>}
                      </td>
                      <td><Pill value={p.status} /></td>
                      <td>
                        {p.status === "pending" ? (
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn sm"
                              disabled={busyId === p.id}
                              onClick={() => reviewPurchase(p.id, "approved")}
                            >
                              Approve &amp; Unlock
                            </button>
                            <button
                              type="button"
                              className="btn danger sm"
                              disabled={busyId === p.id}
                              onClick={() => reviewPurchase(p.id, "rejected")}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="small muted">
                            {p.reviewedBy ? `By ${p.reviewedBy}` : "Reviewed"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="card tablewrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Student</th>
                <th>Order Details</th>
                <th>Category</th>
                <th>Budget</th>
                <th>Date</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {studentOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted">No student mentorship or service orders placed yet.</td>
                </tr>
              ) : (
                studentOrders.map((o) => {
                  const msgCount = Array.isArray(o.messages) ? o.messages.length : 0;
                  return (
                    <tr key={o.id}>
                      <td className="mono">{o.number}</td>
                      <td><strong>{o.userName || "Student"}</strong></td>
                      <td>
                        <strong>{o.title}</strong>
                        {o.notes && <div className="small muted">{o.notes}</div>}
                      </td>
                      <td>{o.category}</td>
                      <td className="num">{o.budget ? money(o.budget) : "—"}</td>
                      <td className="small muted">{fmt(o.date)}</td>
                      <td>
                        <select
                          value={o.status || "pending"}
                          disabled={busyId === o.id}
                          onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => setOpenOrderId(o.id)}
                          style={{ whiteSpace: "nowrap" }}
                        >
                          📄 Details{msgCount > 0 ? ` (${msgCount}💬)` : ""}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {me && openOrderId && (() => {
        const target = studentOrders.find((o) => o.id === openOrderId);
        if (!target) return null;
        return (
          <OrderDetailsModal
            order={target}
            me={me}
            onClose={() => setOpenOrderId("")}
            onUpdated={() => reloadOrders()}
          />
        );
      })()}
    </div>
  );
}

export function AdminLeaderboardPanel() {
  const [leaderboard, reload] = useLoad<Row[]>("/admin/leaderboard", []);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"xp" | "streak">("xp");

  const sortedRows: Row[] =
    mode === "streak"
      ? [...leaderboard]
          .sort(
            (a, b) =>
              Number(b.currentStreak || 0) - Number(a.currentStreak || 0) ||
              Number(b.longestStreak || 0) - Number(a.longestStreak || 0) ||
              Number(b.xp || 0) - Number(a.xp || 0)
          )
          .map((r, i): Row => ({ ...r, displayRank: i + 1 }))
      : leaderboard.map((r, i): Row => ({ ...r, displayRank: Number(r.rank || i + 1) }));

  const filtered = sortedRows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${r.name || ""} ${r.track || ""}`.toLowerCase().includes(q);
  });

  const topXp = leaderboard[0] ? Number(leaderboard[0].xp || 0) : 0;
  const topStreak = leaderboard.reduce((max, r) => Math.max(max, Number(r.currentStreak || 0)), 0);
  const avgXp =
    leaderboard.length > 0
      ? Math.round(leaderboard.reduce((sum, r) => sum + Number(r.xp || 0), 0) / leaderboard.length)
      : 0;
  const totalLessons = leaderboard.reduce((sum, r) => sum + Number(r.completedLessons || 0), 0);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>{mode === "streak" ? "Daily Streak Leaderboard" : "Student Leaderboard"}</h2>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            Track student XP rankings, daily learning streaks, and lesson completions across the academy.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn sm ${mode === "xp" ? "" : "ghost"}`}
            onClick={() => setMode("xp")}
          >
            🏆 XP Ranking
          </button>
          <button
            type="button"
            className={`btn sm ${mode === "streak" ? "" : "ghost"}`}
            onClick={() => setMode("streak")}
          >
            🔥 Streak Leaderboard
          </button>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or track…"
            style={{ minWidth: 200 }}
          />
          <button type="button" className="btn ghost sm" onClick={reload}>
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <div className="kpi">
          <div className="kpi-t">Ranked Students</div>
          <div className="kpi-v" style={{ fontVariantNumeric: "tabular-nums" }}>{leaderboard.length}</div>
        </div>
        <div className="kpi">
          <div className="kpi-t">Top Student XP</div>
          <div className="kpi-v" style={{ fontVariantNumeric: "tabular-nums" }}>{topXp} XP</div>
        </div>
        <div className="kpi">
          <div className="kpi-t">Top Daily Streak</div>
          <div className="kpi-v" style={{ fontVariantNumeric: "tabular-nums" }}>🔥 {topStreak}d</div>
        </div>
        <div className="kpi">
          <div className="kpi-t">Average XP</div>
          <div className="kpi-v" style={{ fontVariantNumeric: "tabular-nums" }}>{avgXp} XP</div>
        </div>
        <div className="kpi">
          <div className="kpi-t">Lessons Completed</div>
          <div className="kpi-v" style={{ fontVariantNumeric: "tabular-nums" }}>{totalLessons}</div>
        </div>
      </div>

      <div className="card tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Student</th>
              <th>Track</th>
              <th style={{ textAlign: "right" }}>Daily Streak</th>
              <th style={{ textAlign: "right" }}>Completed Lessons</th>
              <th style={{ textAlign: "right" }}>Total XP</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">No leaderboard entries found.</td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id}>
                  <td style={{ fontVariantNumeric: "tabular-nums" }}>
                    <strong>
                      {row.displayRank === 1
                        ? "🥇 #1"
                        : row.displayRank === 2
                          ? "🥈 #2"
                          : row.displayRank === 3
                            ? "🥉 #3"
                            : `#${row.displayRank}`}
                    </strong>
                  </td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Avatar user={{ name: row.name, photo: row.photo }} size={34} />
                      <strong>{row.name}</strong>
                    </div>
                  </td>
                  <td>{row.track || "Web Engineering"}</td>
                  <td className="num" style={{ fontVariantNumeric: "tabular-nums" }}>
                    <strong>🔥 {Number(row.currentStreak || 0)}d</strong>{" "}
                    <span className="small muted">(Best {Number(row.longestStreak || 0)}d)</span>
                  </td>
                  <td className="num" style={{ fontVariantNumeric: "tabular-nums" }}>{row.completedLessons}</td>
                  <td className="num" style={{ fontVariantNumeric: "tabular-nums" }}><strong>{row.xp} XP</strong></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type AdminStudentRow = User & {
  enrolledCount?: number;
  completedLessons?: number;
  totalXp?: number;
  courseOrderCount?: number;
  serviceOrderCount?: number;
  suspendedReason?: string;
  suspendedAt?: string;
  suspendedBy?: string;
};

type AdminStudentDetailPayload = {
  user: AdminStudentRow;
  courseOrders: Row[];
  orders: Row[];
  enrolledCourses: {
    courseId: string;
    courseTitle: string;
    completedLessons: number;
    totalLessons: number;
    xp: number;
    updatedAt: string;
  }[];
};

export function AdminStudentsPanel() {
  const [students, reload] = useLoad<AdminStudentRow[]>("/admin/students", []);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "suspended" | "inactive">("all");
  const [selected, setSelected] = useState<AdminStudentRow | null>(null);
  const [detail, setDetail] = useState<AdminStudentDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalTab, setModalTab] = useState<"info" | "course-orders" | "orders" | "password" | "suspend">("info");
  const [busyId, setBusyId] = useState("");

  // Editable Info state
  const [infoForm, setInfoForm] = useState({
    name: "",
    email: "",
    phone: "",
    whatsapp: "",
    address: "",
    position: "",
    cvUrl: "",
    bio: "",
  });
  const [savingInfo, setSavingInfo] = useState(false);

  // Password Change state
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  // Suspend Reason state
  const [suspendReason, setSuspendReason] = useState("");

  const syncInfoForm = (u: AdminStudentRow) => {
    setInfoForm({
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      whatsapp: u.whatsapp || "",
      address: u.address || "",
      position: u.position || "",
      cvUrl: u.cvUrl || "",
      bio: u.bio || "",
    });
    setSuspendReason(u.suspendedReason || "");
  };

  const loadStudentDetails = async (studentId: string) => {
    setDetailLoading(true);
    try {
      const res = await api<AdminStudentDetailPayload>(`/admin/students/${studentId}/details`);
      setDetail(res);
      setSelected(res.user);
      syncInfoForm(res.user);
    } catch (e2) {
      err(e2);
    } finally {
      setDetailLoading(false);
    }
  };

  const openStudentModal = (student: AdminStudentRow, initialTab: typeof modalTab = "info") => {
    setSelected(student);
    setModalTab(initialTab);
    setNewPass("");
    setConfirmPass("");
    setShowPass(false);
    syncInfoForm(student);
    void loadStudentDetails(student.id);
  };

  useEffect(() => {
    if (!selected) return;
    const onKey = (ev: globalThis.KeyboardEvent) => {
      if (ev.key === "Escape") {
        setSelected(null);
        setDetail(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const setAccountStatus = async (student: AdminStudentRow, nextStatus: "active" | "suspended" | "inactive", reason?: string) => {
    setBusyId(student.id);
    try {
      const res = await api<{ ok: boolean; user: AdminStudentRow }>(`/admin/students/${student.id}/status`, "PUT", {
        status: nextStatus,
        reason: nextStatus === "suspended" ? (reason ?? suspendReason) : "",
      });
      await reload();
      if (selected?.id === student.id) {
        setSelected((prev) => (prev ? { ...prev, ...res.user } : null));
        setDetail((prev) => (prev ? { ...prev, user: { ...prev.user, ...res.user } } : null));
        setSuspendReason(res.user.suspendedReason || "");
      }
      ok(
        nextStatus === "suspended"
          ? "Student account suspended ✔"
          : nextStatus === "active"
            ? "Student account activated ✔"
            : "Student account marked inactive ✔"
      );
    } catch (e2) {
      err(e2);
    } finally {
      setBusyId("");
    }
  };

  const handleSaveInfo = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingInfo(true);
    try {
      const res = await api<{ ok: boolean; user: AdminStudentRow }>(`/admin/students/${selected.id}`, "PUT", infoForm);
      await reload();
      setSelected((prev) => (prev ? { ...prev, ...res.user } : null));
      setDetail((prev) => (prev ? { ...prev, user: { ...prev.user, ...res.user } } : null));
      ok("Student information updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingInfo(false);
    }
  };

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    let out = "";
    for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setNewPass(out);
    setConfirmPass(out);
    setShowPass(true);
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (newPass.length < 8) {
      err(new Error("Password must be at least 8 characters."));
      return;
    }
    if (newPass !== confirmPass) {
      err(new Error("Passwords do not match."));
      return;
    }
    setSavingPass(true);
    try {
      await api(`/admin/students/${selected.id}/password`, "PUT", { password: newPass });
      setNewPass("");
      setConfirmPass("");
      ok("Student password updated & active sessions signed out ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingPass(false);
    }
  };

  const reviewCourseOrder = async (purchaseId: string, status: "approved" | "rejected") => {
    if (!selected) return;
    setBusyId(purchaseId);
    try {
      await api(`/admin/course-purchases/${purchaseId}/status`, "POST", { status });
      await loadStudentDetails(selected.id);
      await reload();
      ok(status === "approved" ? "Course unlocked for student ✔" : "Course order rejected");
    } catch (e2) {
      err(e2);
    } finally {
      setBusyId("");
    }
  };

  const updateServiceOrderStatus = async (orderId: string, status: string) => {
    if (!selected) return;
    setBusyId(orderId);
    try {
      await api(`/orders/${orderId}`, "PUT", { status });
      await loadStudentDetails(selected.id);
      ok("Order status updated ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setBusyId("");
    }
  };

  const filtered = students.filter((s) => {
    const st = s.status || "active";
    if (filter !== "all" && st !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${s.name || ""} ${s.email || ""} ${s.phone || ""} ${s.position || ""} ${s.profileSlug || ""}`
      .toLowerCase()
      .includes(q);
  });

  const activeUser = detail?.user ?? selected;
  const courseOrders = detail?.courseOrders ?? [];
  const serviceOrders = detail?.orders ?? [];
  const enrolledCourses = detail?.enrolledCourses ?? [];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>Student Profiles ({students.length})</h2>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            Manage student info, passwords, course orders, service orders, and account suspensions.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone…"
            style={{ minWidth: 230 }}
          />
          <button type="button" className="btn ghost sm" onClick={reload}>
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: 0 }}>
        {(["all", "active", "suspended", "inactive"] as const).map((f) => (
          <button key={f} type="button" className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
            {f === "all"
              ? `All (${students.length})`
              : `${f[0].toUpperCase()}${f.slice(1)} (${students.filter((x) => (x.status || "active") === f).length})`}
          </button>
        ))}
      </div>

      <div className="card tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Student</th>
              <th>Contact</th>
              <th>Progress &amp; Orders</th>
              <th>Public Portfolio</th>
              <th>Account</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">No student profiles found matching your filter.</td>
              </tr>
            ) : (
              filtered.map((s) => {
                const slug = s.profileSlug || s.username || s.id;
                const pubSt = s.publicProfileStatus || "none";
                const st = s.status || "active";
                return (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Avatar user={s} size={36} />
                        <div>
                          <strong>{s.name}</strong>
                          <div className="small muted">{s.position || s.department || "Student"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="small">
                      <div>{s.email}</div>
                      <div className="muted">{s.phone || s.whatsapp || "—"}</div>
                    </td>
                    <td className="small" style={{ fontVariantNumeric: "tabular-nums" }}>
                      <strong>{s.totalXp ?? 0} XP</strong> · {s.enrolledCount ?? 0} courses · {s.completedLessons ?? 0} lessons
                      <div className="muted">
                        {s.courseOrderCount ?? 0} Course Orders · {s.serviceOrderCount ?? 0} Orders
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "grid", gap: 4, justifyItems: "start" }}>
                        <Pill value={pubSt} />
                        {pubSt === "approved" && (
                          <a
                            href={`#/profile/${encodeURIComponent(slug)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="small"
                          >
                            /profile/{slug} ↗
                          </a>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "grid", gap: 3, justifyItems: "start" }}>
                        <Pill value={st} />
                        {st === "suspended" && s.suspendedReason && (
                          <span className="small muted" title={s.suspendedReason} style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {s.suspendedReason}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button type="button" className="btn ghost sm" onClick={() => openStudentModal(s, "info")}>
                          Manage Profile
                        </button>
                        {st === "suspended" ? (
                          <button
                            type="button"
                            className="btn sm"
                            disabled={busyId === s.id}
                            onClick={() => setAccountStatus(s, "active")}
                          >
                            Unsuspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn danger sm"
                            disabled={busyId === s.id}
                            onClick={() => openStudentModal(s, "suspend")}
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {selected && activeUser && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-detail-title"
          onClick={() => {
            setSelected(null);
            setDetail(null);
          }}
        >
          <div
            className="modal-card stu-adm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="stu-adm-head">
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                <Avatar user={activeUser} size={54} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h3 id="student-detail-title" style={{ margin: 0 }}>{activeUser.name}</h3>
                    <Pill value={activeUser.status || "active"} />
                  </div>
                  <div className="small muted" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {activeUser.email} · {activeUser.totalXp ?? 0} XP · Joined {activeUser.joined || "—"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  setSelected(null);
                  setDetail(null);
                }}
              >
                ✕ Close
              </button>
            </div>

            {/* 5 Clean Tabs: Info · Course Orders · Orders · Password · Suspend */}
            <div className="tabs stu-adm-tabs" style={{ marginBottom: 0 }}>
              <button type="button" className={modalTab === "info" ? "on" : ""} onClick={() => setModalTab("info")}>
                Info
              </button>
              <button type="button" className={modalTab === "course-orders" ? "on" : ""} onClick={() => setModalTab("course-orders")}>
                Course Orders ({courseOrders.length})
              </button>
              <button type="button" className={modalTab === "orders" ? "on" : ""} onClick={() => setModalTab("orders")}>
                Orders ({serviceOrders.length})
              </button>
              <button type="button" className={modalTab === "password" ? "on" : ""} onClick={() => setModalTab("password")}>
                Password Change
              </button>
              <button type="button" className={modalTab === "suspend" ? "on" : ""} onClick={() => setModalTab("suspend")}>
                Suspend / Status
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="stu-adm-body">
              {detailLoading && !detail && (
                <div className="muted small">Loading student records…</div>
              )}

              {/* TAB 1: INFO */}
              {modalTab === "info" && (
                <div className="stu-adm-section">
                  <form className="fgrid" onSubmit={handleSaveInfo}>
                    <div className="field">
                      <label>Full Name *</label>
                      <input
                        value={infoForm.name}
                        onChange={(e) => setInfoForm((p) => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Email Address *</label>
                      <input
                        type="email"
                        value={infoForm.email}
                        onChange={(e) => setInfoForm((p) => ({ ...p, email: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Phone</label>
                      <input
                        value={infoForm.phone}
                        onChange={(e) => setInfoForm((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="01XXXXXXXXX"
                      />
                    </div>
                    <div className="field">
                      <label>WhatsApp</label>
                      <input
                        value={infoForm.whatsapp}
                        onChange={(e) => setInfoForm((p) => ({ ...p, whatsapp: e.target.value }))}
                        placeholder="WhatsApp number"
                      />
                    </div>
                    <div className="field">
                      <label>Headline / Role</label>
                      <input
                        value={infoForm.position}
                        onChange={(e) => setInfoForm((p) => ({ ...p, position: e.target.value }))}
                        placeholder="Student / Frontend Learner"
                      />
                    </div>
                    <div className="field">
                      <label>Address / City</label>
                      <input
                        value={infoForm.address}
                        onChange={(e) => setInfoForm((p) => ({ ...p, address: e.target.value }))}
                        placeholder="Dhaka, Bangladesh"
                      />
                    </div>
                    <div className="field full">
                      <label>CV / Resume URL</label>
                      <input
                        type="url"
                        value={infoForm.cvUrl}
                        onChange={(e) => setInfoForm((p) => ({ ...p, cvUrl: e.target.value }))}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="field full">
                      <label>Bio</label>
                      <textarea
                        rows={3}
                        maxLength={1500}
                        value={infoForm.bio}
                        onChange={(e) => setInfoForm((p) => ({ ...p, bio: e.target.value }))}
                      />
                    </div>
                    <div className="full" style={{ display: "flex", justifyContent: "flex-end" }}>
                      <button type="submit" className="btn sm" disabled={savingInfo}>
                        {savingInfo ? "Saving…" : "Save Student Info"}
                      </button>
                    </div>
                  </form>

                  <div className="grid-2" style={{ gap: 12 }}>
                    <div className="card" style={{ padding: 14 }}>
                      <div className="small muted">Learning Progress</div>
                      <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                        {activeUser.totalXp ?? 0} XP · {activeUser.enrolledCount ?? 0} Courses · {activeUser.completedLessons ?? 0} Lessons
                      </strong>
                      {enrolledCourses.length > 0 && (
                        <div style={{ display: "grid", gap: 4, marginTop: 8 }}>
                          {enrolledCourses.map((c) => (
                            <div key={c.courseId} className="small muted" style={{ fontVariantNumeric: "tabular-nums" }}>
                              {c.courseTitle} — {c.completedLessons}/{c.totalLessons} lessons · {c.xp} XP
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="card" style={{ padding: 14 }}>
                      <div className="small muted">Portfolio &amp; Links</div>
                      <div className="small" style={{ marginTop: 4 }}>
                        {(activeUser.projects ?? []).length} Projects · {(activeUser.experiences ?? []).length} Experience · {(activeUser.education ?? []).length} Education · {(activeUser.certificates ?? []).length} Certificates
                      </div>
                      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
                        {safeHref(activeUser.cvUrl) && (
                          <a href={safeHref(activeUser.cvUrl)} target="_blank" rel="noopener noreferrer" className="small">
                            View CV ↗
                          </a>
                        )}
                        {activeUser.publicProfileStatus === "approved" && (
                          <a
                            href={`#/profile/${encodeURIComponent(activeUser.profileSlug || activeUser.username || activeUser.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="small"
                          >
                            Public Portfolio ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {Array.isArray(activeUser.loginHistory) && activeUser.loginHistory.length > 0 && (
                    <div className="card" style={{ padding: 14 }}>
                      <div className="small muted" style={{ marginBottom: 6 }}>Recent Sign-Ins</div>
                      <div style={{ display: "grid", gap: 4 }}>
                        {activeUser.loginHistory.slice(0, 5).map((lh: Row, idx: number) => (
                          <div key={idx} className="small muted" style={{ fontVariantNumeric: "tabular-nums" }}>
                            {fmt(lh.date)} · IP: {lh.ip || "—"} · {lh.device || "Browser"}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: COURSE ORDERS */}
              {modalTab === "course-orders" && (
                <div className="stu-adm-section">
                  <div className="tablewrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Course</th>
                          <th>Fee</th>
                          <th>Payment &amp; TXN</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courseOrders.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="muted">This student has not placed any course orders yet.</td>
                          </tr>
                        ) : (
                          courseOrders.map((p) => (
                            <tr key={p.id}>
                              <td className="mono">{p.number}</td>
                              <td><strong>{p.courseTitle}</strong></td>
                              <td className="num">{money(p.amount)}</td>
                              <td className="small">
                                <strong>{p.paymentMethod}</strong> · <span className="mono">{p.transactionId}</span>
                                {p.senderPhone && <div className="muted">{p.senderPhone}</div>}
                              </td>
                              <td className="small muted">{fmt(p.date)}</td>
                              <td><Pill value={p.status || "pending"} /></td>
                              <td>
                                {p.status === "pending" ? (
                                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                    <button
                                      type="button"
                                      className="btn sm"
                                      disabled={busyId === p.id}
                                      onClick={() => reviewCourseOrder(p.id, "approved")}
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      className="btn danger sm"
                                      disabled={busyId === p.id}
                                      onClick={() => reviewCourseOrder(p.id, "rejected")}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="small muted">
                                    {p.reviewedBy ? `By ${p.reviewedBy}` : "Reviewed"}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: NON-COURSE ORDERS (FROM ORDER PANEL) */}
              {modalTab === "orders" && (
                <div className="stu-adm-section">
                  <div className="small muted">
                    Non-course orders placed by this student from the Order panel (services, mentorship, custom builds).
                  </div>
                  <div className="tablewrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Order #</th>
                          <th>Order Details</th>
                          <th>Category</th>
                          <th>Budget</th>
                          <th>Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {serviceOrders.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="muted">No non-course orders placed from the Order panel yet.</td>
                          </tr>
                        ) : (
                          serviceOrders.map((o) => (
                            <tr key={o.id}>
                              <td className="mono">{o.number}</td>
                              <td>
                                <strong>{o.title}</strong>
                                {o.notes && <div className="small muted">{o.notes}</div>}
                              </td>
                              <td>{o.category || "—"}</td>
                              <td className="num">{o.budget ? money(o.budget) : "—"}</td>
                              <td className="small muted">{fmt(o.date)}</td>
                              <td>
                                <select
                                  value={o.status || "pending"}
                                  disabled={busyId === o.id}
                                  onChange={(e) => updateServiceOrderStatus(o.id, e.target.value)}
                                >
                                  <option value="pending">Pending</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="completed">Completed</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: PASSWORD CHANGE */}
              {modalTab === "password" && (
                <form className="stu-adm-section" onSubmit={handleChangePassword}>
                  <div className="card" style={{ padding: 18, display: "grid", gap: 14 }}>
                    <div>
                      <h4 style={{ margin: "0 0 4px" }}>Change Student Password</h4>
                      <p className="small muted" style={{ margin: 0 }}>
                        Set a new login password for <strong>{activeUser.name}</strong> ({activeUser.email}). Existing sessions will be signed out automatically.
                      </p>
                    </div>
                    <div className="fgrid">
                      <div className="field">
                        <label>New Password (min 8 characters) *</label>
                        <input
                          type={showPass ? "text" : "password"}
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          placeholder="Enter new password"
                          minLength={8}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>Confirm New Password *</label>
                        <input
                          type={showPass ? "text" : "password"}
                          value={confirmPass}
                          onChange={(e) => setConfirmPass(e.target.value)}
                          placeholder="Re-enter new password"
                          minLength={8}
                          required
                        />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button type="button" className="btn ghost sm" onClick={() => setShowPass((v) => !v)}>
                          {showPass ? "Hide Password" : "Show Password"}
                        </button>
                        <button type="button" className="btn ghost sm" onClick={generatePassword}>
                          Generate Strong Password
                        </button>
                      </div>
                      <button type="submit" className="btn sm" disabled={savingPass}>
                        {savingPass ? "Updating…" : "Update Password"}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* TAB 5: SUSPEND & ACCOUNT STATUS */}
              {modalTab === "suspend" && (
                <div className="stu-adm-section">
                  <div className="card stu-adm-suspend-box">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <div>
                        <div className="small muted">Current Account Status</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                          <Pill value={activeUser.status || "active"} />
                          {activeUser.status === "suspended" && activeUser.suspendedAt && (
                            <span className="small muted">
                              Since {fmt(activeUser.suspendedAt)}{activeUser.suspendedBy ? ` by ${activeUser.suspendedBy}` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                      {activeUser.status !== "active" && (
                        <button
                          type="button"
                          className="btn sm"
                          disabled={busyId === activeUser.id}
                          onClick={() => setAccountStatus(activeUser, "active")}
                        >
                          Reactivate / Unsuspend Account
                        </button>
                      )}
                    </div>

                    <div className="field" style={{ marginTop: 6 }}>
                      <label>Suspension Reason (shown to student if they try to sign in)</label>
                      <textarea
                        rows={3}
                        maxLength={300}
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        placeholder="e.g., Terms violation, payment issue, or temporary review hold…"
                      />
                    </div>

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      {activeUser.status !== "inactive" && (
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled={busyId === activeUser.id}
                          onClick={() => setAccountStatus(activeUser, "inactive")}
                        >
                          Mark Inactive
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn danger sm"
                        disabled={busyId === activeUser.id}
                        onClick={() => setAccountStatus(activeUser, "suspended", suspendReason)}
                      >
                        {activeUser.status === "suspended" ? "Update Suspension Reason" : "Suspend Student Account"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminPublicProfilesPanel({ onReviewed }: { onReviewed?: () => void }) {
  const [list, reload] = useLoad<User[]>("/admin/public-profiles", []);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");

  const review = async (id: string, status: "approved" | "rejected") => {
    setBusyId(id);
    try {
      await api(`/admin/public-profiles/${id}/status`, "POST", {
        status,
        adminNote: notes[id] ?? "",
      });
      reload();
      onReviewed?.();
      ok(status === "approved" ? "Public profile approved & published ✔" : "Public profile request rejected");
    } catch (e2) {
      err(e2);
    } finally {
      setBusyId("");
    }
  };

  const pendingCount = list.filter((u) => u.publicProfileStatus === "pending").length;
  const approvedCount = list.filter((u) => u.publicProfileStatus === "approved").length;
  const filtered =
    filter === "all" ? list : list.filter((u) => (u.publicProfileStatus || "none") === filter);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>Student Public Profile Requests</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Review student portfolio applications. Public profiles appear online only after approval.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span className="pill s-pending">{pendingCount} Pending</span>
          <span className="pill s-active">{approvedCount} Approved</span>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: 0 }}>
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <button key={f} type="button" className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
            {f === "all" ? `All (${list.length})` : `${f[0].toUpperCase()}${f.slice(1)}`}
          </button>
        ))}
      </div>

      <div className="card tablewrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Student</th>
              <th>Position &amp; Slug</th>
              <th>Portfolio Content</th>
              <th>Status</th>
              <th>Feedback Note</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted">No public profile requests matching this filter.</td>
              </tr>
            ) : (
              filtered.map((u) => {
                const st = u.publicProfileStatus || "none";
                const slug = u.profileSlug || u.username || u.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Avatar user={u} size={36} />
                        <div>
                          <strong>{u.name}</strong>
                          <div className="small muted">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div><strong>{u.position || "Developer"}</strong></div>
                      <div className="small mono muted">/profile/{slug}</div>
                    </td>
                    <td className="small">
                      {(u.skills ?? []).length} skills · {(u.projects ?? []).length} projects · {(u.experiences ?? []).length} exp · {(u.certificates ?? []).length} certs
                    </td>
                    <td>
                      <Pill value={st} />
                    </td>
                    <td>
                      <input
                        value={notes[u.id] ?? u.publicProfileNote ?? ""}
                        onChange={(e) => setNotes((p) => ({ ...p, [u.id]: e.target.value }))}
                        placeholder="Optional note…"
                        style={{ minWidth: 160 }}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <a
                          href={`#/profile/${encodeURIComponent(slug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn ghost sm"
                        >
                          Preview ↗
                        </a>
                        {st !== "approved" && (
                          <button
                            type="button"
                            className="btn sm"
                            disabled={busyId === u.id}
                            onClick={() => review(u.id, "approved")}
                          >
                            Approve
                          </button>
                        )}
                        {st !== "rejected" && (
                          <button
                            type="button"
                            className="btn danger sm"
                            disabled={busyId === u.id}
                            onClick={() => review(u.id, "rejected")}
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}


