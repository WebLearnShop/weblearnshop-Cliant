import { useEffect, useMemo, useState } from "react";
import { api, safeHref, Settings } from "./api";
import About, { AboutContent } from "./About";
import { initCounters, initReveals, initScrollProgress } from "./effects";
import { Qa } from "./Faq";
import HeroSlider from "./HeroSlider";
import { LangToggle, useLang } from "./i18n";
import NavAccount from "./NavAccount";
import { Plan } from "./Pricing";
import Services, { Svc } from "./Services";
import ThemeToggle from "./ThemeToggle";
import Typewriter from "./Typewriter";
import { DEFAULT_WORK, WorkCard, WorkFeature, WorkItem } from "./WorkViews";

export type { WorkFeature, WorkItem };
export { DEFAULT_WORK };

export type TestimonialItem = {
  name: string;
  role: string;
  quote: string;
  project: string;
  rating?: number;
};

type ContentPayload = {
  hero?: { prefix?: string; words?: string[]; text?: string };
  about?: Partial<AboutContent>;
  services?: Svc[];
  pricing?: Plan[];
  faq?: Qa[];
  work?: WorkItem[];
  testimonials?: TestimonialItem[];
};

type TeamSummary = {
  id: string;
  name: string;
  photo?: string;
  position: string;
  department: string;
};

const DEFAULT_CFG: Settings = {
  siteName: "Web Learn Shop",
  tagline: "",
  email: "hello@yourteam.com",
  phone: "+880 1XXX-XXXXXX",
  address: "Dhaka, Bangladesh",
  hours: "",
  facebook: "",
  linkedin: "",
  github: "",
  whatsapp: "",
};

const DEFAULT_WORDS = [
  "beautiful websites",
  "powerful web apps",
  "online shops that sell",
  "mobile apps people love",
  "your dream project",
];

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    name: "Tariqul Islam",
    role: "Founder, DhakaCraft Store",
    project: "ShopBD E-commerce",
    rating: 5,
    quote: "They launched our online store faster than expected, and tracking milestones & invoices inside the client portal kept everything stress-free.",
  },
  {
    name: "Sadia Rahman",
    role: "Principal, GreenLeaf Academy",
    project: "SchoolPortal Web App",
    rating: 5,
    quote: "Clean design, clear communication, and zero technical headaches. Our teachers and students adapted to the portal on day one.",
  },
  {
    name: "Kamrul Hasan",
    role: "Managing Partner, Bengal Logistics",
    project: "Corporate Website & SEO",
    rating: 5,
    quote: "Page load speed jumped dramatically and organic search inquiries doubled within two months of launch.",
  },
];

export default function App() {
  const { t, lang } = useLang();
  const [content, setContent] = useState<ContentPayload>({});
  const [crew, setCrew] = useState<TeamSummary[]>([]);
  const [crewLoaded, setCrewLoaded] = useState(false);
  const [cfg, setCfg] = useState<Settings>(DEFAULT_CFG);
  const [menuOpen, setMenuOpen] = useState(false);

  const [workCat, setWorkCat] = useState("All");
  const [mobileWorkExpanded, setMobileWorkExpanded] = useState(false);
  const [testiIdx, setTestiIdx] = useState(0);
  const [testiPaused, setTestiPaused] = useState(false);

  useEffect(() => {
    const h = window.location.hash.replace(/^#/, "");
    if (h && !h.startsWith("/")) {
      window.setTimeout(() => {
        document.getElementById(h)?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }

    api<ContentPayload>("/content")
      .then((res) => {
        if (res && typeof res === "object") setContent(res);
      })
      .catch(() => {});

    api<TeamSummary[]>("/team")
      .then((res) => {
        if (Array.isArray(res)) setCrew(res);
      })
      .catch(() => {})
      .finally(() => setCrewLoaded(true));

    api<Partial<Settings>>("/settings")
      .then((res) => {
        if (res && typeof res === "object") setCfg((prev) => ({ ...prev, ...res }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cleanProg = initScrollProgress();
    const cleanCnt = initCounters();
    const cleanRev = initReveals();
    return () => {
      cleanProg();
      cleanCnt();
      cleanRev();
    };
  }, [crewLoaded, crew.length]);

  const heroPrefix = content.hero?.prefix?.trim() || "We turn ideas into";
  const heroWords = (content.hero?.words ?? []).map((w) => w.trim()).filter(Boolean);
  const words = heroWords.length ? heroWords : DEFAULT_WORDS;
  const heroText =
    content.hero?.text?.trim() ||
    "Web Learn Shop is a team of builders crafting fast, modern and reliable websites, courses and web apps with React, TypeScript and Node.js.";

  const workList = content.work?.length ? content.work : DEFAULT_WORK;
  const workCats = useMemo(() => ["All", ...Array.from(new Set(workList.map((w) => w.tag).filter(Boolean)))], [workList]);
  const filteredWork = workCat === "All" ? workList : workList.filter((w) => w.tag === workCat);

  const testimonials = content.testimonials?.length ? content.testimonials : DEFAULT_TESTIMONIALS;

  useEffect(() => {
    if (testiPaused || testimonials.length <= 1) return;
    const id = window.setInterval(() => {
      setTestiIdx((i) => (i + 1) % testimonials.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [testiPaused, testimonials.length]);

  const activeTestiIdx = testimonials.length ? testiIdx % testimonials.length : 0;
  const activeTesti = testimonials[activeTestiIdx];

  const waDigits = (cfg.whatsapp || "").replace(/\D/g, "");
  const year = new Date().getFullYear();
  const initials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");

  return (
    <div id="top">
      <div className="sprog" />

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
            ☰
          </button>

          <nav className={`nav-links ${menuOpen ? "open" : ""}`} onClick={() => setMenuOpen(false)}>
            <a href="#services">{t("nav.services")}</a>
            <a href="#/pricing">{t("nav.pricing")}</a>
            <a href="#work">{t("nav.work")}</a>
            <a href="#team">{t("nav.team")}</a>
            <a href="#/faq">FAQ</a>
            <a href="#/contact">{t("nav.contact")}</a>
            <a href="#/jobs" className="join-link">
              {t("nav.join")}
            </a>
            <NavAccount />
            <div onClick={(e) => e.stopPropagation()} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <LangToggle compact />
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="wrap hero-grid">
          <div>
            <div className="kicker">
              {lang === "bn" ? "ওয়েব ডেভেলপমেন্ট টিম ও একাডেমি · বাংলাদেশ" : "Web Development Team · Bangladesh"}
            </div>
            <h1 className="hero-title-stable">
              <span className="hero-prefix-line">{heroPrefix}</span>
              <span className="hero-typed-stage">
                {words.map((w, idx) => (
                  <span key={idx} className="hero-title-sizer" aria-hidden="true">
                    <em><span className="tw-word-sizer">{w}</span></em>.
                  </span>
                ))}
                <span className="hero-title-live">
                  <em><Typewriter words={words} /></em>.
                </span>
              </span>
            </h1>
            <p className="hero-lead">{heroText}</p>
            <div className="hero-actions">
              <a href="#/contact" className="btn">
                {t("hero.ctaPrimary")}
              </a>
              <a href="#work" className="btn ghost">
                {t("hero.ctaWork")}
              </a>
            </div>
          </div>
          <HeroSlider />
        </div>
      </section>

      <div className="wrap stats rv">
        <div className="stat-box">
          <strong data-count="30" data-suffix="+">
            30+
          </strong>
          <span>Projects done</span>
        </div>
        <div className="stat-box">
          <strong data-count="20" data-suffix="+">
            20+
          </strong>
          <span>Happy clients</span>
        </div>
        <div className="stat-box">
          <strong data-count={crew.length || 4}>{crew.length || 4}</strong>
          <span>Team members</span>
        </div>
        <div className="stat-box">
          <strong>24/7</strong>
          <span>Support</span>
        </div>
      </div>

      <About about={content.about} />

      <Services services={content.services} />

      <section id="work" className="sec">
        <div className="wrap">
          <div className="sec-head rv">
            <h2>Recent work</h2>
            <p>Featured client projects — click any project to open its full case study, photos, links, and features.</p>
          </div>

          <div className="tabs rv">
            {workCats.map((cat) => (
              <button
                key={cat}
                type="button"
                className={workCat === cat ? "on" : ""}
                onClick={() => {
                  setWorkCat(cat);
                  setMobileWorkExpanded(false);
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="work-grid-2 rv">
            {filteredWork.map((w, idx) => {
              const classes: string[] = [];
              if (idx >= 4) classes.push("work-card-desktop-hidden");
              if (!mobileWorkExpanded && idx >= 2) classes.push("work-card-mobile-hidden");
              return (
                <WorkCard
                  key={w.name + idx}
                  work={w}
                  index={workList.indexOf(w)}
                  className={classes.join(" ")}
                />
              );
            })}
          </div>

          {workList.length > 4 && (
            <div className="work-show-more-wrap work-desktop-more rv">
              <a href="#/projects" className="btn">
                Show All Projects ({workList.length}) →
              </a>
            </div>
          )}

          {filteredWork.length > 2 && (
            <div className="work-mobile-more">
              {!mobileWorkExpanded ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => setMobileWorkExpanded(true)}
                >
                  {lang === "bn"
                    ? `আরও প্রজেক্ট দেখুন (${filteredWork.length - 2}) →`
                    : `View More (${filteredWork.length - 2}) →`}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setMobileWorkExpanded(false)}
                  >
                    {lang === "bn" ? "কম দেখুন ↑" : "Show Less ↑"}
                  </button>
                  <a href="#/projects" className="btn">
                    {lang === "bn" ? `সব প্রজেক্ট (${workList.length}) →` : `All Projects (${workList.length}) →`}
                  </a>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <section id="team" className="sec sec-alt">
        <div className="wrap">
          <div className="sec-head rv">
            <h2>Meet the team</h2>
            <p>Friends who love building for the web.</p>
          </div>

          {crew.length > 0 ? (
            <>
              <div className="team-desktop-only">
                {crew.length > 4 ? (
                  <div className="team-marquee rv">
                    <div className="team-track">
                      {[...crew, ...crew].map((m, idx) => {
                        const isDup = idx >= crew.length;
                        return (
                          <a
                            key={`${m.id}-${idx}`}
                            href={`#/team/${m.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={isDup ? undefined : `Open ${m.name}'s profile in a new tab`}
                            aria-hidden={isDup ? true : undefined}
                            tabIndex={isDup ? -1 : undefined}
                            className="card team-card"
                          >
                            <div className="team-av">
                              {m.photo ? <img src={m.photo} alt={m.name} referrerPolicy="no-referrer" /> : <span>{initials(m.name)}</span>}
                            </div>
                            <div>
                              <h3>{m.name}</h3>
                              <div className="muted small">{m.position}</div>
                            </div>
                            <span className="svc-more">View profile →</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="grid-4 rv">
                    {crew.map((m) => (
                      <a
                        key={m.id}
                        href={`#/team/${m.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${m.name}'s profile in a new tab`}
                        className="card team-card"
                      >
                        <div className="team-av">
                          {m.photo ? <img src={m.photo} alt={m.name} referrerPolicy="no-referrer" /> : <span>{initials(m.name)}</span>}
                        </div>
                        <div>
                          <h3>{m.name}</h3>
                          <div className="muted small">{m.position}</div>
                        </div>
                        <span className="svc-more">View profile →</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="team-mobile-only">
                <div className="team-mobile-grid">
                  {crew.slice(0, 3).map((m) => (
                    <a
                      key={m.id}
                      href={`#/team/${m.id}`}
                      aria-label={`Open ${m.name}'s profile`}
                      className="card team-card"
                    >
                      <div className="team-av">
                        {m.photo ? <img src={m.photo} alt={m.name} referrerPolicy="no-referrer" /> : <span>{initials(m.name)}</span>}
                      </div>
                      <div>
                        <h3>{m.name}</h3>
                        <div className="muted small">{m.position}</div>
                      </div>
                      <span className="svc-more">View profile →</span>
                    </a>
                  ))}
                </div>
                <div className="team-mobile-more">
                  <a href="#/team" className="btn">
                    {lang === "bn" ? `আরও দেখুন (${crew.length}) →` : `View More (${crew.length}) →`}
                  </a>
                </div>
              </div>
            </>
          ) : crewLoaded ? (
            <div className="card rv" style={{ textAlign: "center", maxWidth: 560, marginInline: "auto" }}>
              <h3 style={{ marginBottom: 8 }}>Our team profiles are coming soon</h3>
              <p className="muted" style={{ margin: "0 0 18px" }}>
                We are a team of developers, designers and marketers. Want to be part of it?
              </p>
              <a href="#/jobs" className="btn">
                Open Job Portal
              </a>
            </div>
          ) : null}
        </div>
      </section>

      <section id="testimonials" className="sec">
        <div className="wrap">
          <div className="sec-head rv">
            <h2>Client feedback</h2>
            <p>What founders and teams say about working with us.</p>
          </div>

          <div className="grid-3 rv testi-desktop-only">
            {testimonials.map((t, idx) => (
              <article key={idx} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ color: "#f59e0b", fontSize: "0.95rem", letterSpacing: 2 }} aria-label={`${t.rating ?? 5} out of 5 stars`}>
                  {"★".repeat(Math.min(5, Math.max(1, t.rating ?? 5)))}
                </div>
                <p style={{ margin: 0, flex: 1 }}>&ldquo;{t.quote}&rdquo;</p>
                <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ display: "block", fontSize: "0.95rem" }}>{t.name}</strong>
                    <span className="muted small">{t.role}</span>
                  </div>
                  {t.project && <span className="chip">{t.project}</span>}
                </div>
              </article>
            ))}
          </div>

          {activeTesti && (
            <div
              className="testi-mobile-only"
              onTouchStart={() => setTestiPaused(true)}
              onTouchEnd={() => setTestiPaused(false)}
              onTouchCancel={() => setTestiPaused(false)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setTestiPaused(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setTestiPaused(false);
              }}
            >
              <article key={activeTestiIdx} className="card testi-m-card">
                <div className="testi-m-top">
                  <div className="testi-m-stars" aria-label={`${activeTesti.rating ?? 5} out of 5 stars`}>
                    {"★".repeat(Math.min(5, Math.max(1, activeTesti.rating ?? 5)))}
                  </div>
                  {activeTesti.project && <span className="testi-m-proj">{activeTesti.project}</span>}
                </div>

                <p className="testi-m-quote">&ldquo;{activeTesti.quote}&rdquo;</p>

                <div className="testi-m-foot">
                  <div className="testi-m-av" aria-hidden="true">
                    {initials(activeTesti.name)}
                  </div>
                  <div className="testi-m-author">
                    <strong>{activeTesti.name}</strong>
                    <span>{activeTesti.role}</span>
                  </div>
                </div>
              </article>

              {testimonials.length > 1 && (
                <div className="testi-m-dots" role="tablist" aria-label="Client feedback navigation">
                  {testimonials.map((item, idx) => (
                    <button
                      key={item.name + idx}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeTestiIdx}
                      aria-label={`Show feedback from ${item.name}`}
                      className={idx === activeTestiIdx ? "on" : ""}
                      onClick={() => setTestiIdx(idx)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section id="join" className="sec sec-alt">
        <div className="wrap">
          <div className="card rv" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
            <div>
              <h2 style={{ marginBottom: 8 }}>Explore open roles on our Job Portal</h2>
              <p className="muted" style={{ margin: 0 }}>
                We are always looking for developers, designers and marketers — apply online or track your status.
              </p>
            </div>
            <a href="#/jobs" className="btn">
              Open Job Portal →
            </a>
          </div>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap">
          <div className="foot-cta">
            <div>
              <h3 style={{ marginBottom: 4 }}>Have a project in mind?</h3>
              <p className="muted" style={{ margin: 0 }}>
                Tell us your idea. We will reply with a plan and a quote.
              </p>
            </div>
            <div className="hero-actions">
              <a href="#/contact" className="btn">
                Start a project
              </a>
              <a href="#/jobs" className="btn ghost">
                Job Portal
              </a>
            </div>
          </div>

          <div className="foot-grid">
            <div className="foot-col">
              <div className="logo" style={{ marginBottom: 12 }}>
                &lt;Web<span>Learn</span>Shop/&gt;
              </div>
              <p className="muted small" style={{ margin: 0 }}>
                {cfg.siteName} is a team of developers, designers and marketers from Bangladesh. We design and build fast, modern websites and web apps, and keep every client updated through our own project portal.
              </p>
              <div className="socials">
                {safeHref(cfg.facebook) && (
                  <a href={safeHref(cfg.facebook)} target="_blank" rel="noopener noreferrer" className="soc-btn" aria-label="Facebook">
                    f
                  </a>
                )}
                {safeHref(cfg.linkedin) && (
                  <a href={safeHref(cfg.linkedin)} target="_blank" rel="noopener noreferrer" className="soc-btn" aria-label="LinkedIn">
                    in
                  </a>
                )}
                {safeHref(cfg.github) && (
                  <a href={safeHref(cfg.github)} target="_blank" rel="noopener noreferrer" className="soc-btn" aria-label="GitHub">
                    GH
                  </a>
                )}
                {waDigits && (
                  <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer" className="soc-btn" aria-label="WhatsApp">
                    WA
                  </a>
                )}
              </div>
            </div>

            <div className="foot-col">
              <h4>Quick links</h4>
              <ul>
                <li><a href="#top">Home</a></li>
                <li><a href="#about">About us</a></li>
                <li><a href="#services">Our services</a></li>
                <li><a href="#/pricing">Pricing &amp; packages</a></li>
                <li><a href="#work">Projects &amp; portfolio</a></li>
                <li><a href="#team">Our team</a></li>
                <li><a href="#/contact">Contact us</a></li>
                <li><a href="#/faq">FAQ</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h4>Company</h4>
              <ul>
                <li><a href="#/jobs">Job Portal</a></li>
                <li><a href="#/admin">Client login</a></li>
                <li><a href="#/admin">Team login</a></li>
                <li><a href="#/contact">Get a free quote</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h4>What we do</h4>
              <ul>
                <li><a href="#services">Website design</a></li>
                <li><a href="#services">React &amp; Next.js apps</a></li>
                <li><a href="#services">E-commerce stores</a></li>
                <li><a href="#services">WordPress sites</a></li>
                <li><a href="#services">Mobile applications</a></li>
                <li><a href="#services">SEO &amp; marketing</a></li>
                <li><a href="#services">Maintenance &amp; support</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h4>Contact</h4>
              <ul>
                <li>📍 {cfg.address}</li>
                <li>
                  📞 <a href={`tel:${(cfg.phone || "").replace(/\s+/g, "")}`}>{cfg.phone}</a>
                </li>
                <li>
                  ✉️ <a href={`mailto:${cfg.email}`}>{cfg.email}</a>
                </li>
                <li>🕒 {cfg.hours || "Sat – Thu · 10:00 AM – 7:00 PM"}</li>
              </ul>
            </div>
          </div>

          <div className="foot-bot">
            <span>© {year} {cfg.siteName}. All rights reserved.</span>
            <span>Built with ❤ in Bangladesh</span>
            <a href="#top">Back to top ↑</a>
          </div>
        </div>
      </footer>

      <button
        type="button"
        className="totop"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        ↑
      </button>
    </div>
  );
}
