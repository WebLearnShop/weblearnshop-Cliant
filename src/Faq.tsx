import { useEffect, useState } from "react";
import { api } from "./api";
import { initReveals } from "./effects";
import { SubPageNav } from "./WorkViews";

export type Qa = { q: string; a: string };

export const FAQ: Qa[] = [
  { q: "How do I start a project?", a: "Send us a message from the Contact page, or choose a service and press “Get a free quote”. We talk about your idea (the first talk is free), then send you a clear plan and quote." },
  { q: "Can I see how my project is going?", a: "Yes. Every client gets a login to our client portal, where you can see progress, milestones, files, invoices and messages, approve work and ask for changes." },
  { q: "How does pricing work?", a: "Every project is quoted by what it needs, split into milestones so you know what you pay for and when. See the Pricing page for our starting packages." },
  { q: "Can I edit my website myself?", a: "If you want that, yes. We can build on WordPress or add an easy admin panel, and we show you how to manage your own content." },
  { q: "Do you help after the website is live?", a: "Yes. We offer maintenance, updates, backups, security checks and support after launch, so you are never left alone." },
  { q: "I want to work with you. How do I join?", a: "We are always happy to meet talented people. Open the Job Portal page, fill in the application form and our HR team will review it." },
];

export default function Faq({ faq }: { faq?: Qa[] }) {
  const list = faq?.length ? faq : FAQ;

  return (
    <section id="faq" className="sec">
      <div className="wrap">
        <div className="sec-head rv">
          <h2>Frequently asked questions</h2>
          <p>Quick answers to the things people ask us most.</p>
        </div>
        <div className="ab-faq rv">
          {list.map((item, i) => (
            <details key={i} open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 28, textAlign: "center" }}>
          Still have a question?{" "}
          <a href="#/contact" style={{ color: "var(--ac)", fontWeight: 700 }}>
            Contact our team →
          </a>
        </p>
      </div>
    </section>
  );
}

export function FaqPage() {
  const [items, setItems] = useState<Qa[]>(FAQ);

  useEffect(() => {
    api<{ faq?: Qa[] }>("/content")
      .then((res) => {
        if (res?.faq?.length) setItems(res.faq);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const clean = initReveals();
    return () => clean();
  }, [items.length]);

  return (
    <div className="full-page-shell">
      <SubPageNav backLabel="← Back to Website" backHref="#top" />
      <main style={{ flex: 1 }}>
        <Faq faq={items} />
      </main>
    </div>
  );
}
