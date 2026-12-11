import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { api, safeHref, safeImg, toastErr, toastOk } from "./api";
import { initReveals, reducedMotion } from "./effects";
import { TECH_LOGO } from "./Services";

export type MemberProject = {
  title: string;
  headline?: string;
  link?: string;
  repo?: string;
  image?: string;
  photos?: string[];
  text?: string;
  details?: string;
  features?: string[];
  tech?: string[];
  role?: string;
  timeline?: string;
};

export type MemberCert = {
  title: string;
  issuer?: string;
  year?: string;
  link?: string;
  image?: string;
};

export type MemberEducation = {
  degree: string;
  institution: string;
  year?: string;
  details?: string;
};

export type MemberExperience = {
  role: string;
  company: string;
  location?: string;
  period?: string;
  summary?: string;
};

export type MemberService = {
  title: string;
  desc: string;
  color?: string;
  icon?: "web" | "code" | "mobile" | "layers" | "search" | "chart";
};

export type MemberDetail = {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  photo?: string;
  position: string;
  department: string;
  skills: string[];
  experience?: string;
  portfolio?: string;
  social?: Record<string, string>;
  bio?: string;
  joined?: string;
  experiences?: MemberExperience[];
  page?: {
    tagline?: string;
    bigBio?: string;
    location?: string;
    cv?: string;
    whoPhoto?: string;
    showEmail?: boolean;
    showPhone?: boolean;
    stats?: { n: string; l: string }[];
    projects?: MemberProject[];
    certs?: MemberCert[];
    education?: MemberEducation[];
    levels?: { name: string; level: number; category?: string }[];
    services?: MemberService[];
  };
  email?: string;
  phone?: string;
  whatsapp?: string;
};

function findTechLogo(name: string): { logo?: string; emoji?: string } | null {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const target = norm(name);
  const noJs = norm(name.replace(/\.js$/i, ""));
  for (const [key, val] of Object.entries(TECH_LOGO)) {
    const k = norm(key);
    const kNoJs = norm(key.replace(/\.js$/i, ""));
    if (k === target || k === noJs || kNoJs === target || kNoJs === noJs) {
      return val;
    }
  }
  return null;
}

const DEPT_FILL: Record<string, string[]> = {
  "Development Team": ["HTML5", "CSS3", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "MongoDB", "Git & GitHub", "Tailwind CSS", "PostgreSQL"],
  "Design Team": ["Figma", "UI Design", "UX Research", "Design Systems", "Prototyping", "CSS3", "Tailwind CSS", "HTML5", "Responsive Design", "Brand Identity", "Accessibility", "Webflow"],
  "Marketing Team": ["Google Analytics", "Search Console", "Meta Ads", "Google Ads", "Technical SEO", "Content Strategy", "Conversion Audit", "Keyword Research", "Email Funnels", "Growth Loops", "CRM", "Copywriting"],
  "Testing & Support Team": ["Playwright", "Vitest", "Git & GitHub", "PostgreSQL", "API QA", "Performance Audit", "Accessibility", "Security Review", "CI/CD", "Bug Triage", "Monitoring", "Documentation"],
  "Management Team": ["Product Strategy", "Agile Delivery", "Sprint Planning", "Client Success", "Roadmapping", "QA Signoff", "Resource Ops", "Risk Review", "Team Leads", "Analytics", "Stakeholders", "Release Ops"],
  "Other Members": ["Creative Direction", "Motion Edit", "Workflow Ops", "Documentation", "Client Support", "Media Prep", "Asset QA", "Scheduling", "Research", "Collaboration", "Delivery", "Presentation"],
};

function SkillIcon({ name, size }: { name: string; size?: number }) {
  const [bad, setBad] = useState(false);
  const entry = findTechLogo(name);
  if (entry?.logo && !bad) {
    return <img src={entry.logo} alt={name} style={size ? { width: size, height: size, objectFit: "contain" } : undefined} onError={() => setBad(true)} />;
  }
  if (entry?.emoji) return <span style={{ fontSize: size ? size * 0.72 : "1.1rem" }}>{entry.emoji}</span>;
  if (/^\p{Emoji}/u.test(name) && name.length <= 4) return <span style={{ fontSize: size ? size * 0.72 : "1.1rem" }}>{name}</span>;
  return <span style={{ fontWeight: 700, fontSize: "0.78rem", color: "#34d399" }}>{name.slice(0, 2).toUpperCase()}</span>;
}

const ORBIT_GLYPH_COLORS = ["#22d3ee", "#a78bfa", "#34d399", "#fb7185", "#38bdf8", "#facc15", "#e879f9"];

function OrbitGlyph({ name, idx }: { name: string; idx: number }) {
  const n = name.toLowerCase();
  const color = ORBIT_GLYPH_COLORS[idx % ORBIT_GLYPH_COLORS.length];

  if (n.includes("react") || n.includes("ui") || n.includes("mobile") || n.includes("responsive")) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="3" width="12" height="18" rx="2.5" />
        <line x1="11" y1="17.5" x2="13" y2="17.5" />
      </svg>
    );
  }
  if (n.includes("node") || n.includes("mongo") || n.includes("postgres") || n.includes("sql") || n.includes("server") || n.includes("backend")) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="6" rx="1.5" />
        <rect x="4" y="14" width="16" height="6" rx="1.5" />
        <circle cx="8" cy="7" r="0.9" fill={color} />
        <circle cx="8" cy="17" r="0.9" fill={color} />
      </svg>
    );
  }
  if (n.includes("python") || n.includes("cli") || n.includes("git") || n.includes("vercel") || n.includes("terminal")) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="6 8 11 12 6 16" />
        <line x1="12.5" y1="16" x2="18" y2="16" />
      </svg>
    );
  }
  if (n.includes("security") || n.includes("auth") || n.includes("test") || n.includes("shield") || n.includes("tailwind")) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3z" />
      </svg>
    );
  }
  if (n.includes("ai") || n.includes("type") || n.includes("system") || n.includes("figma") || n.includes("design")) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="7" y="7" width="10" height="10" rx="2" />
        <rect x="10" y="10" width="4" height="4" rx="0.5" />
        <path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4" />
      </svg>
    );
  }
  if (n.includes("next") || n.includes("css") || n.includes("html") || n.includes("web")) {
    return (
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="5" width="16" height="11" rx="1.8" />
        <path d="M2 19h20" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="8 7 3 12 8 17" />
      <polyline points="16 7 21 12 16 17" />
      <line x1="13.5" y1="5" x2="10.5" y2="19" />
    </svg>
  );
}

const PILL_ACCENTS = ["#34d399", "#38bdf8", "#c4b5fd", "#facc15", "#22d3ee", "#e2e8f0"];
const PILL_TILTS = [-8, 7, -9, 6, -7, 8];

const ARC_SAMPLES = 240;
type ArcLUT = { rx: number; ry: number; cum: Float64Array; total: number };

function buildArcLUT(rx: number, ry: number): ArcLUT {
  const cum = new Float64Array(ARC_SAMPLES + 1);
  let prevX = rx;
  let prevY = 0;
  for (let i = 1; i <= ARC_SAMPLES; i++) {
    const t = (i / ARC_SAMPLES) * Math.PI * 2;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    cum[i] = cum[i - 1] + Math.hypot(x - prevX, y - prevY);
    prevX = x;
    prevY = y;
  }
  return { rx, ry, cum, total: cum[ARC_SAMPLES] };
}

function arcPhaseToTheta(lut: ArcLUT, phase01: number): number {
  const wrapped = ((phase01 % 1) + 1) % 1;
  const target = wrapped * lut.total;
  let lo = 0;
  let hi = ARC_SAMPLES;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (lut.cum[mid] <= target) lo = mid;
    else hi = mid;
  }
  const segLen = lut.cum[hi] - lut.cum[lo] || 1;
  const frac = (target - lut.cum[lo]) / segLen;
  return ((lo + frac) / ARC_SAMPLES) * Math.PI * 2;
}

const TRACK_A_LUT = buildArcLUT(40.5, 11.8);
const TRACK_B_LUT = buildArcLUT(39.5, 12.6);

function OrbitWidget({ member }: { member: MemberDetail }) {
  const [activeSkill, setActiveSkill] = useState<string>("");
  const orbitRef = useRef<HTMLDivElement>(null);
  const boxSizeRef = useRef(500);
  const hoveredTrackRef = useRef<"A" | "B" | null>(null);
  const inViewRef = useRef(true);
  const motionRef = useRef({ pA: 0, pB: 0, sA: 1, sB: 1 });
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const items = useMemo(() => {
    const own = (member.skills ?? []).filter(Boolean);
    const fill = DEPT_FILL[member.department] ?? DEPT_FILL["Other Members"];
    const merged: string[] = [...own];
    for (const f of fill) {
      if (merged.length >= 10) break;
      if (!merged.some((x) => x.toLowerCase() === f.toLowerCase())) merged.push(f);
    }
    while (merged.length < 10) merged.push(fill[merged.length % fill.length]);
    return merged.slice(0, 10);
  }, [member.skills, member.department]);

  const outerNodes = useMemo(() => items.slice(0, 6), [items]);
  const pillItems = useMemo(() => items.slice(6, 10), [items]);
  const firstName = (member.name || "DEV").trim().split(/\s+/)[0].toUpperCase();

  useEffect(() => {
    const projectArc = (lut: ArcLUT, tiltDeg: number, phase01: number, cyLocal: number) => {
      const theta = arcPhaseToTheta(lut, phase01);
      const x0 = lut.rx * Math.cos(theta);
      const y0 = lut.ry * Math.sin(theta) + cyLocal;
      const rad = (tiltDeg * Math.PI) / 180;
      const x = x0 * Math.cos(rad) - y0 * Math.sin(rad);
      const y = x0 * Math.sin(rad) + y0 * Math.cos(rad);
      const depth = Math.sin(theta);
      const norm = (depth + 1) / 2;
      const scale = 0.85 + norm * 0.2;
      const opacity = 0.72 + norm * 0.28;
      const zIndex = depth >= 0.05 ? 8 : 3;
      return { x, y, scale, opacity, zIndex };
    };

    const syncBoxSize = () => {
      if (orbitRef.current) {
        boxSizeRef.current = orbitRef.current.clientWidth || 500;
      }
    };

    const applyPositions = () => {
      const unit = boxSizeRef.current / 100;
      const { pA, pB } = motionRef.current;

      const trackANodeSlots = [0, 2, 3];
      const trackBNodeSlots = [0, 2, 4];
      const trackAPillSlots = [1, 4];
      const trackBPillSlots = [1, 3];
      const baseA = 0.07 - pA * 0.032;
      const baseB = 0.17 + pB * 0.032;

      outerNodes.forEach((_, idx) => {
        const el = nodeRefs.current[idx];
        if (!el) return;
        const pos =
          idx < 3
            ? projectArc(TRACK_A_LUT, 18.5, baseA + trackANodeSlots[idx] / 5, -0.8)
            : projectArc(TRACK_B_LUT, 20.5, baseB + trackBNodeSlots[idx - 3] / 5, 5.6);
        el.style.transform = `translate3d(${(pos.x * unit).toFixed(1)}px, ${(pos.y * unit).toFixed(1)}px, 0) translate(-50%, -50%) scale(${pos.scale.toFixed(3)})`;
        el.style.opacity = pos.opacity.toFixed(2);
        const zStr = String(pos.zIndex);
        if (el.dataset.z !== zStr) {
          el.dataset.z = zStr;
          el.style.zIndex = zStr;
        }
      });

      pillItems.forEach((_, idx) => {
        const el = pillRefs.current[idx];
        if (!el) return;
        const pos =
          idx < 2
            ? projectArc(TRACK_A_LUT, 18.5, baseA + trackAPillSlots[idx] / 5, -0.8)
            : projectArc(TRACK_B_LUT, 20.5, baseB + trackBPillSlots[idx - 2] / 5, 5.6);
        const tilt = PILL_TILTS[idx % PILL_TILTS.length];
        el.style.transform = `translate3d(${(pos.x * unit).toFixed(1)}px, ${(pos.y * unit).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tilt}deg) scale(${pos.scale.toFixed(3)})`;
        el.style.opacity = pos.opacity.toFixed(2);
        const zStr = String(pos.zIndex + 1);
        if (el.dataset.z !== zStr) {
          el.dataset.z = zStr;
          el.style.zIndex = zStr;
        }
      });
    };

    syncBoxSize();
    applyPositions();
    if (reducedMotion()) return;

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncBoxSize) : null;
    if (ro && orbitRef.current) ro.observe(orbitRef.current);

    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    if (orbitRef.current) io.observe(orbitRef.current);

    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!inViewRef.current || document.hidden) return;
      const m = motionRef.current;
      const targetA = hoveredTrackRef.current === "A" ? 0 : 1;
      const targetB = hoveredTrackRef.current === "B" ? 0 : 1;
      const ease = Math.min(1, dt * 8);
      m.sA += (targetA - m.sA) * ease;
      m.sB += (targetB - m.sB) * ease;
      m.pA += dt * m.sA;
      m.pB += dt * m.sB;
      applyPositions();
    };
    raf = requestAnimationFrame(tick);

    const onResize = () => {
      syncBoxSize();
      applyPositions();
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [outerNodes, pillItems]);

  const shortPill = (s: string) => {
    const low = s.toLowerCase();
    if (low.includes("git")) return "GIT";
    if (low.includes("tailwind")) return "TAILWIND";
    if (low.includes("typescript")) return "TS";
    if (low.includes("javascript")) return "JS";
    if (low.includes("postgres")) return "POSTGRES";
    return s.replace(/\.js$/i, ".JS").toUpperCase().slice(0, 8);
  };

  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
      <div
        ref={orbitRef}
        className="tp-orbit tp-solar"
        onMouseLeave={() => {
          hoveredTrackRef.current = null;
          setActiveSkill("");
        }}
      >
        <svg viewBox="-50 -50 100 100" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 2, pointerEvents: "none" }} aria-hidden="true">
          <ellipse cx="0" cy="-0.8" rx="40.5" ry="11.8" transform="rotate(18.5)" fill="none" stroke="rgba(255, 255, 255, 0.36)" strokeWidth="0.24" />
          <ellipse cx="0" cy="5.6" rx="39.5" ry="12.6" transform="rotate(20.5)" fill="none" stroke="rgba(52, 211, 153, 0.32)" strokeWidth="0.24" strokeDasharray="1.1 1.3" />
        </svg>

        <div className="tp-center-wrap">
          <div className="tp-center">
            {safeImg(member.photo) ? (
              <img src={safeImg(member.photo)} alt={member.name} decoding="async" referrerPolicy="no-referrer" />
            ) : (
              <svg viewBox="0 0 120 120" width="144" height="144" fill="none" aria-hidden="true">
                <circle cx="60" cy="42" r="22" fill="rgba(52, 211, 153, 0.16)" stroke="#34d399" strokeWidth="2.5" />
                <path d="M22 104c4-22 20-34 38-34s34 12 38 34" fill="rgba(52, 211, 153, 0.16)" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
            <div className="tp-center-ticks" aria-hidden="true">
              <span className="tk-n" />
              <span className="tk-s" />
              <span className="tk-e" />
              <span className="tk-w" />
            </div>
          </div>
          <div className="tp-center-tag">{firstName}</div>
        </div>

        <svg viewBox="-50 -50 100 100" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 7, pointerEvents: "none" }} aria-hidden="true">
          <path d="M -40.5 -0.8 A 40.5 11.8 0 0 0 40.5 -0.8" transform="rotate(18.5)" fill="none" stroke="rgba(255, 255, 255, 0.84)" strokeWidth="0.28" />
          <path d="M -39.5 5.6 A 39.5 12.6 0 0 0 39.5 5.6" transform="rotate(20.5)" fill="none" stroke="rgba(52, 211, 153, 0.72)" strokeWidth="0.26" strokeDasharray="1.1 1.3" />
        </svg>

        {outerNodes.map((label, idx) => {
          const track: "A" | "B" = idx < 3 ? "A" : "B";
          return (
            <button
              key={`node-${idx}-${label}`}
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              type="button"
              className={`tp-orb-node ${activeSkill === label ? "active" : ""}`}
              title={label}
              onMouseEnter={() => {
                hoveredTrackRef.current = track;
                setActiveSkill(label);
              }}
              onMouseLeave={() => {
                hoveredTrackRef.current = null;
              }}
              onClick={() => setActiveSkill(label)}
              style={{ cursor: "pointer" }}
            >
              <OrbitGlyph name={label} idx={idx} />
            </button>
          );
        })}

        {pillItems.map((label, idx) => {
          const accent = PILL_ACCENTS[idx % PILL_ACCENTS.length];
          const track: "A" | "B" = idx < 2 ? "A" : "B";
          return (
            <button
              key={`pill-${idx}-${label}`}
              ref={(el) => {
                pillRefs.current[idx] = el;
              }}
              type="button"
              className={`tp-orb-pill ${activeSkill === label ? "active" : ""}`}
              title={label}
              onMouseEnter={() => {
                hoveredTrackRef.current = track;
                setActiveSkill(label);
              }}
              onMouseLeave={() => {
                hoveredTrackRef.current = null;
              }}
              onClick={() => setActiveSkill(label)}
              style={{ color: accent, cursor: "pointer" }}
            >
              <span>{shortPill(label)}</span>
            </button>
          );
        })}
      </div>

      <div className={`tp-orbit-hint ${activeSkill ? "active" : ""}`}>
        <span>✨</span>
        <span>{activeSkill ? `${activeSkill.toUpperCase()} — CORE STACK` : "CLICK OR HOVER ANY ICON TO VIEW ITS NAME"}</span>
      </div>
    </div>
  );
}

function classifySkill(skill: string): "Frontend" | "Backend & Database" | "Tools & Workflow" {
  const s = skill.toLowerCase();
  if (/node|express|python|django|flask|php|laravel|mongo|postgres|mysql|sql|redis|graphql|rest|api|prisma|firebase|supabase/.test(s)) {
    return "Backend & Database";
  }
  if (/git|docker|figma|vercel|aws|linux|seo|analytics|ads|test|playwright|vitest|jest|agile|jira|ci|cd/.test(s)) {
    return "Tools & Workflow";
  }
  return "Frontend";
}

function getDeptServices(dept: string): { title: string; desc: string; color: string; icon: "web" | "code" | "mobile" | "layers" | "search" | "chart" }[] {
  if (dept === "Design Team") {
    return [
      { title: "UI/UX Design", desc: "Clean user-centric interfaces focused on usability, clear hierarchy, and modern aesthetics.", color: "#22d3ee", icon: "layers" },
      { title: "Design Systems", desc: "Reusable component tokens, typography scales, and consistent spacing rules across every screen.", color: "#34d399", icon: "web" },
      { title: "Responsive Prototyping", desc: "Adaptive layouts tested smoothly from mobile handsets up to ultra-wide desktop displays.", color: "#a3e635", icon: "mobile" },
      { title: "Brand & Visual Identity", desc: "Cohesive visual language, color palettes, and bespoke assets aligned with your brand.", color: "#a78bfa", icon: "code" },
      { title: "Accessibility Audits", desc: "WCAG contrast checks, keyboard navigation flows, and inclusive typographic clarity.", color: "#fb7185", icon: "search" },
      { title: "Handoff & QA", desc: "Developer-ready Figma specifications with clean measurements and interactive prototypes.", color: "#fb923c", icon: "chart" },
    ];
  }
  if (dept === "Marketing Team") {
    return [
      { title: "Technical SEO", desc: "Structured schema markup, crawl optimization, and Core Web Vitals tuning for search growth.", color: "#22d3ee", icon: "search" },
      { title: "Performance Analytics", desc: "GA4 funnel instrumentation, conversion tracking, and transparent KPI reporting.", color: "#34d399", icon: "chart" },
      { title: "Paid Acquisition", desc: "Targeted Meta and Search ad campaigns structured around measurable return on ad spend.", color: "#a3e635", icon: "web" },
      { title: "Landing Optimization", desc: "A/B tested messaging hierarchy and friction-free lead capture flows.", color: "#a78bfa", icon: "layers" },
      { title: "Content Strategy", desc: "Search-intent editorial roadmaps built to attract qualified organic customers.", color: "#fb7185", icon: "code" },
      { title: "Retention Campaigns", desc: "Automated onboarding emails and lifecycle touchpoints that lift repeat engagement.", color: "#fb923c", icon: "mobile" },
    ];
  }
  return [
    { title: "Web Design", desc: "Modern, responsive, and aesthetic web designs tailored to your brand identity and product goals.", color: "#22d3ee", icon: "web" },
    { title: "Full Stack Development", desc: "End-to-end applications built with React, Next.js, TypeScript, Node.js, databases, and secure auth.", color: "#34d399", icon: "code" },
    { title: "Responsive Design", desc: "Ensuring every interface scales and functions seamlessly across mobile phones, tablets, and desktops.", color: "#a3e635", icon: "mobile" },
    { title: "UI/UX Architecture", desc: "Intuitive flows, structured visual hierarchy, and interactive dashboards users enjoy navigating.", color: "#a78bfa", icon: "layers" },
    { title: "SEO & Speed Tuning", desc: "Fast Core Web Vitals, clean semantic markup, and search-ready metadata architecture.", color: "#fb7185", icon: "search" },
    { title: "API & Cloud Deployment", desc: "Reliable REST integrations, role-based access control, and automated production hosting.", color: "#fb923c", icon: "chart" },
  ];
}

function ServiceGlyph({ kind, color }: { kind: "web" | "code" | "mobile" | "layers" | "search" | "chart"; color: string }) {
  if (kind === "web") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" />
      </svg>
    );
  }
  if (kind === "code") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="8 8 3 12 8 16" />
        <polyline points="16 8 21 12 16 16" />
      </svg>
    );
  }
  if (kind === "mobile") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="3" width="10" height="18" rx="2" />
        <line x1="11" y1="17.5" x2="13" y2="17.5" />
      </svg>
    );
  }
  if (kind === "layers") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2.5" />
        <line x1="4" y1="9.5" x2="20" y2="9.5" />
        <line x1="9.5" y1="9.5" x2="9.5" y2="20" />
      </svg>
    );
  }
  if (kind === "search") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <line x1="20" y1="20" x2="16.2" y2="16.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <line x1="7" y1="18" x2="7" y2="12" />
      <line x1="12" y1="18" x2="12" y2="7" />
      <line x1="17" y1="18" x2="17" y2="10" />
    </svg>
  );
}

function TiltCard({
  children,
  className = "",
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      className={className}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={{
        cursor: onClick ? "pointer" : undefined,
      }}
    >
      {children}
    </div>
  );
}

function MemberProjectFullView({
  member,
  project,
  onBack,
}: {
  member: MemberDetail;
  project: MemberProject;
  onBack: () => void;
}) {
  const photos = useMemo(() => {
    const raw = [
      ...(project.image ? [project.image] : []),
      ...(Array.isArray(project.photos) ? project.photos : []),
    ]
      .map((s) => safeImg(s))
      .filter(Boolean);
    return Array.from(new Set(raw));
  }, [project]);

  const [activeImg, setActiveImg] = useState(0);
  const heroPhoto = photos[activeImg] || photos[0] || "";
  const features = Array.isArray(project.features) ? project.features.filter(Boolean) : [];
  const tech = Array.isArray(project.tech) ? project.tech.filter(Boolean) : [];

  return (
    <div className="tp-page">
      <header className="tp-topbar-wrap">
        <div className="tp-topbar">
          <a href="#top" className="tp-monogram">
            {member.name.split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]?.toUpperCase()).join("")}
          </a>
          <button type="button" className="tp-btn-outline" onClick={onBack}>
            ← Back to {member.name.split(" ")[0]}
          </button>
        </div>
      </header>

      <main className="tp-sec" style={{ paddingTop: 110 }}>
        <div className="tp-wrap" style={{ display: "grid", gap: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <button type="button" className="tp-btn-subtle" onClick={onBack}>
              ← Back to portfolio
            </button>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: "0.85rem", color: "#94a3b8" }}>
              {project.role && <span>{project.role}</span>}
              {project.role && project.timeline && <span aria-hidden="true">·</span>}
              {project.timeline && <span>{project.timeline}</span>}
              <span aria-hidden="true">·</span>
              <span>By {member.name}</span>
            </div>
          </div>

          <div className="tp-card" style={{ padding: 28, display: "grid", gap: 22 }}>
            {heroPhoto ? (
              <div style={{ display: "grid", gap: 12 }}>
                <div className="proj-detail-hero">
                  <img src={heroPhoto} alt={project.title} referrerPolicy="no-referrer" />
                </div>
                {photos.length > 1 && (
                  <div className="proj-thumbs">
                    {photos.map((src, idx) => (
                      <button
                        key={src + idx}
                        type="button"
                        className={`proj-thumb ${idx === activeImg ? "on" : ""}`}
                        onClick={() => setActiveImg(idx)}
                      >
                        <img src={src} alt={`${project.title} preview ${idx + 1}`} referrerPolicy="no-referrer" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <div style={{ display: "grid", gap: 10 }}>
              <h1 style={{ fontSize: "clamp(1.8rem, 3.6vw, 2.7rem)", margin: 0, color: "#f8fafc" }}>{project.title}</h1>
              {project.headline && (
                <p style={{ fontSize: "1.12rem", fontWeight: 600, color: "#22d3ee", margin: 0 }}>
                  {project.headline}
                </p>
              )}
              {(project.details || project.text) && (
                <p style={{ margin: 0, lineHeight: 1.75, fontSize: "1rem", color: "#a1acc4", whiteSpace: "pre-line" }}>
                  {project.details || project.text}
                </p>
              )}
            </div>

            {features.length > 0 && (
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 18, display: "grid", gap: 12 }}>
                <h3 style={{ margin: 0, color: "#f1f5f9" }}>Key Features</h3>
                <div className="grid-2">
                  {features.map((f, idx) => (
                    <div key={idx} className="tp-fact-tile" style={{ justifyContent: "flex-start" }}>
                      <span style={{ color: "#34d399", fontWeight: 700 }}>✓</span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tech.length > 0 && (
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 18, display: "grid", gap: 10 }}>
                <h3 style={{ margin: 0, color: "#f1f5f9" }}>Technologies Used</h3>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {tech.map((t, idx) => (
                    <span key={idx} className="tp-tag-badge">{t}</span>
                  ))}
                </div>
              </div>
            )}

            {(safeHref(project.link) || safeHref(project.repo)) && (
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 18, display: "flex", gap: 12, flexWrap: "wrap" }}>
                {safeHref(project.link) && (
                  <a href={safeHref(project.link)} target="_blank" rel="noopener noreferrer" className="tp-btn-outline">
                    Visit Live Project ↗
                  </a>
                )}
                {safeHref(project.repo) && (
                  <a href={safeHref(project.repo)} target="_blank" rel="noopener noreferrer" className="tp-btn-subtle">
                    Source Code ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function TeamProfile({ id, projectParam }: { id: string; projectParam?: string }) {
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    setLoading(true);
    setNotFound(false);

    api<MemberDetail>(`/team/${encodeURIComponent(id)}`)
      .then((res) => {
        setMember(res);
        document.title = `${res.name} – ${res.position} | Web Learn Shop`;
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => setLoading(false));

    return () => {
      document.title = prevTitle;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="tp-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div className="tp-card" style={{ padding: "24px 36px" }}>Loading portfolio…</div>
      </div>
    );
  }

  if (notFound || !member) {
    return (
      <div className="tp-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <div className="tp-card" style={{ padding: 32, textAlign: "center", display: "grid", gap: 14, maxWidth: 420 }}>
          <h2 style={{ margin: 0 }}>Profile not found</h2>
          <p style={{ margin: 0, color: "#94a3b8" }}>This team member is not listed on the website.</p>
          <a href="#team" className="tp-btn-outline" style={{ justifySelf: "center" }}>See our team</a>
        </div>
      </div>
    );
  }

  return <TeamProfileView member={member} projectParam={projectParam} />;
}

export function TeamProfileView({
  member,
  projectParam,
  projectRouteBase,
}: {
  member: MemberDetail;
  projectParam?: string;
  projectRouteBase?: string;
}) {
  const [certPreview, setCertPreview] = useState<MemberCert | null>(null);
  const [skillFilter, setSkillFilter] = useState<string>("All");

  // Direct contact form state wired to POST /api/contact
  const [cName, setCName] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cSubject, setCSubject] = useState("");
  const [cMessage, setCMessage] = useState("");
  const [cBusy, setCBusy] = useState(false);
  const [cSent, setCSent] = useState(false);

  useEffect(() => {
    return initReveals();
  }, [member, projectParam]);

  useEffect(() => {
    if (projectParam !== undefined) {
      window.scrollTo(0, 0);
    }
  }, [projectParam]);

  const scrollTo = (secId: string) => {
    document.getElementById(secId)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
  };

  const baseRoute = projectRouteBase || `#/team/${encodeURIComponent(member.id)}`;
  const page = member.page ?? {};
  const projects = page.projects ?? [];

  if (projectParam !== undefined) {
    const idx = Number(projectParam);
    const activeProj = Number.isInteger(idx) && idx >= 0 && idx < projects.length ? projects[idx] : projects[0];
    if (activeProj) {
      return (
        <MemberProjectFullView
          member={member}
          project={activeProj}
          onBack={() => {
            window.location.hash = baseRoute;
          }}
        />
      );
    }
  }

  const parts = member.name.trim().split(/\s+/);
  const firstName = (member.firstName && member.firstName.trim()) || parts[0] || member.name;
  const leadName = (member.firstName && member.firstName.trim()) || (parts.length > 1 ? parts.slice(0, -1).join(" ") : firstName);
  const tailName = (member.lastName !== undefined && member.lastName.trim() !== "" ? member.lastName.trim() : parts.length > 1 ? parts[parts.length - 1] : "");
  const monogram =
    `${leadName[0] ?? ""}${tailName[0] ?? ""}`.toUpperCase() ||
    parts.filter(Boolean).slice(0, 3).map((w) => w[0]?.toUpperCase() ?? "").join("") ||
    "FW";

  const bio = page.tagline || member.bio || `${member.name} is part of the ${member.department} at Web Learn Shop.`;
  const bigBio = page.bigBio || member.bio || bio;
  const certs = page.certs ?? [];
  const education = page.education ?? [];
  const levels = page.levels ?? [];
  const whoPhoto = safeImg(page.whoPhoto) || safeImg(member.photo) || "/src/assets/images/about_studio_collab_1796336475402.jpg";

  const allSkills = Array.from(new Set([...(member.skills ?? []), ...levels.map((l) => l.name)].filter(Boolean)));
  const skillCards = allSkills.map((sk, idx) => {
    const found = levels.find((l) => l.name.toLowerCase() === sk.toLowerCase());
    const fallbackPct = 82 + ((sk.length * 7 + idx * 5) % 14);
    const cat =
      found?.category === "Frontend" || found?.category === "Backend & Database" || found?.category === "Tools & Workflow"
        ? found.category
        : classifySkill(sk);
    return {
      name: sk,
      category: cat,
      pct: found ? Math.min(100, Math.max(20, found.level)) : fallbackPct,
    };
  });

  const categories = ["All", "Frontend", "Backend & Database", "Tools & Workflow"];
  const visibleSkills = skillFilter === "All" ? skillCards : skillCards.filter((s) => s.category === skillFilter);

  const customServices = Array.isArray(page.services) ? page.services.filter((sv) => sv.title) : [];
  const services =
    customServices.length > 0
      ? customServices.map((sv, idx) => ({
          title: sv.title,
          desc: sv.desc || "Custom digital engineering & client-ready delivery.",
          color: sv.color || ["#22d3ee", "#34d399", "#a3e635", "#a78bfa", "#fb7185", "#fb923c"][idx % 6],
          icon: (sv.icon && ["web", "code", "mobile", "layers", "search", "chart"].includes(sv.icon)
            ? sv.icon
            : (["web", "code", "mobile", "layers", "search", "chart"] as const)[idx % 6]) as
            | "web"
            | "code"
            | "mobile"
            | "layers"
            | "search"
            | "chart",
        }))
      : getDeptServices(member.department);

  const expValue = member.experience
    ? member.experience.replace(/\s*years?/i, "").trim()
    : member.joined
      ? `${Math.max(1, new Date().getFullYear() - new Date(member.joined).getFullYear())}+`
      : "2+";

  const defaultHeroMetrics = [
    { n: `${Math.max(projects.length, 3)}+`, l: "PROJECTS COMPLETED" },
    { n: `${allSkills.length}+`, l: "SKILLS MASTERED" },
    { n: String(certs.length), l: "CERTIFICATIONS" },
    { n: expValue, l: "YEARS EXPERIENCE" },
  ];
  const validCustomStats = Array.isArray(page.stats) ? page.stats.filter((s) => s?.n || s?.l) : [];
  const heroMetrics =
    validCustomStats.length > 0
      ? [0, 1, 2, 3].map((i) => validCustomStats[i] || defaultHeroMetrics[i])
      : defaultHeroMetrics;

  const joinedYear = member.joined ? String(new Date(member.joined).getFullYear()) : "2023";
  const hasExplicitExperiences = Array.isArray(member.experiences);
  const customExperiences = hasExplicitExperiences
    ? member.experiences!.filter((ex) => ex.role || ex.company)
    : [];
  const timelineItems: { kind: string; title: string; org: string; period: string; sub: string; desc: string; tags: string[] }[] = [
    ...(customExperiences.length > 0
      ? customExperiences.map((ex) => ({
          kind: "Work Experience",
          title: ex.role || member.position,
          org: ex.company || "Company / Organization",
          period: ex.period || "Present",
          sub: ex.location || page.location || "Bangladesh",
          desc: ex.summary || `Contributing as ${ex.role || member.position} with modern web engineering and production delivery.`,
          tags: allSkills.slice(0, 5),
        }))
      : hasExplicitExperiences
        ? []
        : [
            {
              kind: "Professional Role",
              title: member.position,
              org: "Web Learn Shop",
              period: `${joinedYear} – Present`,
              sub: `${page.location || "Bangladesh"} · ${member.department}`,
              desc: member.bio || `Engineering and delivering production web applications, client portals, and scalable digital interfaces alongside the Web Learn Shop core team.`,
              tags: allSkills.slice(0, 5),
            },
          ]),
    ...education.map((ed) => ({
      kind: "Academic & Education",
      title: ed.degree,
      org: ed.institution,
      period: ed.year || "Completed",
      sub: page.location || "Bangladesh",
      desc: ed.details || "Focused on software engineering principles, algorithms, system design, and practical full-stack web architecture.",
      tags: ["Engineering", "System Design"],
    })),
  ];

  const social = member.social ?? {};
  const year = new Date().getFullYear();

  const submitInquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cEmail.includes("@") || !cMessage.trim()) {
      toastErr("Please enter your name, valid email, and message.");
      return;
    }
    setCBusy(true);
    try {
      await api("/contact", "POST", {
        name: cName.trim(),
        email: cEmail.trim(),
        message: `[Direct Portfolio Inquiry for ${member.name}${cSubject.trim() ? ` — ${cSubject.trim()}` : ""}]\n\n${cMessage.trim()}`,
      });
      toastOk(`Message sent to ${firstName} & team!`);
      setCSent(true);
      setCName("");
      setCEmail("");
      setCSubject("");
      setCMessage("");
    } catch (err) {
      toastErr((err as Error).message || "Could not send message.");
    } finally {
      setCBusy(false);
    }
  };

  return (
    <div className="tp-page">
      {/* Centered Obsidian Floating Portfolio Navbar */}
      <header className="tp-topbar-wrap">
        <nav className="tp-topbar" aria-label="Portfolio navigation">
          <a href="#top" className="tp-monogram" title="Web Learn Shop">
            {monogram}
          </a>
          <div className="tp-top-links">
            <button type="button" onClick={() => scrollTo("tp-who")}>ABOUT</button>
            <button type="button" onClick={() => scrollTo("tp-skills")}>SKILLS</button>
            <button type="button" onClick={() => scrollTo("tp-services")}>SERVICES</button>
            <button type="button" onClick={() => scrollTo("tp-projects")}>PROJECTS</button>
            <button type="button" onClick={() => scrollTo("tp-timeline")}>EXPERIENCE</button>
            <button type="button" onClick={() => scrollTo("tp-certs")}>CERTIFICATES</button>
            <button type="button" onClick={() => scrollTo("tp-contact")}>CONTACT</button>
          </div>
          <a href="#top" className="tp-top-back">← Website</a>
        </nav>
      </header>

      {/* Section 0: Hero + Solar System Portrait Orbit (Ref Screenshot 5) */}
      <section id="tp-home" className="tp-hero">
        <div className="tp-wrap tp-hero-grid">
          <div style={{ minWidth: 0 }}>
            <div className="tp-eyebrow-emerald">WELCOME TO MY WORLD</div>
            <h1 className="tp-hero-name">
              <span>{leadName}</span>
              {tailName && <span className="tp-hero-name-accent">{tailName}</span>}
            </h1>
            <div className="tp-hero-role">{member.position}</div>
            <p className="tp-hero-bio">{bio}</p>

            <div className="tp-hero-metrics">
              {heroMetrics.map((m, i) => (
                <div key={i} className="tp-hero-metric">
                  <strong>{m.n}</strong>
                  <span>{m.l}</span>
                </div>
              ))}
            </div>

            <div className="tp-hero-ctas">
              {safeHref(page.cv) ? (
                <a href={safeHref(page.cv)} target="_blank" rel="noopener noreferrer" className="tp-btn-outline">
                  VIEW RESUME <span>📄</span>
                </a>
              ) : (
                <button type="button" className="tp-btn-outline" onClick={() => scrollTo("tp-certs")}>
                  VIEW CERTIFICATES <span>📄</span>
                </button>
              )}
              <button type="button" className="tp-btn-subtle" onClick={() => scrollTo("tp-contact")}>
                CONTACT ME <span>›</span>
              </button>
            </div>
          </div>

          <OrbitWidget member={member} />
        </div>
      </section>

      {/* Section 1: Who is Name? / Origin Story (Ref Screenshot 1) */}
      <section id="tp-who" className="tp-sec">
        <div className="tp-wrap tp-about-grid rv3">
          <div className="tp-about-photo">
            <img src={whoPhoto} alt={member.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
          </div>

          <div className="tp-about-body">
            <div className="tp-eyebrow-cyan">ORIGIN STORY</div>
            <h2 className="tp-h2">
              Who is <span className="tp-grad-cv">{firstName}?</span>
            </h2>
            <p className="tp-lead" style={{ whiteSpace: "pre-line" }}>{bigBio}</p>

            <div className="tp-fact-grid">
              <div className="tp-fact-tile">
                <span>📍</span>
                <span>{page.location || "Bangladesh"}</span>
              </div>
              <div className="tp-fact-tile">
                <span>🎓</span>
                <span>{education[0]?.degree || member.department}</span>
              </div>
              <div className="tp-fact-tile">
                <span>💻</span>
                <span>{member.position}</span>
              </div>
              <div className="tp-fact-tile">
                <span>⏱</span>
                <span>{member.experience || "Experienced Builder"}</span>
              </div>
              <div className="tp-fact-tile">
                <span>⚡</span>
                <span>{allSkills.slice(0, 2).join(" & ") || "Full Stack"}</span>
              </div>
              <div className="tp-fact-tile">
                <span>💡</span>
                <span>Joined {joinedYear}</span>
              </div>
            </div>

            <div>
              {safeHref(page.cv) ? (
                <a href={safeHref(page.cv)} target="_blank" rel="noopener noreferrer" className="tp-btn-cyan">
                  📄 Official CV &amp; Resume ↗
                </a>
              ) : (
                <button type="button" className="tp-btn-cyan" onClick={() => scrollTo("tp-projects")}>
                  Explore Featured Works →
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Technical Skills (Ref Screenshot 2) */}
      <section id="tp-skills" className="tp-sec">
        <div className="tp-wrap">
          <div className="tp-sec-head rv3">
            <div className="tp-eyebrow-cyan">PROFICIENCY &amp; TECH STACK</div>
            <h2 className="tp-h2">
              Technical <span className="tp-grad-cv">Skills</span>
            </h2>
            <p className="tp-sub-mono">
              A comprehensive breakdown of technologies, frameworks, and modern developer tools in my workflow.
            </p>
          </div>

          <div className="tp-filter-row rv3">
            {categories.map((cat) => {
              const count = cat === "All" ? skillCards.length : skillCards.filter((s) => s.category === cat).length;
              if (cat !== "All" && count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`tp-filter-pill ${skillFilter === cat ? "on" : ""}`}
                  onClick={() => setSkillFilter(cat)}
                >
                  <span>{cat}</span>
                  <span className="tp-filter-cnt">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="tp-grid-3 rv3">
            {visibleSkills.map((sk) => (
              <div key={sk.name} className="tp-skill-card">
                <div className="tp-skill-top">
                  <div className="tp-skill-icon">
                    <SkillIcon name={sk.name} size={22} />
                  </div>
                  <span className="tp-skill-pct">{sk.pct}%</span>
                </div>
                <strong className="tp-skill-name">{sk.name}</strong>
                <span className="tp-skill-cat">{sk.category.toUpperCase()}</span>
                <div className="tp-skill-bar">
                  <div className="tp-skill-fill" style={{ width: `${sk.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: My Services (Ref Screenshot 3) */}
      <section id="tp-services" className="tp-sec">
        <div className="tp-wrap">
          <div className="tp-sec-head rv3">
            <div className="tp-eyebrow-cyan">WHAT I OFFER</div>
            <h2 className="tp-h2">
              My <span className="tp-grad-cv">Services</span>
            </h2>
            <p className="tp-sub">Turning complex challenges into fast, scalable digital products.</p>
          </div>

          <div className="tp-grid-3 rv3">
            {services.map((sv) => (
              <div key={sv.title} className="tp-svc-card">
                <div className="tp-svc-icon" style={{ borderColor: sv.color, boxShadow: `0 0 22px -6px ${sv.color}` }}>
                  <ServiceGlyph kind={sv.icon} color={sv.color} />
                </div>
                <h3 className="tp-svc-title">{sv.title}</h3>
                <p className="tp-svc-desc">{sv.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Featured Projects (Ref Screenshot 4 — Placed below Skills!) */}
      <section id="tp-projects" className="tp-sec">
        <div className="tp-wrap">
          <div className="tp-sec-head rv3">
            <div className="tp-eyebrow-cyan">PORTFOLIO SHOWCASE</div>
            <h2 className="tp-h2">
              Featured <span className="tp-grad-cv">Projects</span>
            </h2>
            <p className="tp-sub">Click View Details on any project to open full screenshots, features, and links.</p>
          </div>

          {projects.length === 0 ? (
            <div className="tp-card" style={{ padding: 28, textAlign: "center", color: "#94a3b8" }}>
              Featured projects for {firstName} will appear here soon.
            </div>
          ) : (
            <div className="tp-grid-2 rv3">
              {projects.map((p, i) => {
                const cover = safeImg(p.image) || safeImg(p.photos?.[0]);
                const techTags = (p.tech && p.tech.length > 0 ? p.tech : allSkills.slice(0, 4)).slice(0, 5);
                return (
                  <TiltCard
                    key={i}
                    className="tp-proj-card"
                    onClick={() => {
                      window.location.hash = `${baseRoute}/project/${i}`;
                    }}
                  >
                    <div className="tp-proj-media">
                      {cover ? (
                        <img src={cover} alt={p.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="tp-proj-fallback">
                          <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#22d3ee" strokeWidth="1.5">
                            <rect x="3" y="4" width="18" height="14" rx="2" />
                            <polyline points="8 10 11 13 16 8" />
                          </svg>
                        </div>
                      )}
                      <div className="tp-proj-tags">
                        {techTags.map((t, j) => (
                          <span key={j} className="tp-proj-tag">{t.toUpperCase()}</span>
                        ))}
                      </div>
                    </div>

                    <div className="tp-proj-body">
                      <h3 className="tp-proj-title">{p.title}</h3>
                      <p className="tp-proj-desc">
                        {p.headline || p.text || p.details || "Production web solution crafted for speed, accessibility, and clean architecture."}
                      </p>

                      <div className="tp-proj-foot" onClick={(e) => e.stopPropagation()}>
                        <div className="tp-proj-links">
                          {safeHref(p.link) && (
                            <a href={safeHref(p.link)} target="_blank" rel="noopener noreferrer">
                              ↗ Live Demo
                            </a>
                          )}
                          {safeHref(p.repo) && (
                            <a href={safeHref(p.repo)} target="_blank" rel="noopener noreferrer">
                              ⌥ Source Code
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          className="tp-btn-cyan sm"
                          onClick={() => {
                            window.location.hash = `${baseRoute}/project/${i}`;
                          }}
                        >
                          View Details →
                        </button>
                      </div>
                    </div>
                  </TiltCard>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 5: Experience & Education Timeline (Ref Screenshot 6) */}
      <section id="tp-timeline" className="tp-sec">
        <div className="tp-wrap">
          <div className="tp-sec-head rv3">
            <div className="tp-eyebrow-emerald">CAREER &amp; ACADEMICS</div>
            <h2 className="tp-h2">
              Experience &amp; <span className="tp-grad-ec">Education</span>
            </h2>
          </div>

          {timelineItems.length === 0 ? (
            <div className="tp-card" style={{ padding: 28, textAlign: "center", color: "#94a3b8" }}>
              No experience or education added yet.
            </div>
          ) : (
            <div className="tp-timeline rv3">
              <div className="tp-timeline-spine" aria-hidden="true" />
              {timelineItems.map((item, idx) => {
                const side = idx % 2 === 0 ? "left" : "right";
                return (
                  <div key={idx} className={`tp-tl-row ${side}`}>
                    <div className="tp-tl-dot" aria-hidden="true" />
                    <div className="tp-tl-card">
                      <div className="tp-tl-head">
                        <span className="tp-tl-badge">{item.kind}</span>
                        <span className="tp-tl-date">{item.period}</span>
                      </div>
                      <h3 className="tp-tl-title">{item.title}</h3>
                      <div className="tp-tl-org">{item.org}</div>
                      <div className="tp-tl-sub">{item.sub}</div>
                      <div className="tp-tl-desc">{item.desc}</div>
                      {item.tags.length > 0 && (
                        <div className="tp-tl-tags">
                          {item.tags.map((tg) => (
                            <span key={tg}>{tg.toUpperCase()}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 6: Certificates (Ref Screenshot 7) */}
      <section id="tp-certs" className="tp-sec">
        <div className="tp-wrap">
          <div className="tp-sec-head rv3">
            <div className="tp-eyebrow-emerald">CREDENTIALS</div>
            <h2 className="tp-h2">
              Verified <span className="tp-grad-ec">Certificates</span>
            </h2>
          </div>

          <div className="tp-cert-stats rv3">
            <div className="tp-cert-stat">
              <span className="tp-cert-stat-ic">🏅</span>
              <strong>{certs.length}+</strong>
              <span>CERTIFICATES EARNED</span>
            </div>
            <div className="tp-cert-stat">
              <span className="tp-cert-stat-ic">🌐</span>
              <strong>{Math.max(1, new Set(certs.map((c) => c.issuer).filter(Boolean)).size)}</strong>
              <span>ACCREDITED PLATFORMS</span>
            </div>
            <div className="tp-cert-stat">
              <span className="tp-cert-stat-ic">★</span>
              <strong>100%</strong>
              <span>COMPLETION RATE</span>
            </div>
          </div>

          {certs.length === 0 ? (
            <div className="tp-card" style={{ padding: 28, textAlign: "center", color: "#94a3b8" }}>
              Certificates for {firstName} will appear here soon.
            </div>
          ) : (
            <div className="tp-grid-3 rv3">
              {certs.map((c, i) => {
                const img = safeImg(c.image);
                return (
                  <div key={i} className="tp-cert-card">
                    <div
                      className="tp-cert-media"
                      onClick={() => (img ? setCertPreview(c) : safeHref(c.link) && window.open(safeHref(c.link), "_blank"))}
                    >
                      <span className="tp-cert-chip">🛡️ CERTIFIED</span>
                      {img ? (
                        <img src={img} alt={c.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="tp-cert-typographic">
                          <span className="small muted">{c.issuer || "OFFICIAL CREDENTIAL"}</span>
                          <strong className="tp-cert-serif">{c.title}</strong>
                        </div>
                      )}
                    </div>

                    <div className="tp-cert-body">
                      <div className="tp-cert-issuer">{c.issuer || "ACCREDITED INSTITUTION"}</div>
                      <h3 className="tp-cert-title">{c.title}</h3>
                      <div className="tp-cert-meta">
                        <div>
                          <span>ISSUE DATE</span>
                          <strong>{c.year || "Verified"}</strong>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span>STATUS</span>
                          <strong>AUTHENTICATED</strong>
                        </div>
                      </div>

                      {img ? (
                        <button type="button" className="tp-cert-btn" onClick={() => setCertPreview(c)}>
                          VIEW CERTIFICATE 👁
                        </button>
                      ) : safeHref(c.link) ? (
                        <a href={safeHref(c.link)} target="_blank" rel="noopener noreferrer" className="tp-cert-btn">
                          VIEW CERTIFICATE ↗
                        </a>
                      ) : (
                        <button type="button" className="tp-cert-btn" disabled style={{ opacity: 0.6 }}>
                          VERIFIED CREDENTIAL
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 7: Get In Touch (Ref Screenshot 8) */}
      <section id="tp-contact" className="tp-sec">
        <div className="tp-wrap">
          <div className="tp-sec-head rv3">
            <h2 className="tp-contact-title">
              GET IN <span className="tp-contact-italic">TOUCH</span>
            </h2>
            <p className="tp-sub">
              Have a vision or project in mind? Reach out and let’s craft something exceptional together.
            </p>
          </div>

          <div className="tp-contact-grid rv3">
            <form className="tp-contact-form" onSubmit={submitInquiry}>
              <div className="tp-form-2col">
                <label className="tp-field">
                  <span>YOUR NAME *</span>
                  <input
                    type="text"
                    required
                    placeholder={member.name}
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                  />
                </label>
                <label className="tp-field">
                  <span>EMAIL ADDRESS *</span>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                  />
                </label>
              </div>
              <label className="tp-field">
                <span>SUBJECT *</span>
                <input
                  type="text"
                  required
                  placeholder="Project Inquiry / Collaboration"
                  value={cSubject}
                  onChange={(e) => setCSubject(e.target.value)}
                />
              </label>
              <label className="tp-field">
                <span>YOUR MESSAGE *</span>
                <textarea
                  rows={4}
                  required
                  placeholder="Tell me about your vision, timeline, and requirements..."
                  value={cMessage}
                  onChange={(e) => setCMessage(e.target.value)}
                />
              </label>
              <button type="submit" className="tp-send-btn" disabled={cBusy}>
                {cBusy ? "SENDING..." : cSent ? "MESSAGE SENT ✓" : "SEND MESSAGE ✈"}
              </button>
            </form>

            <div className="tp-contact-info">
              <div className="tp-info-card">
                <div className="tp-info-ic" style={{ color: "#a78bfa" }}>📍</div>
                <div>
                  <span className="tp-info-lbl">OFFICE LOCATION</span>
                  <strong className="tp-info-val">{page.location || "Bangladesh"}</strong>
                  <span className="tp-info-sub">Bespoke digital solutions delivered worldwide.</span>
                </div>
              </div>

              <div className="tp-info-card">
                <div className="tp-info-ic" style={{ color: "#38bdf8" }}>✉️</div>
                <div>
                  <span className="tp-info-lbl">DIRECT INQUIRIES</span>
                  <strong className="tp-info-val">
                    {member.email ? (
                      <a href={`mailto:${member.email}`}>{member.email}</a>
                    ) : (
                      <a href="#/contact">Via Web Learn Shop</a>
                    )}
                  </strong>
                  <span className="tp-info-sub">Available for select collaborations.</span>
                </div>
              </div>

              <div className="tp-info-card">
                <div className="tp-info-ic" style={{ color: "#34d399" }}>💬</div>
                <div>
                  <span className="tp-info-lbl">WHATSAPP &amp; PHONE DIRECT</span>
                  <strong className="tp-info-val">
                    {member.whatsapp && member.whatsapp.replace(/\D/g, "") ? (
                      <a
                        href={`https://wa.me/${member.whatsapp.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {member.whatsapp} (WhatsApp)
                      </a>
                    ) : member.phone ? (
                      <a href={`tel:${member.phone.replace(/\s+/g, "")}`}>{member.phone}</a>
                    ) : (
                      <a href="#/contact">Request Call Back</a>
                    )}
                  </strong>
                  <span className="tp-info-sub">Instant reply for priority discussions.</span>
                </div>
              </div>

              {(safeHref(member.portfolio) ||
                safeHref(social.github) ||
                safeHref(social.linkedin) ||
                safeHref(social.facebook) ||
                safeHref(social.x || social.twitter) ||
                safeHref(social.instagram) ||
                social.telegram) && (
                <div className="tp-socials-bar">
                  {safeHref(member.portfolio) && (
                    <a href={safeHref(member.portfolio)} target="_blank" rel="noopener noreferrer">🌐 Portfolio</a>
                  )}
                  {safeHref(social.github) && (
                    <a href={safeHref(social.github)} target="_blank" rel="noopener noreferrer">⌥ GitHub</a>
                  )}
                  {safeHref(social.linkedin) && (
                    <a href={safeHref(social.linkedin)} target="_blank" rel="noopener noreferrer">in LinkedIn</a>
                  )}
                  {safeHref(social.facebook) && (
                    <a href={safeHref(social.facebook)} target="_blank" rel="noopener noreferrer">f Facebook</a>
                  )}
                  {safeHref(social.x || social.twitter) && (
                    <a href={safeHref(social.x || social.twitter)} target="_blank" rel="noopener noreferrer">𝕏 X / Twitter</a>
                  )}
                  {safeHref(social.instagram) && (
                    <a href={safeHref(social.instagram)} target="_blank" rel="noopener noreferrer">📸 Instagram</a>
                  )}
                  {social.telegram && (
                    <a
                      href={
                        safeHref(social.telegram) ||
                        `https://t.me/${String(social.telegram).replace(/^@/, "").trim()}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ✈️ Telegram
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {certPreview && safeImg(certPreview.image) && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setCertPreview(null)}>
          <div className="tp-card modal-card" onClick={(e) => e.stopPropagation()} style={{ display: "grid", gap: 14, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <strong style={{ color: "#f8fafc" }}>🏅 {certPreview.title}</strong>
              <button type="button" className="tp-btn-subtle" style={{ padding: "6px 12px" }} onClick={() => setCertPreview(null)} aria-label="Close">✕</button>
            </div>
            <img
              src={safeImg(certPreview.image)}
              alt={certPreview.title}
              style={{ width: "100%", maxHeight: "72vh", objectFit: "contain", borderRadius: 12 }}
            />
          </div>
        </div>
      )}

      <footer className="tp-footer">
        <div className="tp-wrap tp-footer-in">
          <span>© {year} {member.name} · Web Learn Shop</span>
          <div style={{ display: "flex", gap: 16 }}>
            <button type="button" className="tp-foot-top" onClick={() => scrollTo("tp-home")}>Back to top ↑</button>
            <a href="#top">Agency Website</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
