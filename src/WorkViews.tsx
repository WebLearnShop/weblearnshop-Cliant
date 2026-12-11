import { useEffect, useMemo, useState } from "react";
import { api, safeHref, safeImg } from "./api";
import NavAccount from "./NavAccount";
import ThemeToggle from "./ThemeToggle";
import shopbdImg from "./assets/images/hero_mobile_commerce_1796336475280.jpg";
import schoolPortalImg from "./assets/images/project_schoolportal_1796336784778.jpg";
import foodRushImg from "./assets/images/project_foodrush_1796336784475.jpg";
import parcelTrackImg from "./assets/images/hero_web_architecture_1796336475311.jpg";

export type WorkFeature = {
  title: string;
  description: string;
  image?: string;
};

export type WorkItem = {
  name: string;
  headline?: string;
  tag: string;
  text: string;
  details?: string;
  coverImage?: string;
  images?: string[];
  client?: string;
  timeline?: string;
  stack?: string[];
  challenge?: string;
  solution?: string;
  url?: string;
  liveUrl?: string;
  githubUrl?: string;
  otherUrl?: string;
  otherLabel?: string;
  features?: WorkFeature[];
};

export const DEFAULT_WORK: WorkItem[] = [
  {
    name: "ShopBD",
    headline: "Full-stack multi-vendor e-commerce platform with local payment & live order tracking",
    tag: "E-commerce",
    coverImage: shopbdImg,
    images: [shopbdImg, parcelTrackImg],
    text: "Online store with cart, bKash checkout, and live order tracking.",
    details:
      "ShopBD is a high-conversion e-commerce storefront engineered for fast mobile browsing in Bangladesh. It brings together real-time cart sync, variant stock control, bKash/Nagad checkout workflows, automated SMS/email order receipts, and a unified seller + customer order portal.",
    client: "DhakaCraft Store",
    timeline: "4 weeks",
    stack: ["Next.js", "TypeScript", "Node.js", "PostgreSQL"],
    challenge: "Manual order taking over social DMs caused stock mismatches and slow checkout.",
    solution: "Built a mobile-first storefront with real-time inventory, bKash/Nagad flow, and order status portal.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    otherUrl: "https://figma.com",
    otherLabel: "UI Case Study",
    features: [
      {
        title: "One-Page bKash & Card Checkout",
        description: "Streamlined mobile checkout with instant coupon validation, delivery zone calculation, and order confirmation.",
        image: shopbdImg,
      },
      {
        title: "Live Order & Courier Tracking",
        description: "Customers track order packing, dispatch, and delivery status updates directly inside their account dashboard.",
        image: parcelTrackImg,
      },
    ],
  },
  {
    name: "SchoolPortal",
    headline: "Unified academic management portal for results, attendance, notices & fee receipts",
    tag: "Web App",
    coverImage: schoolPortalImg,
    images: [schoolPortalImg],
    text: "Student results, attendance, and notice management system.",
    details:
      "SchoolPortal connects principals, teachers, students, and guardians in one role-based web portal. Teachers enter marks & daily attendance in seconds, while parents view term report cards, pinned campus notices, and printable fee receipts from any phone.",
    client: "GreenLeaf Academy",
    timeline: "3 weeks",
    stack: ["React", "Express", "TypeScript", "MongoDB"],
    challenge: "Parents and teachers needed one fast portal to check term grades and school notices.",
    solution: "Delivered role-based portals for teachers and students with printable grade sheets and instant alerts.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "Automated Grade & Transcript Builder",
        description: "Calculates subject GPAs automatically and exports clean printable term mark sheets.",
        image: schoolPortalImg,
      },
      {
        title: "Role-Based Teacher & Student Views",
        description: "Separate permissions keep exam editing locked to faculty while giving students instant read access.",
      },
    ],
  },
  {
    name: "FoodRush",
    headline: "Interactive restaurant storefront with smart digital menu & instant table booking",
    tag: "Landing Page",
    coverImage: foodRushImg,
    images: [foodRushImg],
    text: "Restaurant website with interactive digital menu and table booking.",
    details:
      "FoodRush turns a traditional static restaurant site into an interactive dining experience. Guests filter dishes by spice level or dietary preference, preview chef specials, and reserve tables or order combos in under 30 seconds.",
    client: "FoodRush Kitchen",
    timeline: "10 days",
    stack: ["React", "Tailwind CSS", "Vite"],
    challenge: "Static PDF menus were hard to read on phones and lacked direct reservation options.",
    solution: "Designed an appetizing high-speed menu showcase with category filters and instant WhatsApp booking.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "Filterable Digital Menu",
        description: "Instant category tabs and combo highlights optimized for smooth touch scrolling on mobile.",
        image: foodRushImg,
      },
      {
        title: "One-Tap Table Reservation",
        description: "Real-time guest count, time-slot selection, and instant confirmation message.",
      },
    ],
  },
  {
    name: "ParcelTrack",
    headline: "Real-time courier & fleet dispatch dashboard with barcode scan updates",
    tag: "SaaS",
    coverImage: parcelTrackImg,
    images: [parcelTrackImg],
    text: "Courier merchant portal with parcel tracking and COD ledger.",
    details:
      "ParcelTrack helps regional logistics providers manage merchant pickups, rider routes, and cash-on-delivery settlements without spreadsheet errors.",
    client: "SwiftCourier BD",
    timeline: "6 weeks",
    stack: ["React", "Express", "WebSockets", "Redis"],
    challenge: "Merchants constantly called support asking where parcels were and when COD payouts cleared.",
    solution: "Launched real-time parcel timeline links and automated weekly COD payout statements.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "Public Tracking Timeline",
        description: "Clean parcel status timeline shareable with buyers right after dispatch.",
        image: parcelTrackImg,
      },
      {
        title: "Automated COD Settlement",
        description: "Calculates delivery charges and generates downloadable merchant payout sheets.",
      },
    ],
  },
  {
    name: "ClinicCare",
    headline: "Doctor appointment scheduling, digital prescription & patient portal platform",
    tag: "Web App",
    text: "Clinic booking and patient medical record portal.",
    details:
      "ClinicCare streamlines outpatient booking and follow-up visits for busy medical centers. Patients book slots online, receive instant visit reminders, and download verified PDF prescriptions directly from their portal.",
    client: "Metro Health Clinic",
    timeline: "5 weeks",
    stack: ["React", "Node.js", "TypeScript", "PostgreSQL"],
    challenge: "Long front-desk phone queues and misplaced paper prescriptions frustrated returning patients.",
    solution: "Built doctor shift calendars, token queues, and searchable digital visit summaries.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "Smart Slot & Queue Manager",
        description: "Prevents double-booking across departments and displays live queue tokens in waiting rooms.",
      },
      {
        title: "Digital Prescription Archive",
        description: "Stores lab reports and doctor notes securely per patient profile for instant access.",
      },
    ],
  },
  {
    name: "FitPulse",
    headline: "Cross-platform fitness coaching app with workout logs & habit streaks",
    tag: "Mobile App",
    text: "Mobile workout planner and nutrition tracking companion.",
    details:
      "FitPulse pairs personalized training blocks with daily habit streaks and coach check-ins so members stay consistent every week.",
    client: "Pulse Studio",
    timeline: "5 weeks",
    stack: ["React Native", "TypeScript", "Node.js"],
    challenge: "Gym members dropped off after week 2 because spreadsheets were hard to log during workouts.",
    solution: "Built a clean 1-tap set logger with rest timers and weekly coach feedback.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "One-Tap Set & Rep Logger",
        description: "Fast mobile workout logging with built-in rest countdowns and personal-record alerts.",
      },
      {
        title: "Coach Progress Reviews",
        description: "Weekly visual check-in summaries with weight, streak, and workout completion metrics.",
      },
    ],
  },
  {
    name: "NovaEstate",
    headline: "Interactive real-estate property showcase with map filters & virtual tour booking",
    tag: "Landing Page",
    text: "Luxury property showcase with neighborhood insights and viewing requests.",
    details:
      "NovaEstate presents residential developments with crisp floorplan galleries, EMI calculators, and direct sales advisor booking.",
    client: "Nova Developments",
    timeline: "2 weeks",
    stack: ["React", "TypeScript", "Vite"],
    challenge: "Static brochure PDFs failed to convert mobile visitors looking for apartment availability.",
    solution: "Created an interactive unit browser with instant viewing appointment requests.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "Interactive Floorplan Gallery",
        description: "High-resolution unit layouts with room dimensions and natural light orientation details.",
      },
      {
        title: "Instant Viewing Booking",
        description: "Prospective buyers pick their preferred date and apartment size in two clicks.",
      },
    ],
  },
  {
    name: "LearnHub",
    headline: "Online course marketplace with video lessons, quizzes & verified certificates",
    tag: "E-commerce",
    text: "Course platform with cohort enrollments and student progress certificates.",
    details:
      "LearnHub enables instructors to launch structured cohorts with drip lessons, graded assignments, and shareable completion certificates.",
    client: "SkillForge Academy",
    timeline: "4 weeks",
    stack: ["Next.js", "TypeScript", "Node.js", "Stripe"],
    challenge: "Instructors juggled separate video links, Google Forms, and manual PDF certificates.",
    solution: "Unified enrollment checkout, video lesson tracking, and automated certificate verification in one app.",
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    features: [
      {
        title: "Lesson Progress & Quiz Engine",
        description: "Tracks module completion and unlocks final assessments automatically.",
      },
      {
        title: "Verified Digital Certificates",
        description: "Generates unique verification URLs for every graduate.",
      },
    ],
  },
];

let pendingProjectInquiry = "";

export function setPendingProjectInquiry(msg: string) {
  pendingProjectInquiry = msg;
}

export function consumePendingProjectInquiry(): string {
  const v = pendingProjectInquiry;
  pendingProjectInquiry = "";
  return v;
}

export function workSlug(name: string, index?: number): string {
  const base = String(name ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `project-${(index ?? 0) + 1}`;
}

export function getWorkPhotos(w: WorkItem): string[] {
  return [w.coverImage, ...(w.images ?? [])]
    .map((s) => safeImg(s))
    .filter((s, idx, arr) => Boolean(s) && arr.indexOf(s) === idx);
}

let lastWorkReturnHash = "#work";

export function openWorkDetail(w: WorkItem, index?: number) {
  lastWorkReturnHash = window.location.hash.startsWith("#/projects") ? "#/projects" : "#work";
  window.location.hash = `#/project/${encodeURIComponent(workSlug(w.name, index))}`;
}

export function WorkCard({ work, index, className }: { work: WorkItem; index?: number; className?: string }) {
  const photos = getWorkPhotos(work);
  const cover = photos[0] || "";
  const headline = work.headline?.trim() || work.text;

  return (
    <article
      className={`work-card${className ? ` ${className}` : ""}`}
      tabIndex={0}
      role="button"
      onClick={() => openWorkDetail(work, index)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openWorkDetail(work, index);
        }
      }}
    >
      <div className="work-cover">
        {cover ? (
          <img src={cover} alt={work.name} loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <div className="work-cover-fallback" aria-hidden="true">
            <div className="work-win-dots">
              <span />
              <span />
              <span />
            </div>
            <svg viewBox="0 0 360 175" width="84%" height="66%" fill="none">
              <rect x="10" y="8" width="340" height="158" rx="14" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
              <rect x="26" y="24" width="88" height="126" rx="10" fill="var(--bg2)" stroke="var(--line)" strokeWidth="1" />
              <circle cx="52" cy="46" r="10" fill="var(--ac)" opacity="0.65" />
              <rect x="38" y="68" width="64" height="8" rx="4" fill="var(--ac2)" opacity="0.45" />
              <rect x="38" y="84" width="52" height="7" rx="3.5" fill="var(--mut)" opacity="0.3" />
              <rect x="38" y="99" width="58" height="7" rx="3.5" fill="var(--mut)" opacity="0.3" />
              <rect x="128" y="24" width="206" height="58" rx="10" fill="var(--bg2)" stroke="var(--line)" strokeWidth="1" />
              <path d="M144 68 L176 48 L208 58 L244 36 L282 46 L316 32" stroke="var(--ac2)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="128" y="92" width="98" height="58" rx="10" fill="var(--bg2)" stroke="var(--line)" strokeWidth="1" />
              <rect x="236" y="92" width="98" height="58" rx="10" fill="var(--bg2)" stroke="var(--line)" strokeWidth="1" />
              <rect x="142" y="108" width="44" height="8" rx="4" fill="var(--ac)" opacity="0.45" />
              <rect x="142" y="124" width="66" height="12" rx="4" fill="var(--mut)" opacity="0.25" />
              <rect x="250" y="108" width="44" height="8" rx="4" fill="var(--ac2)" opacity="0.45" />
              <rect x="250" y="124" width="66" height="12" rx="4" fill="var(--mut)" opacity="0.25" />
            </svg>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="work-cover-badge">{work.tag}</span>
              <strong>{work.name}</strong>
            </div>
          </div>
        )}
        {photos.length > 1 && (
          <span className="work-photo-count">🖼 {photos.length} photos</span>
        )}
      </div>

      <div className="work-card-body">
        <div className="work-card-meta">
          {[work.tag, ...(work.stack ?? []).slice(0, 3)].filter(Boolean).join(" • ")}
        </div>
        <h3 className="work-card-title">{work.name}</h3>
        {headline && <p className="work-card-headline">{headline}</p>}
      </div>
    </article>
  );
}

export function SubPageNav({ backLabel = "← Website", backHref = "#top" }: { backLabel?: string; backHref?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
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
          <a href={backHref} className="btn ghost sm">
            {backLabel}
          </a>
          <a href="#/pricing" className="btn ghost sm">
            Pricing
          </a>
          <a href="#/projects" className="btn ghost sm">
            All Projects
          </a>
          <a href="#/faq" className="btn ghost sm">
            FAQ
          </a>
          <a href="#/contact" className="btn ghost sm">
            Contact
          </a>
          <a href="#/jobs" className="join-link">
            Job Portal
          </a>
          <NavAccount />
          <div onClick={(e) => e.stopPropagation()} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}

export function ProjectsAllPage() {
  const [workList, setWorkList] = useState<WorkItem[]>(DEFAULT_WORK);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    api<{ work?: WorkItem[] }>("/content")
      .then((res) => {
        if (res?.work?.length) setWorkList(res.work);
      })
      .catch(() => {});
  }, []);

  const cats = useMemo(() => ["All", ...Array.from(new Set(workList.map((w) => w.tag).filter(Boolean)))], [workList]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return workList.filter((w) => {
      if (cat !== "All" && w.tag !== cat) return false;
      if (!query) return true;
      const hay = `${w.name} ${w.headline ?? ""} ${w.tag} ${w.text} ${(w.stack ?? []).join(" ")}`.toLowerCase();
      return hay.includes(query);
    });
  }, [workList, cat, q]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - visible.length);

  return (
    <div className="full-page-shell">
      <SubPageNav backLabel="← Website" backHref="#work" />

      <section className="sec sec-alt" style={{ padding: "52px 0 38px" }}>
        <div className="wrap">
          <div className="kicker">Portfolio Archive · {workList.length} Projects</div>
          <h1 style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)", marginBottom: 10 }}>All Projects</h1>
          <p className="muted" style={{ maxWidth: "60ch", margin: "0 0 22px" }}>
            Explore our complete engineering &amp; design work. Click any project to open its full case study, photo gallery, links, and features.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
            <div className="tabs" style={{ marginBottom: 0 }}>
              {cats.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={cat === c ? "on" : ""}
                  onClick={() => {
                    setCat(c);
                    setVisibleCount(6);
                  }}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="field" style={{ minWidth: 240, maxWidth: 320, width: "100%" }}>
              <input
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setVisibleCount(6);
                }}
                placeholder="Search projects, tech stack..."
                aria-label="Search projects"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="sec">
        <div className="wrap">
          {visible.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 36 }}>
              <h3>No matching projects found</h3>
              <p className="muted">Try another category or clear your search filter.</p>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setCat("All");
                  setQ("");
                }}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="work-grid-2">
                {visible.map((w, idx) => (
                  <WorkCard key={w.name + idx} work={w} index={workList.indexOf(w)} />
                ))}
              </div>

              {remaining > 0 && (
                <div className="work-show-more-wrap">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setVisibleCount((c) => c + 4)}
                  >
                    Show More ({remaining} remaining) ↓
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export function ProjectDetailPage({ slug }: { slug: string }) {
  const [workList, setWorkList] = useState<WorkItem[]>(DEFAULT_WORK);
  const [loaded, setLoaded] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);

  useEffect(() => {
    setActivePhoto(0);
    api<{ work?: WorkItem[] }>("/content")
      .then((res) => {
        if (res?.work?.length) setWorkList(res.work);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [slug]);

  const projectIndex = useMemo(
    () => workList.findIndex((w, i) => workSlug(w.name, i) === slug),
    [workList, slug]
  );
  const project = projectIndex >= 0 ? workList[projectIndex] : null;

  if (!project && loaded) {
    return (
      <div className="full-page-shell">
        <SubPageNav backLabel="← All Projects" backHref="#/projects" />
        <main className="sec">
          <div className="wrap" style={{ maxWidth: 620, textAlign: "center" }}>
            <div className="card" style={{ padding: 40, display: "grid", gap: 14 }}>
              <h2>Project not found</h2>
              <p className="muted">This project may have been moved or renamed.</p>
              <div>
                <a href="#/projects" className="btn">
                  Browse All Projects →
                </a>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="full-page-shell">
        <SubPageNav backLabel="← All Projects" backHref="#/projects" />
        <main className="sec">
          <div className="wrap">
            <div className="card" style={{ padding: 36, textAlign: "center" }}>Loading project…</div>
          </div>
        </main>
      </div>
    );
  }

  const allPhotos = getWorkPhotos(project);
  const safeIdx = Math.min(activePhoto, Math.max(0, allPhotos.length - 1));
  const liveHref = safeHref(project.liveUrl || project.url);
  const githubHref = safeHref(project.githubUrl);
  const otherHref = safeHref(project.otherUrl);
  const feats = (project.features ?? []).filter((f) => f && (f.title || f.description || f.image));
  const related = workList
    .map((w, i) => ({ w, i }))
    .filter(({ i }) => i !== projectIndex)
    .slice(0, 2);

  const requestSimilar = () => {
    setPendingProjectInquiry(
      `Hi team, I'm interested in building a project similar to "${project.name}" (${project.tag}).\n\nDetails: `
    );
    window.location.hash = "#/contact";
  };

  return (
    <div className="full-page-shell">
      <SubPageNav backLabel="← Website" backHref="#top" />

      <main className="work-page-main">
        <div className="wrap" style={{ display: "grid", gap: 32 }}>
          <div className="work-page-breadcrumb">
            <a href={lastWorkReturnHash} className="btn ghost sm">
              ← Back
            </a>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="svc-cat">{project.tag}</span>
              {project.client && <span className="chip">Client: {project.client}</span>}
              {project.timeline && <span className="chip">⏱ {project.timeline}</span>}
            </div>
          </div>

          {/* 1. First: Full Project Photo Showcase & All Project Pictures */}
          {allPhotos.length > 0 ? (
            <section className="work-gallery" aria-label="Project photos">
              <div className="work-page-hero-photo">
                <img src={allPhotos[safeIdx]} alt={`${project.name} preview ${safeIdx + 1}`} referrerPolicy="no-referrer" />
                {allPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="work-gal-nav prev"
                      onClick={() => setActivePhoto((safeIdx - 1 + allPhotos.length) % allPhotos.length)}
                      aria-label="Previous photo"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="work-gal-nav next"
                      onClick={() => setActivePhoto((safeIdx + 1) % allPhotos.length)}
                      aria-label="Next photo"
                    >
                      ›
                    </button>
                    <span className="work-gal-counter">
                      {safeIdx + 1} / {allPhotos.length}
                    </span>
                  </>
                )}
              </div>

              {allPhotos.length > 1 && (
                <div className="work-page-thumbs">
                  {allPhotos.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`work-gal-thumb ${idx === safeIdx ? "on" : ""}`}
                      onClick={() => setActivePhoto(idx)}
                      aria-label={`View photo ${idx + 1}`}
                    >
                      <img src={imgUrl} alt={`${project.name} gallery ${idx + 1}`} referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <div className="work-cover work-page-hero-empty">
              <div className="work-cover-fallback" aria-hidden="true">
                <div className="work-win-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="work-cover-badge">{project.tag}</span>
                <strong>{project.name}</strong>
              </div>
            </div>
          )}

          {/* 2. Directly below photos: Name, Headline, Full Details, Live/GitHub/Other Links */}
          <section className="card work-page-overview">
            <div>
              <div className="work-card-meta" style={{ marginBottom: 8 }}>
                {[project.tag, ...(project.stack ?? [])].filter(Boolean).join(" • ")}
              </div>
              <h1 style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)", marginBottom: 10 }}>{project.name}</h1>
              {(project.headline || project.text) && (
                <p className="work-page-headline">{project.headline || project.text}</p>
              )}
            </div>

            <p className="work-detail-desc">{project.details?.trim() || project.text}</p>

            {(project.challenge || project.solution) && (
              <div className="fgrid">
                {project.challenge && (
                  <div className="small" style={{ padding: 16, borderRadius: 14, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                    <strong style={{ display: "block", marginBottom: 6 }}>Challenge</strong>
                    <span className="muted">{project.challenge}</span>
                  </div>
                )}
                {project.solution && (
                  <div className="small" style={{ padding: 16, borderRadius: 14, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                    <strong style={{ display: "block", marginBottom: 6 }}>Solution</strong>
                    <span className="muted">{project.solution}</span>
                  </div>
                )}
              </div>
            )}

            {project.stack && project.stack.length > 0 && (
              <div className="chips">
                {project.stack.map((st) => (
                  <span key={st} className="chip">{st}</span>
                ))}
              </div>
            )}

            <div className="work-links-bar">
              {liveHref && (
                <a href={liveHref} target="_blank" rel="noopener noreferrer" className="btn">
                  🌐 Live Link ↗
                </a>
              )}
              {githubHref && (
                <a href={githubHref} target="_blank" rel="noopener noreferrer" className="btn ghost">
                  💻 GitHub ↗
                </a>
              )}
              {otherHref && (
                <a href={otherHref} target="_blank" rel="noopener noreferrer" className="btn ghost">
                  🔗 {project.otherLabel?.trim() || "Other Link"} ↗
                </a>
              )}
              <button type="button" className="btn ghost" onClick={requestSimilar}>
                Request similar project →
              </button>
            </div>
          </section>

          {/* 3. Below that: Project Features Showcase (each with optional photo, title, description) */}
          {feats.length > 0 && (
            <section className="work-page-features">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
                <div>
                  <h2 style={{ marginBottom: 4 }}>Project Features</h2>
                  <p className="muted small" style={{ margin: 0 }}>Key capabilities built into {project.name}.</p>
                </div>
                <span className="chip">{feats.length} features</span>
              </div>

              <div className="work-feats-grid">
                {feats.map((feat, fIdx) => {
                  const fImg = safeImg(feat.image);
                  return (
                    <article key={fIdx} className="work-feat-card">
                      {fImg && (
                        <div className="work-feat-img">
                          <img src={fImg} alt={feat.title || `Feature ${fIdx + 1}`} loading="lazy" referrerPolicy="no-referrer" />
                        </div>
                      )}
                      <div className="work-feat-body">
                        <h4>{feat.title || `Feature ${fIdx + 1}`}</h4>
                        {feat.description && (
                          <p className="muted small" style={{ margin: 0 }}>
                            {feat.description}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* More Projects footer */}
          {related.length > 0 && (
            <section className="work-page-more">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
                <h2 style={{ margin: 0 }}>More Projects</h2>
                <a href="#/projects" className="btn ghost sm">
                  Show All Projects →
                </a>
              </div>
              <div className="work-grid-2">
                {related.map(({ w, i }) => (
                  <WorkCard key={w.name + i} work={w} index={i} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
