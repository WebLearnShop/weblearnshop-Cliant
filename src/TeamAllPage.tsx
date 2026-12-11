import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { LangToggle, useLang } from "./i18n";
import NavAccount from "./NavAccount";
import ThemeToggle from "./ThemeToggle";

type TeamMemberSummary = {
  id: string;
  name: string;
  photo?: string;
  position: string;
  department: string;
  skills?: string[];
  experience?: string;
  bio?: string;
};

export default function TeamAllPage() {
  const { lang, t } = useLang();
  const [crew, setCrew] = useState<TeamMemberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [dept, setDept] = useState("All");
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api<TeamMemberSummary[]>("/team")
      .then((res) => {
        if (Array.isArray(res)) setCrew(res);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const departments = useMemo(
    () => ["All", ...Array.from(new Set(crew.map((m) => m.department).filter(Boolean)))],
    [crew]
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return crew.filter((m) => {
      if (dept !== "All" && m.department !== dept) return false;
      if (!query) return true;
      const hay = `${m.name} ${m.position} ${m.department} ${(m.skills ?? []).join(" ")}`.toLowerCase();
      return hay.includes(query);
    });
  }, [crew, dept, q]);

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");

  return (
    <div className="full-page-shell">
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
            <a href="#team">← {t("nav.website")}</a>
            <a href="#/projects">{t("nav.work")}</a>
            <a href="#/pricing">{t("nav.pricing")}</a>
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

      <section className="sec sec-alt" style={{ padding: "48px 0 34px" }}>
        <div className="wrap">
          <div style={{ marginBottom: 14 }}>
            <a href="#team" className="btn ghost sm">
              ← {lang === "bn" ? "হোমপেজে ফিরে যান" : "Back to Homepage"}
            </a>
          </div>
          <div className="kicker">
            {lang === "bn" ? `আমাদের টিম · ${crew.length} জন সদস্য` : `Our Team · ${crew.length} Members`}
          </div>
          <h1 style={{ fontSize: "clamp(1.85rem, 4.4vw, 3rem)", marginBottom: 10 }}>
            {lang === "bn" ? "সকল টিম মেম্বার" : "Meet All Team Members"}
          </h1>
          <p className="muted" style={{ maxWidth: "60ch", margin: "0 0 22px" }}>
            {lang === "bn"
              ? "আমাদের ডেভেলপার, ডিজাইনার ও এক্সপার্টদের সম্পূর্ণ প্রোফাইল দেখুন। বিস্তারিত জানতে যেকোনো প্রোফাইলে ক্লিক করুন।"
              : "Explore every developer, designer, and specialist on our team. Click any profile to view their full portfolio, skills, and work."}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
            {departments.length > 1 && (
              <div className="tabs" style={{ marginBottom: 0 }}>
                {departments.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={dept === d ? "on" : ""}
                    onClick={() => setDept(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}

            <div className="field" style={{ minWidth: 220, maxWidth: 320, width: "100%" }}>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={lang === "bn" ? "নাম, পদবি বা স্কিল খুঁজুন..." : "Search by name, role, or skill..."}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 32 }}>
        <div className="wrap">
          {loading ? (
            <div className="card" style={{ textAlign: "center", padding: 32 }}>
              <span className="muted">{lang === "bn" ? "টিম প্রোফাইল লোড হচ্ছে…" : "Loading team profiles…"}</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 32, maxWidth: 520, marginInline: "auto" }}>
              <h3 style={{ marginBottom: 8 }}>
                {lang === "bn" ? "কোনো টিম মেম্বার পাওয়া যায়নি" : "No team members matched"}
              </h3>
              <p className="muted small" style={{ margin: "0 0 16px" }}>
                {lang === "bn" ? "অন্য ফিল্টার বা নাম দিয়ে চেষ্টা করুন।" : "Try clearing your search or switching department."}
              </p>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  setDept("All");
                  setQ("");
                }}
              >
                {lang === "bn" ? "ফিল্টার রিসেট করুন" : "Reset filters"}
              </button>
            </div>
          ) : (
            <div className="grid-4">
              {filtered.map((m) => (
                <a
                  key={m.id}
                  href={`#/team/${m.id}`}
                  aria-label={`Open ${m.name}'s profile`}
                  className="card team-card"
                >
                  <div className="team-av">
                    {m.photo ? (
                      <img src={m.photo} alt={m.name} referrerPolicy="no-referrer" />
                    ) : (
                      <span>{initials(m.name)}</span>
                    )}
                  </div>
                  <div>
                    <h3>{m.name}</h3>
                    <div className="muted small">{m.position}</div>
                    {m.department && (
                      <div style={{ marginTop: 6 }}>
                        <span className="chip">{m.department}</span>
                      </div>
                    )}
                  </div>
                  {m.skills && m.skills.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
                      {m.skills.slice(0, 3).map((sk) => (
                        <span key={sk} className="tag">
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="svc-more">{lang === "bn" ? "প্রোফাইল দেখুন →" : "View profile →"}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
