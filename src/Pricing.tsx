import { useEffect, useState } from "react";
import { api } from "./api";
import { initReveals } from "./effects";
import { setPendingProjectInquiry, SubPageNav } from "./WorkViews";

export type Plan = { icon: string; name: string; who: string; pre: string; price: string; feats: string[]; pop: boolean };

export const PLANS: Plan[] = [
  { icon: "🚀", name: "Starter", who: "For small businesses and personal sites", pre: "Starting from", price: "৳ 15,000", feats: ["Landing page / 1–3 pages", "Mobile responsive", "Basic SEO", "1 revision round"], pop: false },
  { icon: "💼", name: "Business", who: "For growing companies that need more", pre: "Starting from", price: "৳ 40,000", feats: ["Up to 10 pages", "Admin panel", "Contact & lead forms", "3 revision rounds"], pop: true },
  { icon: "🧩", name: "Custom", who: "For web apps, online shops and special ideas", pre: "Tailored quote", price: "Let’s talk", feats: ["Web apps & e-commerce", "Custom features", "Client portal access", "Ongoing maintenance"], pop: false },
];

export default function Pricing({ pricing }: { pricing?: Plan[] }) {
  const list = pricing?.length ? pricing : PLANS;

  const choose = (name: string) => {
    setPendingProjectInquiry(`Hi, I am interested in the ${name} package.\n\nProject details: `);
    window.location.hash = "#/contact";
  };

  return (
    <section id="pricing" className="sec">
      <div className="wrap">
        <div className="sec-head rv">
          <h2>Pricing &amp; packages</h2>
          <p>Simple starting prices. Every project gets a custom quote.</p>
        </div>

        <div className="price-grid rv">
          {list.map((p, i) => (
            <article key={i} className={`card price-card ${p.pop ? "pop" : ""}`}>
              {p.pop && <div className="pop-tag">★ Most popular</div>}
              <div style={{ fontSize: "1.8rem" }} aria-hidden="true">
                {p.icon}
              </div>
              <div>
                <h3>{p.name}</h3>
                <p className="muted small" style={{ margin: "6px 0 0" }}>
                  {p.who}
                </p>
              </div>
              <div className="price-val">
                <small>{p.pre}</small>
                <strong className="num">{p.price}</strong>
              </div>
              <ul className="price-feats">
                {(p.feats ?? []).map((f, j) => (
                  <li key={j}>{f}</li>
                ))}
              </ul>
              <button
                type="button"
                className={`btn ${p.pop ? "" : "ghost"}`}
                onClick={() => choose(p.name)}
              >
                {p.name === "Custom" ? "Get a custom quote" : `Choose ${p.name}`}
              </button>
            </article>
          ))}
        </div>

        <p className="muted small" style={{ marginTop: 26, textAlign: "center" }}>
          All prices are starting prices. Not sure which package fits you?{" "}
          <a href="#/contact" style={{ color: "var(--ac)", fontWeight: 700 }}>
            Talk to us
          </a>{" "}
          and we will guide you.
        </p>
      </div>
    </section>
  );
}

export function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>(PLANS);

  useEffect(() => {
    api<{ pricing?: Plan[] }>("/content")
      .then((res) => {
        if (res?.pricing?.length) setPlans(res.pricing);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const clean = initReveals();
    return () => clean();
  }, [plans.length]);

  return (
    <div className="full-page-shell">
      <SubPageNav backLabel="← Back to Website" backHref="#top" />
      <main style={{ flex: 1 }}>
        <Pricing pricing={plans} />
      </main>
    </div>
  );
}
