import { FormEvent, useEffect, useState } from "react";
import { api, safeHref, Settings, toastOk } from "./api";
import { initReveals } from "./effects";
import { consumePendingProjectInquiry, SubPageNav } from "./WorkViews";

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

export default function ContactPage() {
  const [cfg, setCfg] = useState<Settings>(DEFAULT_CFG);
  const [prefill, setPrefill] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const pending = consumePendingProjectInquiry();
    if (pending) {
      setPrefill(pending);
      window.setTimeout(() => {
        document.getElementById("c-name")?.focus();
      }, 120);
    }

    api<Partial<Settings>>("/settings")
      .then((res) => {
        if (res && typeof res === "object") setCfg((prev) => ({ ...prev, ...res }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const clean = initReveals();
    return () => clean();
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMsg(null);
    try {
      await api("/contact", "POST", {
        name: String(data.name ?? ""),
        email: String(data.email ?? ""),
        message: String(data.message ?? ""),
      });
      setMsg({ ok: true, text: "Thanks! We got your message and will reply shortly." });
      toastOk("Message sent ✔");
      setPrefill("");
      form.reset();
    } catch (e2: any) {
      setMsg({ ok: false, text: e2?.message || "Could not reach the server." });
    } finally {
      setBusy(false);
    }
  };

  const waDigits = (cfg.whatsapp || "").replace(/\D/g, "");

  return (
    <div className="full-page-shell">
      <SubPageNav backLabel="← Back to Website" backHref="#top" />
      <main style={{ flex: 1 }}>
        <section id="contact" className="sec">
          <div className="wrap contact-grid rv">
            <div>
              <div className="kicker">Contact Us</div>
              <h1 style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.65rem)", marginBottom: 12 }}>
                Let’s work together
              </h1>
              <p className="muted" style={{ margin: "0 0 26px", maxWidth: "46ch" }}>
                Tell us about your project, timeline, or question and our team will reply with a clear plan.
              </p>

              <div className="card" style={{ display: "grid", gap: 14 }}>
                <div>
                  <span className="muted small" style={{ display: "block", marginBottom: 2 }}>Email</span>
                  <a href={`mailto:${cfg.email}`} style={{ fontWeight: 600 }}>📧 {cfg.email}</a>
                </div>
                <div>
                  <span className="muted small" style={{ display: "block", marginBottom: 2 }}>Phone</span>
                  <a href={`tel:${(cfg.phone || "").replace(/\s+/g, "")}`} style={{ fontWeight: 600 }}>
                    📞 {cfg.phone}
                  </a>
                </div>
                <div>
                  <span className="muted small" style={{ display: "block", marginBottom: 2 }}>Office</span>
                  <span style={{ fontWeight: 600 }}>📍 {cfg.address}</span>
                </div>
                {cfg.hours && (
                  <div>
                    <span className="muted small" style={{ display: "block", marginBottom: 2 }}>Working hours</span>
                    <span style={{ fontWeight: 600 }}>🕒 {cfg.hours}</span>
                  </div>
                )}

                <div className="socials" style={{ marginTop: 4 }}>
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

              <p className="muted small" style={{ marginTop: 18 }}>
                Have a quick question before messaging? Check our{" "}
                <a href="#/faq" style={{ color: "var(--ac)", fontWeight: 700 }}>
                  Frequently Asked Questions →
                </a>
              </p>
            </div>

            <form className="card" style={{ display: "grid", gap: 14 }} onSubmit={onSubmit}>
              <h2 style={{ fontSize: "1.35rem", margin: 0 }}>Send us a message</h2>
              <div className="field">
                <label htmlFor="c-name">Your name</label>
                <input id="c-name" name="name" required placeholder="Your full name" />
              </div>
              <div className="field">
                <label htmlFor="c-email">Email address</label>
                <input id="c-email" name="email" type="email" required placeholder="you@example.com" />
              </div>
              <div className="field">
                <label htmlFor="c-msg">Message</label>
                <textarea
                  id="c-msg"
                  name="message"
                  rows={6}
                  required
                  value={prefill}
                  onChange={(e) => setPrefill(e.target.value)}
                  placeholder="Tell us about your project..."
                />
              </div>
              {msg && <div className={msg.ok ? "msg-ok" : "msg-err"}>{msg.text}</div>}
              <button type="submit" className="btn" disabled={busy}>
                {busy ? "Sending…" : "Send message"}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
