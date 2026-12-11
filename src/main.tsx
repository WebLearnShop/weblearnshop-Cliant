import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Admin from "./Admin";
import { dismissToast, useToasts } from "./api";
import App from "./App";
import Auth from "./Auth";
import ContactPage from "./ContactPage";
import { FaqPage } from "./Faq";
import JoinPage from "./JoinPage";
import { PricingPage } from "./Pricing";
import TeamAllPage from "./TeamAllPage";
import TeamProfile from "./TeamProfile";
import StudentPublicProfile from "./StudentPublicProfile";
import { ProjectDetailPage, ProjectsAllPage } from "./WorkViews";
import { LangProvider } from "./i18n";
import { initTheme } from "./theme";
import "./styles.css";

initTheme();

function ToastHost() {
  const items = useToasts();
  if (items.length === 0) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          <span>{t.text}</span>
          <button type="button" className="toast-x" onClick={() => dismissToast(t.id)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

function Router() {
  const [hash, setHash] = useState(() => window.location.hash || "#top");

  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash || "#top";
      setHash(next);
      if (
        next.startsWith("#/admin") ||
        next.startsWith("#/portal") ||
        next.startsWith("#/student") ||
        next.startsWith("#/jobs") ||
        next.startsWith("#/join") ||
        next.startsWith("#/pricing") ||
        next.startsWith("#/contact") ||
        next.startsWith("#/faq") ||
        next.startsWith("#/projects") ||
        next.startsWith("#/project/") ||
        next === "#/team" ||
        next.startsWith("#/team/") ||
        next.startsWith("#/profile/") ||
        next.startsWith("#/register") ||
        next.startsWith("#/invite/")
      ) {
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const hashProfileMatch = hash.match(/^#\/profile\/([^/?#]+)(?:\/project\/([^/?#]+))?/);
  if (hashProfileMatch) {
    const slug = decodeURIComponent(hashProfileMatch[1]);
    const projIdx = hashProfileMatch[2] !== undefined ? decodeURIComponent(hashProfileMatch[2]) : undefined;
    return <StudentPublicProfile key={slug} slug={slug} projectParam={projIdx} />;
  }

  const pathProfileMatch = window.location.pathname.match(/^\/profile\/([^/?#]+)(?:\/project\/([^/?#]+))?/);
  if (pathProfileMatch && (!hash || hash === "#top")) {
    const slug = decodeURIComponent(pathProfileMatch[1]);
    const projIdx = pathProfileMatch[2] !== undefined ? decodeURIComponent(pathProfileMatch[2]) : undefined;
    return <StudentPublicProfile key={slug} slug={slug} projectParam={projIdx} />;
  }

  if (hash.startsWith("#/admin") || hash.startsWith("#/portal") || hash.startsWith("#/student")) {
    return <Admin routeHash={hash} />;
  }
  if (hash.startsWith("#/jobs") || hash.startsWith("#/join")) return <JoinPage />;
  if (hash.startsWith("#/pricing")) return <PricingPage />;
  if (hash.startsWith("#/contact")) return <ContactPage />;
  if (hash.startsWith("#/faq")) return <FaqPage />;
  if (hash.startsWith("#/projects")) return <ProjectsAllPage />;

  if (hash.startsWith("#/project/")) {
    return <ProjectDetailPage key={hash} slug={decodeURIComponent(hash.slice("#/project/".length))} />;
  }

  if (hash === "#/team" || hash === "#/team/") {
    return <TeamAllPage />;
  }

  const teamMatch = hash.match(/^#\/team\/([^/?]+)(?:\/project\/([^/?]+))?/);
  if (teamMatch) {
    const teamId = decodeURIComponent(teamMatch[1]);
    const projIdx = teamMatch[2] !== undefined ? decodeURIComponent(teamMatch[2]) : undefined;
    return <TeamProfile key={teamId} id={teamId} projectParam={projIdx} />;
  }

  if (hash.startsWith("#/register") || hash.startsWith("#/invite/")) {
    return <Auth hash={hash} />;
  }

  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LangProvider>
      <Router />
      <ToastHost />
    </LangProvider>
  </React.StrictMode>
);
