import { useEffect, useRef, useState } from "react";
import { api, emitAuthChange, safeImg, setToken, toastOk, useSessionUser } from "./api";
import { useLang } from "./i18n";

type NavItem = { label: string; href: string; icon: string };

export default function NavAccount() {
  const { user } = useSessionUser();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  if (!user) {
    return (
      <a href="#/admin" className="login-link">
        {t("nav.login")}
      </a>
    );
  }

  const isClient = user.role === "client";
  const isStudent = user.role === "student";
  const roleLabel = isStudent ? t("portal.studentPortal") : isClient ? t("portal.clientPortal") : t("nav.admin");

  const items: NavItem[] = isStudent
    ? [
        { label: "Dashboard", href: "#/student/dashboard", icon: "📊" },
        { label: "Course", href: "#/student/course", icon: "📚" },
        { label: "AI", href: "#/student/ai", icon: "✨" },
        { label: "Leaderboard", href: "#/student/leaderboard", icon: "🏆" },
        { label: "Order", href: "#/student/order", icon: "🛒" },
        { label: "Profile", href: "#/student/profile", icon: "🙍" },
        { label: "Settings", href: "#/student/settings", icon: "⚙️" },
      ]
    : isClient
      ? [
          { label: "Dashboard", href: "#/portal/dashboard", icon: "📊" },
          { label: "Order", href: "#/portal/order", icon: "🛒" },
          { label: "AI", href: "#/portal/ai", icon: "✨" },
          { label: "Profile", href: "#/portal/profile", icon: "🙍" },
          { label: "Settings", href: "#/portal/settings", icon: "⚙️" },
        ]
      : [
          { label: "Admin Console", href: "#/admin", icon: "🛡️" },
          { label: "Dashboard", href: "#/admin?tab=dashboard", icon: "📊" },
          { label: "Course", href: "#/admin?tab=courses", icon: "📚" },
          { label: "Settings", href: "#/admin?tab=settings", icon: "⚙️" },
          { label: "Profile", href: "#/admin?tab=profile", icon: "🙍" },
        ];

  const photo = safeImg(user.photo);
  const initials = (user.name || "U")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const handleLogout = async () => {
    setOpen(false);
    try {
      await api("/logout", "POST", {});
    } catch {
      // ignore
    }
    setToken("");
    emitAuthChange();
    toastOk("Signed out");
    if (window.location.hash.startsWith("#/portal") || window.location.hash.startsWith("#/student") || window.location.hash.startsWith("#/admin")) {
      window.location.hash = "#top";
    }
  };

  return (
    <div
      className="nav-acct"
      ref={wrapRef}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="nav-acct-btn"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="nav-acct-av">
          {photo ? <img src={photo} alt={user.name} referrerPolicy="no-referrer" /> : initials}
        </span>
        <span className="nav-acct-name">{user.name.split(" ")[0]}</span>
        <span className="nav-acct-chev" aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="nav-acct-drop" role="menu">
          <div className="nav-acct-head">
            <strong>{user.name}</strong>
            <span className="muted small">{roleLabel}</span>
          </div>
          <div className="nav-acct-list">
            {items.map((it) => (
              <a
                key={it.href}
                href={it.href}
                className="nav-acct-item"
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                <span>{it.icon}</span>
                <span>{it.label}</span>
              </a>
            ))}
          </div>
          <button
            type="button"
            className="nav-acct-item nav-acct-logout"
            role="menuitem"
            onClick={handleLogout}
          >
            <span>🚪</span>
            <span>{t("portal.logout")}</span>
          </button>
        </div>
      )}
    </div>
  );
}
