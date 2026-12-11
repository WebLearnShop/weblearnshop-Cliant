import { useState } from "react";
import { DEPARTMENTS } from "./roles";
import aboutStudioImg from "./assets/images/about_studio_collab_1796336475402.jpg";

export type AboutContent = { heading: string; paras: string[]; points: string[] };

export const ABOUT: AboutContent = {
  heading: "A team of friends who love building for the web",
  paras: [
    "Web Learn Shop started as a group of friends who share one passion: building great websites and teaching practical web engineering. Today we are a complete web team from Bangladesh, with developers, designers, marketers, testers and support people working side by side.",
    "We take a project from the first idea to launch and beyond: design, development, online shops, mobile apps, SEO and long-term support. You talk to one team instead of managing five different freelancers.",
    "We also believe you should never have to chase us for news. Every client gets our client portal, where progress, files, invoices and messages live in one place.",
  ],
  points: [
    "Design, development, marketing and support under one roof",
    "Modern tools: React, Next.js, Node.js, Python, WordPress and more",
    "A client portal to follow every project",
    "Friendly, honest and clear communication",
  ],
};

const DEPT_ICONS: Record<string, string> = {
  "Management Team": "🧭",
  "Development Team": "💻",
  "Design Team": "🎨",
  "Marketing Team": "📣",
  "Testing & Support Team": "🛡️",
  "Other Members": "🎬",
};

export default function About({ about }: { about?: Partial<AboutContent> }) {
  const [imgBad, setImgBad] = useState(false);
  const heading = about?.heading?.trim() || ABOUT.heading;
  const paras = about?.paras?.length ? about.paras : ABOUT.paras;
  const points = about?.points?.length ? about.points : ABOUT.points;

  return (
    <section id="about" className="sec">
      <div className="wrap">
        <div className="ab-split rv">
          <div className="ab-copy">
            <div className="kicker">About us</div>
            <h2 className="ab-h">{heading}</h2>
            {paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <ul className="ab-points">
              {points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
            <div className="hero-actions">
              <a className="btn" href="#/contact">
                Work with us
              </a>
              <a className="btn ghost" href="#team">
                Meet the team
              </a>
            </div>
          </div>
          <div className="ab-media">
            {!imgBad ? (
              <img
                src={aboutStudioImg}
                alt="Web Learn Shop team collaborating"
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgBad(true)}
              />
            ) : (
              <div className="hslide-fallback">
                <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <circle cx="22" cy="24" r="7" />
                  <circle cx="42" cy="24" r="7" />
                  <path d="M10 48c0-7 5-12 12-12s12 5 12 12M30 48c0-7 5-12 12-12s12 5 12 12" strokeLinecap="round" />
                </svg>
                <strong>Six Teams, One Goal</strong>
                <span className="small muted">Bangladesh Web Engineering Studio</span>
              </div>
            )}
            <div className="ab-badge">
              <strong>Web Development Team</strong>
              <span>Bangladesh</span>
            </div>
          </div>
        </div>

        <h3 className="ab-sh">Six teams, one goal</h3>
        <div className="ab-depts ab-depts-desktop rv">
          {Object.entries(DEPARTMENTS).map(([dept, roles]) => {
            const shown = roles.slice(0, 4);
            const rest = roles.length - shown.length;
            return (
              <div key={dept} className="dept-card">
                <div className="dept-top">
                  <div className="dept-ic" aria-hidden="true">
                    {DEPT_ICONS[dept] ?? "💼"}
                  </div>
                  <div>
                    <h4>{dept}</h4>
                    <small>{roles.length} roles</small>
                  </div>
                </div>
                <div className="chips">
                  {shown.map((r) => (
                    <span key={r} className="chip">
                      {r}
                    </span>
                  ))}
                  {rest > 0 && <span className="chip">+{rest} more</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="ab-depts-marquee rv" aria-label="Six teams, one goal">
          <div className="ab-depts-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="ab-depts-group" aria-hidden={dup === 1 ? true : undefined}>
                {Object.entries(DEPARTMENTS).map(([dept, roles]) => {
                  const shown = roles.slice(0, 3);
                  const rest = roles.length - shown.length;
                  return (
                    <div key={`${dup}-${dept}`} className="dept-card">
                      <div className="dept-top">
                        <div className="dept-ic" aria-hidden="true">
                          {DEPT_ICONS[dept] ?? "💼"}
                        </div>
                        <div>
                          <h4>{dept}</h4>
                          <small>{roles.length} roles</small>
                        </div>
                      </div>
                      <div className="chips">
                        {shown.map((r) => (
                          <span key={r} className="chip">
                            {r}
                          </span>
                        ))}
                        {rest > 0 && <span className="chip">+{rest} more</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
