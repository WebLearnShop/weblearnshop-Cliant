import { FormEvent, useEffect, useState } from "react";
import { api, Row, safeHref, User } from "./api";
import { err, fmt, money, ok, Pill } from "./pages";

export const WEBSITE_TYPES = [
  "Business / Corporate Website",
  "E-commerce / Online Store",
  "Portfolio / Personal Brand",
  "LMS / Online Course Website",
  "Blog / News / Magazine",
  "SaaS / Custom Web Application",
  "Booking / Appointment Website",
  "Landing Page / Sales Funnel",
  "Restaurant / Real Estate / Directory",
  "Custom Website / Other",
];

export const WEBSITE_PAGES = [
  "Home",
  "About Us",
  "Services / Products",
  "Portfolio / Gallery",
  "Pricing",
  "Blog / Articles",
  "Contact & Map",
  "FAQ",
  "Testimonials / Reviews",
  "User Login / Dashboard",
  "Admin Panel",
  "Terms & Privacy Policy",
];

export const WEBSITE_FEATURES = [
  "Mobile Responsive Design",
  "Payment Gateway (bKash / Nagad / SSLCommerz / Stripe)",
  "Admin Panel / CMS (Easy Edit)",
  "SEO & Fast Speed Optimization",
  "WhatsApp / Live Chat Button",
  "Contact & Lead Capture Form",
  "Multi-language (Bangla & English)",
  "Dark / Light Mode",
  "Booking / Appointment Calendar",
  "Order & Invoice Management",
  "Facebook Pixel & Google Analytics",
  "Email / SMS Notifications",
  "Blog / Content Publishing",
  "Custom API / Third-Party Integration",
];

export const DOMAIN_OPTIONS = [
  "Need New Domain (Please Register)",
  "Already Have a Domain",
  "Need Suggestion / Not Sure",
];

export const HOSTING_OPTIONS = [
  "Need Hosting & Setup",
  "Already Have Hosting (cPanel / VPS / Cloud)",
  "Need Advice / Not Sure",
];

export const DESIGN_STYLES = [
  "Modern & Clean Minimal",
  "Corporate & Professional",
  "Bold, Creative & Animated",
  "Dark Luxury / Tech",
  "Vibrant & Friendly",
  "Match My Reference Links",
];

export const CONTENT_READY_OPTIONS = [
  "Logo & Text/Images Ready",
  "Have Logo Only (Need Content Help)",
  "Need Both Logo & Content Creation",
];

export const ORDER_STAGES = [
  "Order Received",
  "Requirement Review",
  "UI/UX Design",
  "Development",
  "Testing & QA",
  "Ready for Client Review",
  "Delivered & Live",
];

type ExtraLink = { id: string; label: string; url: string };

function formatChatTime(iso: unknown): string {
  const s = String(iso || "").trim();
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderTextWithSafeLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s<>"']+)/gi);
  return parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part)) {
      const cleaned = part.replace(/[),.;!?]+$/, "");
      const trailing = part.slice(cleaned.length);
      const href = safeHref(cleaned);
      if (href) {
        return (
          <span key={idx}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#7dd3fc", textDecoration: "underline", wordBreak: "break-all" }}
            >
              {cleaned} ↗
            </a>
            {trailing}
          </span>
        );
      }
    }
    return <span key={idx}>{part}</span>;
  });
}

export function OrderDetailsModal({
  order: initialOrder,
  me,
  onClose,
  onUpdated,
}: {
  order: Row;
  me: User;
  onClose: () => void;
  onUpdated: (updated: Row) => void;
}) {
  const isStaff = me.role !== "client" && me.role !== "student";
  const [order, setOrder] = useState<Row>(initialOrder);
  const [tab, setTab] = useState<"brief" | "delivery" | "chat">("brief");

  // Admin Delivery / Links / Description state
  const [status, setStatus] = useState(String(initialOrder.status || "pending"));
  const [stage, setStage] = useState(String(initialOrder.stage || "Order Received"));
  const [progress, setProgress] = useState(Number(initialOrder.progress || 0));
  const [deliveryDate, setDeliveryDate] = useState(String(initialOrder.deliveryDate || ""));
  const [adminDescription, setAdminDescription] = useState(String(initialOrder.adminDescription || ""));
  const [liveUrl, setLiveUrl] = useState(String(initialOrder.liveUrl || ""));
  const [previewUrl, setPreviewUrl] = useState(String(initialOrder.previewUrl || ""));
  const [figmaUrl, setFigmaUrl] = useState(String(initialOrder.figmaUrl || ""));
  const [adminPanelUrl, setAdminPanelUrl] = useState(String(initialOrder.adminPanelUrl || ""));
  const [repoUrl, setRepoUrl] = useState(String(initialOrder.repoUrl || ""));
  const [extraLinks, setExtraLinks] = useState<ExtraLink[]>(
    Array.isArray(initialOrder.extraLinks) ? initialOrder.extraLinks : []
  );
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [savingDelivery, setSavingDelivery] = useState(false);

  // Order Chat state
  const [chatText, setChatText] = useState("");
  const [chatLinkLabel, setChatLinkLabel] = useState("");
  const [chatLinkUrl, setChatLinkUrl] = useState("");
  const [showLinkAttach, setShowLinkAttach] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);

  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder.id]);

  // Live refresh while modal is open (picks up new chat messages & admin updates)
  useEffect(() => {
    let active = true;
    const fetchFresh = () => {
      api<Row>(`/orders/${initialOrder.id}`)
        .then((fresh) => {
          if (!active) return;
          setOrder(fresh);
          if (!isStaff) {
            setStatus(String(fresh.status || "pending"));
            setStage(String(fresh.stage || "Order Received"));
            setProgress(Number(fresh.progress || 0));
            setDeliveryDate(String(fresh.deliveryDate || ""));
            setAdminDescription(String(fresh.adminDescription || ""));
            setLiveUrl(String(fresh.liveUrl || ""));
            setPreviewUrl(String(fresh.previewUrl || ""));
            setFigmaUrl(String(fresh.figmaUrl || ""));
            setAdminPanelUrl(String(fresh.adminPanelUrl || ""));
            setRepoUrl(String(fresh.repoUrl || ""));
            setExtraLinks(Array.isArray(fresh.extraLinks) ? fresh.extraLinks : []);
          }
        })
        .catch(() => {});
    };
    fetchFresh();
    const id = window.setInterval(fetchFresh, 6000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [initialOrder.id, isStaff]);

  const addExtraLink = () => {
    const label = newLinkLabel.trim();
    const rawUrl = newLinkUrl.trim();
    if (!label || !rawUrl) {
      err("Please enter both link label and URL.");
      return;
    }
    const candidate = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const safe = safeHref(candidate);
    if (!safe) {
      err("Please enter a valid http:// or https:// URL.");
      return;
    }
    setExtraLinks((prev) => [...prev, { id: `lnk_${Date.now()}`, label, url: safe }]);
    setNewLinkLabel("");
    setNewLinkUrl("");
  };

  const removeExtraLink = (id: string) => {
    setExtraLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const saveDelivery = async (e: FormEvent) => {
    e.preventDefault();
    setSavingDelivery(true);
    try {
      const updated = await api<Row>(`/orders/${order.id}`, "PUT", {
        status,
        stage,
        progress: Number(progress),
        deliveryDate,
        adminDescription,
        liveUrl,
        previewUrl,
        figmaUrl,
        adminPanelUrl,
        repoUrl,
        extraLinks,
      });
      setOrder(updated);
      onUpdated(updated);
      ok("Project details, links & description saved ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSavingDelivery(false);
    }
  };

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() && !chatLinkUrl.trim()) {
      err("Please write a message or attach a link.");
      return;
    }
    setSendingChat(true);
    try {
      const res = await api<{ ok: boolean; order: Row }>(`/orders/${order.id}/messages`, "POST", {
        text: chatText.trim(),
        linkLabel: chatLinkLabel.trim(),
        linkUrl: chatLinkUrl.trim(),
      });
      setChatText("");
      setChatLinkLabel("");
      setChatLinkUrl("");
      setShowLinkAttach(false);
      if (res.order) {
        setOrder(res.order);
        onUpdated(res.order);
      }
      ok("Message sent ✔");
    } catch (e2) {
      err(e2);
    } finally {
      setSendingChat(false);
    }
  };

  const pages: string[] = Array.isArray(order.pages) ? order.pages : [];
  const features: string[] = Array.isArray(order.features) ? order.features : [];
  const refLinks: string[] = Array.isArray(order.referenceLinks) ? order.referenceLinks : [];
  const messages: Row[] = Array.isArray(order.messages) ? order.messages : [];
  const savedLinks: { label: string; url: string; icon: string }[] = [
    { label: "Live Website", url: String(order.liveUrl || ""), icon: "🌐" },
    { label: "Staging / Preview Link", url: String(order.previewUrl || ""), icon: "👀" },
    { label: "UI/UX Design / Figma", url: String(order.figmaUrl || ""), icon: "🎨" },
    { label: "Admin Panel / Demo", url: String(order.adminPanelUrl || ""), icon: "🔐" },
    { label: "Source / Drive Delivery", url: String(order.repoUrl || ""), icon: "📦" },
    ...(Array.isArray(order.extraLinks)
      ? order.extraLinks.map((l: Row) => ({
          label: String(l.label || "Link"),
          url: String(l.url || ""),
          icon: "🔗",
        }))
      : []),
  ].filter((x) => Boolean(safeHref(x.url)));

  const pct = Math.max(0, Math.min(100, Number(order.progress || 0)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.number} Details`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "rgba(2, 6, 23, 0.78)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: 960,
          maxHeight: "90vh",
          overflowY: "auto",
          display: "grid",
          gap: 16,
          padding: 22,
          border: "1px solid var(--line)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
            borderBottom: "1px solid var(--line)",
            paddingBottom: 14,
          }}
        >
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="mono" style={{ fontSize: "0.82rem", color: "var(--ac)", fontWeight: 700 }}>
                {order.number}
              </span>
              <Pill value={order.status || "pending"} />
              <span className="pill s-active" style={{ fontSize: "0.72rem" }}>
                {order.stage || "Order Received"} · {pct}%
              </span>
              {order.projectId && (
                <span className="pill s-in_progress" style={{ fontSize: "0.72rem" }}>
                  📁 Synced with My Projects
                </span>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: "1.3rem" }}>{order.title}</h2>
            <div className="muted small" style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <span>
                👤 <strong>{order.userName}</strong> ({order.userRole === "student" ? "Student" : "Client"})
              </span>
              {order.userEmail && <span>✉️ {order.userEmail}</span>}
              {order.userPhone && <span>📞 {order.userPhone}</span>}
              <span>📅 Ordered: {fmt(order.date)}</span>
              {order.deliveryDate && <span>🎯 Delivery: {fmt(order.deliveryDate)}</span>}
            </div>
          </div>

          <button type="button" className="btn ghost sm" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        {/* Progress Bar */}
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem" }}>
            <span className="muted">
              Current Stage: <strong style={{ color: "var(--text)" }}>{order.stage || "Order Received"}</strong>
            </span>
            <strong className="num">{pct}% Complete</strong>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: "var(--bg2)", border: "1px solid var(--line)", overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "var(--grad)", transition: "width 0.3s ease" }} />
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button type="button" className={tab === "brief" ? "on" : ""} onClick={() => setTab("brief")}>
            📋 Project Brief &amp; Info
          </button>
          <button type="button" className={tab === "delivery" ? "on" : ""} onClick={() => setTab("delivery")}>
            🔗 Website Links &amp; Description ({savedLinks.length})
          </button>
          <button type="button" className={tab === "chat" ? "on" : ""} onClick={() => setTab("chat")}>
            💬 Order Chat &amp; Links ({messages.length})
          </button>
        </div>

        {/* TAB 1: COMPLETE PROJECT BRIEF */}
        {tab === "brief" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 10,
              }}
            >
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                <div className="muted small">Package / Category</div>
                <strong>{order.category || "—"}</strong>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                <div className="muted small">Website / Project Type</div>
                <strong>{order.websiteType || "—"}</strong>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                <div className="muted small">Budget</div>
                <strong className="num">{order.budget ? money(order.budget) : "—"}</strong>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                <div className="muted small">Timeline / Launch Date</div>
                <strong>
                  {order.timeline || "—"}
                  {order.launchDate ? ` (${fmt(order.launchDate)})` : ""}
                </strong>
              </div>
              {order.businessName && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Business / Brand Name</div>
                  <strong>{order.businessName}</strong>
                  {order.businessTagline && <div className="muted small">{order.businessTagline}</div>}
                </div>
              )}
              {order.pageCount && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Estimated Pages</div>
                  <strong>{order.pageCount}</strong>
                </div>
              )}
              {(order.domainStatus || order.existingDomain) && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Domain</div>
                  <strong>{order.domainStatus || "Provided"}</strong>
                  {order.existingDomain && (
                    <div className="small" style={{ marginTop: 2 }}>
                      {safeHref(order.existingDomain) ? (
                        <a
                          href={safeHref(order.existingDomain)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--ac)" }}
                        >
                          {order.existingDomain} ↗
                        </a>
                      ) : (
                        <span>{order.existingDomain}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
              {order.hostingStatus && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Hosting</div>
                  <strong>{order.hostingStatus}</strong>
                </div>
              )}
              {(order.designStyle || order.brandColors) && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Design Style &amp; Colors</div>
                  <strong>{order.designStyle || "—"}</strong>
                  {order.brandColors && <div className="muted small">Colors: {order.brandColors}</div>}
                </div>
              )}
              {order.contentReady && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Logo &amp; Content Readiness</div>
                  <strong>{order.contentReady}</strong>
                </div>
              )}
              {order.targetAudience && (
                <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div className="muted small">Target Audience / Goal</div>
                  <strong>{order.targetAudience}</strong>
                </div>
              )}
            </div>

            {pages.length > 0 && (
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)", display: "grid", gap: 8 }}>
                <strong className="small">📄 Required Pages ({pages.length})</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {pages.map((pg) => (
                    <span key={pg} className="pill s-active" style={{ fontSize: "0.75rem" }}>
                      {pg}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {features.length > 0 && (
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)", display: "grid", gap: 8 }}>
                <strong className="small">⚡ Requested Features ({features.length})</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {features.map((ft) => (
                    <span key={ft} className="pill s-in_progress" style={{ fontSize: "0.75rem" }}>
                      ✓ {ft}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(refLinks.length > 0 || safeHref(order.assetsLink)) && (
              <div style={{ padding: 12, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)", display: "grid", gap: 8 }}>
                <strong className="small">🔗 Client Reference &amp; Asset Links</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {refLinks.map((url, idx) => {
                    const href = safeHref(url);
                    if (!href) return null;
                    return (
                      <a
                        key={`${url}_${idx}`}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn ghost sm"
                        style={{ textDecoration: "none" }}
                      >
                        🌐 Reference #{idx + 1} ↗
                      </a>
                    );
                  })}
                  {safeHref(order.assetsLink) && (
                    <a
                      href={safeHref(order.assetsLink)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn sm"
                      style={{ textDecoration: "none" }}
                    >
                      📁 Brand Logo / Drive Assets ↗
                    </a>
                  )}
                </div>
              </div>
            )}

            <div style={{ padding: 14, borderRadius: 10, background: "var(--bg2)", border: "1px solid var(--line)", display: "grid", gap: 6 }}>
              <strong className="small">📝 Detailed Requirements &amp; Client Notes</strong>
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, fontSize: "0.9rem" }}>
                {order.notes ? renderTextWithSafeLinks(String(order.notes)) : <span className="muted">No extra notes provided.</span>}
              </div>
            </div>

            {(order.adminDescription || savedLinks.length > 0) && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  background: "rgba(16, 185, 129, 0.08)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <strong>🚀 Latest Admin Delivery &amp; Project Links</strong>
                  <button type="button" className="btn ghost sm" onClick={() => setTab("delivery")}>
                    View / Manage Links →
                  </button>
                </div>
                {order.adminDescription && (
                  <div style={{ whiteSpace: "pre-wrap", fontSize: "0.88rem", lineHeight: 1.55 }}>
                    {renderTextWithSafeLinks(String(order.adminDescription))}
                  </div>
                )}
                {savedLinks.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {savedLinks.map((lnk, i) => (
                      <a
                        key={`${lnk.label}_${i}`}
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
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WEBSITE LINKS, DELIVERY & DESCRIPTION */}
        {tab === "delivery" && (
          <div style={{ display: "grid", gap: 16 }}>
            {/* Viewable Links & Description Card (shown for both Client and Admin preview) */}
            <div style={{ padding: 14, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--line)", display: "grid", gap: 12 }}>
              <h4 style={{ margin: 0 }}>🔗 Shared Project &amp; Website Links</h4>
              {savedLinks.length === 0 ? (
                <p className="muted small" style={{ margin: 0 }}>
                  {isStaff
                    ? "No website, preview, or Figma links added yet. Add them below so the client can open them anytime."
                    : "Your team hasn't shared live or preview links yet. Once added, all website, preview, Figma, and delivery links will appear here."}
                </p>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                  {savedLinks.map((lnk, idx) => (
                    <a
                      key={`${lnk.label}_${idx}`}
                      href={safeHref(lnk.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "grid",
                        gap: 3,
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "var(--card)",
                        border: "1px solid var(--line)",
                        textDecoration: "none",
                        color: "var(--text)",
                      }}
                    >
                      <strong style={{ fontSize: "0.86rem" }}>
                        {lnk.icon} {lnk.label} ↗
                      </strong>
                      <span className="small" style={{ color: "var(--ac)", wordBreak: "break-all" }}>
                        {lnk.url}
                      </span>
                    </a>
                  ))}
                </div>
              )}

              <div style={{ borderTop: "1px solid var(--line)", paddingTop: 10, display: "grid", gap: 6 }}>
                <strong className="small">📄 Project Description &amp; Admin Notes</strong>
                <div style={{ whiteSpace: "pre-wrap", fontSize: "0.9rem", lineHeight: 1.6 }}>
                  {order.adminDescription ? (
                    renderTextWithSafeLinks(String(order.adminDescription))
                  ) : (
                    <span className="muted small">
                      {isStaff
                        ? "Add a detailed project update, setup guide, credentials note, or handover description below."
                        : "No delivery description added by the team yet."}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Admin Editor Form */}
            {isStaff && (
              <form
                onSubmit={saveDelivery}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: "var(--bg2)",
                  border: "1px solid var(--line)",
                  display: "grid",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <h4 style={{ margin: 0 }}>🛠️ Update Project Progress, Links &amp; Description</h4>
                  <span className="muted small">Automatically syncs with Client&apos;s My Projects</span>
                </div>

                <div className="fgrid">
                  <div className="field">
                    <label>Order Status</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value)}>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="rejected">Rejected</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="field">
                    <label>Current Project Stage</label>
                    <select value={stage} onChange={(e) => setStage(e.target.value)}>
                      {ORDER_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label>Progress ({progress}%)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={progress}
                        onChange={(e) => setProgress(Number(e.target.value))}
                        style={{ flex: 1 }}
                      />
                      <strong className="num" style={{ minWidth: 42 }}>
                        {progress}%
                      </strong>
                    </div>
                  </div>

                  <div className="field">
                    <label>Target Delivery Date</label>
                    <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
                  </div>

                  <div className="field">
                    <label>🌐 Live Website URL</label>
                    <input
                      type="url"
                      value={liveUrl}
                      onChange={(e) => setLiveUrl(e.target.value)}
                      placeholder="https://clientdomain.com"
                    />
                  </div>

                  <div className="field">
                    <label>👀 Staging / Preview URL</label>
                    <input
                      type="url"
                      value={previewUrl}
                      onChange={(e) => setPreviewUrl(e.target.value)}
                      placeholder="https://preview.example.com"
                    />
                  </div>

                  <div className="field">
                    <label>🎨 Figma / UI Design URL</label>
                    <input
                      type="url"
                      value={figmaUrl}
                      onChange={(e) => setFigmaUrl(e.target.value)}
                      placeholder="https://figma.com/file/..."
                    />
                  </div>

                  <div className="field">
                    <label>🔐 Admin Panel / Demo URL</label>
                    <input
                      type="url"
                      value={adminPanelUrl}
                      onChange={(e) => setAdminPanelUrl(e.target.value)}
                      placeholder="https://clientdomain.com/admin"
                    />
                  </div>

                  <div className="field full">
                    <label>📦 GitHub / Google Drive Source Delivery Link</label>
                    <input
                      type="url"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      placeholder="https://github.com/... or https://drive.google.com/..."
                    />
                  </div>
                </div>

                {/* Extra Custom Links */}
                <div style={{ display: "grid", gap: 8, paddingTop: 6, borderTop: "1px solid var(--line)" }}>
                  <label className="small" style={{ fontWeight: 700 }}>
                    ➕ Additional Custom Links (Video Guide, Hosting, Docs, etc.)
                  </label>
                  {extraLinks.length > 0 && (
                    <div style={{ display: "grid", gap: 6 }}>
                      {extraLinks.map((lnk) => (
                        <div
                          key={lnk.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            padding: "6px 10px",
                            borderRadius: 8,
                            background: "var(--card)",
                            border: "1px solid var(--line)",
                            fontSize: "0.82rem",
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <strong>{lnk.label}</strong>{" "}
                            <span className="muted" style={{ wordBreak: "break-all" }}>
                              — {lnk.url}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn danger sm"
                            onClick={() => removeExtraLink(lnk.id)}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <input
                      value={newLinkLabel}
                      onChange={(e) => setNewLinkLabel(e.target.value)}
                      placeholder="Link label (e.g. Video Walkthrough)"
                      style={{ flex: "1 1 180px", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)" }}
                    />
                    <input
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder="https://..."
                      style={{ flex: "2 1 240px", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)" }}
                    />
                    <button type="button" className="btn ghost sm" onClick={addExtraLink}>
                      + Add Link
                    </button>
                  </div>
                </div>

                {/* Admin Description */}
                <div className="field">
                  <label>📝 Project Description, Updates &amp; Delivery Notes</label>
                  <textarea
                    rows={4}
                    value={adminDescription}
                    onChange={(e) => setAdminDescription(e.target.value)}
                    placeholder="Write detailed project updates, completed features, login/setup instructions, or handover notes..."
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button type="submit" className="btn" disabled={savingDelivery}>
                    {savingDelivery ? "Saving…" : "Save Links & Description ✔"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 3: LIVE ORDER CHAT & LINK SHARING */}
        {tab === "chat" && (
          <div style={{ display: "grid", gap: 12 }}>
            <div
              style={{
                maxHeight: 360,
                minHeight: 200,
                overflowY: "auto",
                padding: 14,
                borderRadius: 12,
                background: "var(--bg2)",
                border: "1px solid var(--line)",
                display: "grid",
                gap: 10,
                alignContent: "start",
              }}
            >
              {messages.length === 0 ? (
                <div className="muted small" style={{ textAlign: "center", padding: "32px 12px" }}>
                  No messages yet. Share a project update, description, website link, or question below!
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === me.id;
                  const isStaffMsg = m.senderRole !== "client" && m.senderRole !== "student";
                  const safeLink = safeHref(String(m.linkUrl || ""));
                  return (
                    <div
                      key={m.id}
                      style={{
                        justifySelf: mine ? "end" : "start",
                        maxWidth: "84%",
                        padding: "10px 13px",
                        borderRadius: 12,
                        background: mine ? "rgba(59, 130, 246, 0.18)" : "var(--card)",
                        border: mine ? "1px solid rgba(59, 130, 246, 0.4)" : "1px solid var(--line)",
                        display: "grid",
                        gap: 6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: "0.74rem" }}>
                        <span>
                          <strong>{m.senderName}</strong>{" "}
                          <span className="muted">({isStaffMsg ? "Admin / Team" : m.senderRole === "student" ? "Student" : "Client"})</span>
                        </span>
                        <span className="muted">{formatChatTime(m.date)}</span>
                      </div>
                      {m.text && (
                        <div style={{ whiteSpace: "pre-wrap", fontSize: "0.88rem", lineHeight: 1.55 }}>
                          {renderTextWithSafeLinks(String(m.text))}
                        </div>
                      )}
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 10px",
                            borderRadius: 8,
                            background: "rgba(56, 189, 248, 0.14)",
                            border: "1px solid rgba(56, 189, 248, 0.35)",
                            color: "#7dd3fc",
                            fontSize: "0.8rem",
                            fontWeight: 600,
                            textDecoration: "none",
                            wordBreak: "break-all",
                          }}
                        >
                          🔗 {m.linkLabel || "Open Link"} ↗
                        </a>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={sendMessage} style={{ display: "grid", gap: 10 }}>
              <textarea
                rows={2}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Write a message, project update, description, or paste any website link..."
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid var(--line)",
                  background: "var(--bg2)",
                  color: "var(--text)",
                }}
              />

              {showLinkAttach && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <input
                    value={chatLinkLabel}
                    onChange={(e) => setChatLinkLabel(e.target.value)}
                    placeholder="Link title (e.g. Live Demo / Homepage Preview)"
                    style={{ flex: "1 1 180px", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}
                  />
                  <input
                    type="url"
                    value={chatLinkUrl}
                    onChange={(e) => setChatLinkUrl(e.target.value)}
                    placeholder="https://..."
                    style={{ flex: "2 1 240px", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg2)" }}
                  />
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setShowLinkAttach((s) => !s)}
                >
                  {showLinkAttach ? "✕ Hide Link Attachment" : "🔗 Attach Website / Any Link"}
                </button>
                <button type="submit" className="btn" disabled={sendingChat}>
                  {sendingChat ? "Sending…" : "Send Message →"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
