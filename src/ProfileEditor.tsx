import { ChangeEvent, useEffect, useRef, useState } from "react";
import { api, emitAuthChange, Row, safeImg, toastOk, User } from "./api";
import { Avatar, err, resize } from "./pages";

const POSITION_PRESETS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Web Designer",
  "UI Designer",
  "UX / UI Designer",
  "React Developer",
  "Next.js Developer",
  "MERN Stack Developer",
  "WordPress Developer",
  "Mobile App Developer",
  "Graphic Designer",
  "SEO Specialist",
  "QA & Testing Engineer",
  "DevOps Engineer",
];

const DEFAULT_SERVICES = [
  { title: "Web Design", desc: "Modern, responsive, and user-focused web interfaces tailored to product goals.", color: "#22d3ee", icon: "web" },
  { title: "Full Stack Development", desc: "Production apps built with React, TypeScript, Node.js, REST APIs, and databases.", color: "#34d399", icon: "code" },
  { title: "Responsive UI/UX", desc: "Pixel-clean experiences tested across mobile phones, tablets, and desktop screens.", color: "#a78bfa", icon: "mobile" },
];

const HEADER_MAX_WORDS = 25;
const HEADER_MAX_CHARS = 180;
const BIO_MAX_WORDS = 50;
const BIO_MAX_CHARS = 350;
const BIG_BIO_MAX_WORDS = 120;
const BIG_BIO_MAX_CHARS = 900;

function countWords(text: string): number {
  const trimmed = String(text || "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function clampWordsAndChars(text: string, maxWords: number, maxChars: number): string {
  let v = String(text || "").slice(0, maxChars);
  const matches = [...v.matchAll(/\S+/g)];
  if (matches.length > maxWords) {
    const cutoff = matches[maxWords].index ?? v.length;
    v = v.slice(0, cutoff).trimEnd();
  }
  return v;
}

export default function ProfilePageEditor({ me, onSaved }: { me: User; onSaved: (u: User) => void }) {
  const [tab, setTab] = useState<"identity" | "skills" | "projects" | "experience" | "certs" | "contact">("identity");
  const existing = me.page && typeof me.page === "object" ? me.page : {};
  const splitParts = String(me.name || "").trim().split(/\s+/);

  const [firstName, setFirstName] = useState(() => me.firstName || splitParts[0] || "");
  const [lastName, setLastName] = useState(() => me.lastName || (splitParts.length > 1 ? splitParts.slice(1).join(" ") : ""));
  const [tagline, setTagline] = useState(() =>
    clampWordsAndChars(String(existing.tagline ?? me.bio ?? ""), HEADER_MAX_WORDS, HEADER_MAX_CHARS)
  );
  const [bigBio, setBigBio] = useState(() =>
    clampWordsAndChars(String(existing.bigBio ?? me.bio ?? ""), BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS)
  );
  const [location, setLocation] = useState(() => String(existing.location ?? "Bangladesh"));
  const [position, setPosition] = useState(() => me.position || "Full Stack Developer");
  const [experience, setExperience] = useState(() => me.experience || "");
  const [cv, setCv] = useState(() => String(existing.cv ?? me.cvUrl ?? ""));
  const [photo, setPhoto] = useState(() => me.photo ?? "");
  const [whoPhoto, setWhoPhoto] = useState(() => String(existing.whoPhoto ?? me.photo ?? ""));
  const [showEmail, setShowEmail] = useState(!!existing.showEmail);
  const [showPhone, setShowPhone] = useState(!!existing.showPhone);
  const [stats, setStats] = useState<{ n: string; l: string }[]>(() => {
    const s = Array.isArray(existing.stats) ? existing.stats : [];
    return [0, 1, 2, 3].map((i) => ({ n: String(s[i]?.n ?? ""), l: String(s[i]?.l ?? "") }));
  });

  const [levels, setLevels] = useState<{ name: string; level: number; category?: string }[]>(() => {
    const rawLevels = Array.isArray(existing.levels) ? existing.levels : [];
    if (rawLevels.length > 0) {
      return rawLevels.map((lv: any) => ({
        name: String(lv?.name ?? ""),
        level: Number(lv?.level ?? 85),
        category: String(lv?.category || "Frontend"),
      }));
    }
    const rawSkills = Array.isArray(me.skills) ? me.skills : [];
    return rawSkills.map((sk) => ({ name: sk, level: 85, category: "Frontend" }));
  });

  const [services, setServices] = useState<{ title: string; desc: string; color?: string; icon?: string }[]>(
    Array.isArray(existing.services) ? existing.services : []
  );
  const [projects, setProjects] = useState<Row[]>(Array.isArray(existing.projects) ? existing.projects : []);
  const [experiences, setExperiences] = useState<NonNullable<User["experiences"]>>(
    Array.isArray(me.experiences) ? me.experiences : []
  );
  const [education, setEducation] = useState<Row[]>(Array.isArray(existing.education) ? existing.education : []);
  const [certs, setCerts] = useState<Row[]>(Array.isArray(existing.certs) ? existing.certs : []);

  // Contact & Social Profiles
  const sc = me.social ?? {};
  const [linkedin, setLinkedin] = useState(() => sc.linkedin ?? "");
  const [facebook, setFacebook] = useState(() => sc.facebook ?? "");
  const [xUrl, setXUrl] = useState(() => sc.x ?? sc.twitter ?? "");
  const [instagram, setInstagram] = useState(() => sc.instagram ?? "");
  const [whatsapp, setWhatsapp] = useState(() => me.whatsapp ?? "");
  const [telegram, setTelegram] = useState(() => sc.telegram ?? "");
  const [github, setGithub] = useState(() => sc.github ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(() => me.portfolio ?? "");

  const [busy, setBusy] = useState(false);
  const profilePicRef = useRef<HTMLInputElement | null>(null);
  const bioPicRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const p = me.page && typeof me.page === "object" ? me.page : {};
    const parts = String(me.name || "").trim().split(/\s+/);
    const soc = me.social ?? {};

    setFirstName(me.firstName || parts[0] || "");
    setLastName(me.lastName || (parts.length > 1 ? parts.slice(1).join(" ") : ""));
    setTagline(clampWordsAndChars(String(p.tagline ?? me.bio ?? ""), HEADER_MAX_WORDS, HEADER_MAX_CHARS));
    setBigBio(clampWordsAndChars(String(p.bigBio ?? me.bio ?? ""), BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS));
    setLocation(String(p.location ?? "Bangladesh"));
    setPosition(me.position || "Full Stack Developer");
    setExperience(me.experience || "");
    setCv(String(p.cv ?? me.cvUrl ?? ""));
    setPhoto(me.photo ?? "");
    setWhoPhoto(String(p.whoPhoto ?? me.photo ?? ""));
    setShowEmail(!!p.showEmail);
    setShowPhone(!!p.showPhone);
    const s = Array.isArray(p.stats) ? p.stats : [];
    setStats([0, 1, 2, 3].map((i) => ({ n: String(s[i]?.n ?? ""), l: String(s[i]?.l ?? "") })));

    const rawLevels = Array.isArray(p.levels) ? p.levels : [];
    if (rawLevels.length > 0) {
      setLevels(
        rawLevels.map((lv: any) => ({
          name: String(lv?.name ?? ""),
          level: Number(lv?.level ?? 85),
          category: String(lv?.category || "Frontend"),
        }))
      );
    } else {
      const rawSkills = Array.isArray(me.skills) ? me.skills : [];
      setLevels(rawSkills.map((sk) => ({ name: sk, level: 85, category: "Frontend" })));
    }

    setServices(Array.isArray(p.services) ? p.services : []);
    setProjects(Array.isArray(p.projects) ? p.projects : []);
    setExperiences(Array.isArray(me.experiences) ? me.experiences : []);
    setEducation(Array.isArray(p.education) ? p.education : []);
    setCerts(Array.isArray(p.certs) ? p.certs : []);

    setLinkedin(soc.linkedin ?? "");
    setFacebook(soc.facebook ?? "");
    setXUrl(soc.x ?? soc.twitter ?? "");
    setInstagram(soc.instagram ?? "");
    setWhatsapp(me.whatsapp ?? "");
    setTelegram(soc.telegram ?? "");
    setGithub(soc.github ?? "");
    setPortfolioUrl(me.portfolio ?? "");
  }, [me]);

  const uploadImg = async (e: ChangeEvent<HTMLInputElement>, onDone: (dataUrl: string) => void, max = 900) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const url = await resize(f, max);
      onDone(url);
    } catch {
      // ignore
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const fullName = `${firstName} ${lastName}`.trim() || me.name;
      const safeTagline = clampWordsAndChars(tagline.trim(), HEADER_MAX_WORDS, HEADER_MAX_CHARS);
      const safeBigBio = clampWordsAndChars(bigBio.trim(), BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS);
      const cleanStats = stats.filter((s) => s.n.trim() || s.l.trim());
      const cleanLevels = levels
        .filter((l) => l.name.trim())
        .map((l) => ({
          name: l.name.trim(),
          level: Math.min(100, Math.max(10, Number(l.level || 80))),
          category: l.category || "Frontend",
        }));
      const derivedSkills = cleanLevels.map((l) => l.name).slice(0, 24);

      const page = {
        ...existing,
        tagline: safeTagline,
        bigBio: safeBigBio,
        location: location.trim(),
        cv: cv.trim(),
        whoPhoto,
        showEmail,
        showPhone,
        stats: cleanStats,
        projects,
        certs,
        education,
        levels: cleanLevels,
        services,
      };

      const payload = {
        name: fullName,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        position: position.trim() || me.position,
        experience: experience.trim(),
        whatsapp: whatsapp.trim(),
        cvUrl: cv.trim(),
        portfolio: portfolioUrl.trim() || github.trim(),
        photo,
        bio: safeTagline || clampWordsAndChars(safeBigBio, BIO_MAX_WORDS, BIO_MAX_CHARS),
        skills: derivedSkills,
        social: {
          linkedin: linkedin.trim(),
          facebook: facebook.trim(),
          x: xUrl.trim(),
          instagram: instagram.trim(),
          github: github.trim(),
          telegram: telegram.trim(),
        },
        experiences,
        page,
      };

      const updated = await api<User>(`/members/${me.id}`, "PUT", payload);
      onSaved(updated?.id ? updated : ({ ...me, ...payload } as User));
      emitAuthChange();
      toastOk("Public page saved ✔");
    } catch (e) {
      err(e);
    } finally {
      setBusy(false);
    }
  };

  const canViewPublic = me.role !== "super_admin" && me.status === "active" && me.showOnSite !== false;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h2>My Public Page</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Complete portfolio builder: identity, photos, skills, services, projects, experience, education, certificates &amp; social links.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {canViewPublic && (
            <a href={`#/team/${me.id}`} target="_blank" rel="noopener noreferrer" className="btn ghost sm">
              Open public page ↗
            </a>
          )}
          <button type="button" className="btn sm" disabled={busy} onClick={save}>
            {busy ? "Saving…" : "💾 Save Public Page"}
          </button>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: 0 }}>
        <button type="button" className={tab === "identity" ? "on" : ""} onClick={() => setTab("identity")}>
          🖼️ Identity &amp; Bio
        </button>
        <button type="button" className={tab === "skills" ? "on" : ""} onClick={() => setTab("skills")}>
          ⚡ Skills &amp; Services
        </button>
        <button type="button" className={tab === "projects" ? "on" : ""} onClick={() => setTab("projects")}>
          🚀 Projects ({projects.length})
        </button>
        <button type="button" className={tab === "experience" ? "on" : ""} onClick={() => setTab("experience")}>
          💼 Experience &amp; Education
        </button>
        <button type="button" className={tab === "certs" ? "on" : ""} onClick={() => setTab("certs")}>
          🏅 Certificates ({certs.length})
        </button>
        <button type="button" className={tab === "contact" ? "on" : ""} onClick={() => setTab("contact")}>
          📬 Contact &amp; Social
        </button>
      </div>

      {tab === "identity" && (
        <section className="card prof-section-box port-identity-card">
          <div className="port-sec-title-wrap">
            <span className="port-sec-icon-badge" aria-hidden="true">🖼️</span>
            <div>
              <h4>Identity, Header, Photos &amp; Position</h4>
              <span>Configure your Hero banner, portrait, Origin Story photo, and role</span>
            </div>
          </div>

          <div className="port-photos-grid">
            <div className="port-photo-card">
              <input
                ref={profilePicRef}
                type="file"
                accept="image/*"
                className="prof-sr-file"
                onChange={(e) => uploadImg(e, setPhoto, 480)}
              />
              <div className="port-photo-av-wrap">
                <div className="port-photo-preview">
                  <Avatar user={{ name: `${firstName} ${lastName}`.trim() || me.name, photo }} size={68} />
                </div>
                <button
                  type="button"
                  className="port-photo-cam-mini"
                  onClick={() => profilePicRef.current?.click()}
                  aria-label="Upload profile pic"
                >
                  📷
                </button>
              </div>
              <div className="port-photo-meta">
                <strong>Profile Pic (Hero Orbit)</strong>
                <div className="port-photo-controls">
                  <button type="button" className="port-upload-blue-btn" onClick={() => profilePicRef.current?.click()}>
                    ⬆ Upload Profile Pic
                  </button>
                  <input
                    className="port-photo-url-in"
                    value={photo.startsWith("data:") ? "" : photo}
                    onChange={(e) => setPhoto(e.target.value)}
                    placeholder="Or paste image URL…"
                  />
                </div>
              </div>
            </div>

            <div className="port-photo-card">
              <input
                ref={bioPicRef}
                type="file"
                accept="image/*"
                className="prof-sr-file"
                onChange={(e) => uploadImg(e, setWhoPhoto, 720)}
              />
              <div className="port-photo-av-wrap">
                <div className="port-photo-preview">
                  <Avatar user={{ name: `${firstName} ${lastName}`.trim() || me.name, photo: whoPhoto || photo }} size={68} />
                </div>
                <button
                  type="button"
                  className="port-photo-cam-mini"
                  onClick={() => bioPicRef.current?.click()}
                  aria-label="Upload bio pic"
                >
                  📷
                </button>
              </div>
              <div className="port-photo-meta">
                <strong>Bio Pic (Origin Story Section)</strong>
                <div className="port-photo-controls">
                  <button type="button" className="port-upload-blue-btn" onClick={() => bioPicRef.current?.click()}>
                    ⬆ Upload Bio Pic
                  </button>
                  <input
                    className="port-photo-url-in"
                    value={whoPhoto.startsWith("data:") ? "" : whoPhoto}
                    onChange={(e) => setWhoPhoto(e.target.value)}
                    placeholder="Or paste bio photo URL…"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="prof-grid">
            <div className="prof-row-field">
              <label>First Name</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">👤</span>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
              </div>
            </div>

            <div className="prof-row-field">
              <label>Last Name</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">👤</span>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" />
              </div>
            </div>

            <div className="prof-row-field">
              <div className="prof-label-row">
                <label>Header / Hero Tagline (max {HEADER_MAX_WORDS} words)</label>
                <span
                  className={`prof-word-counter ${
                    countWords(tagline) >= HEADER_MAX_WORDS || tagline.length >= HEADER_MAX_CHARS
                      ? "full"
                      : countWords(tagline) >= HEADER_MAX_WORDS - 4
                        ? "near"
                        : ""
                  }`}
                >
                  {countWords(tagline)}/{HEADER_MAX_WORDS} words · {tagline.length}/{HEADER_MAX_CHARS}
                </span>
              </div>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">✨</span>
                <input
                  maxLength={HEADER_MAX_CHARS}
                  value={tagline}
                  onChange={(e) => setTagline(clampWordsAndChars(e.target.value, HEADER_MAX_WORDS, HEADER_MAX_CHARS))}
                  placeholder="e.g. Crafting fast, scalable web apps with React & Node.js"
                />
              </div>
            </div>

            <div className="prof-row-field">
              <label>CV / Resume Link</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">📄</span>
                <input value={cv} onChange={(e) => setCv(e.target.value)} placeholder="https://drive.google.com/..." />
              </div>
            </div>

            <div className="prof-row-field">
              <label>Location</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">📍</span>
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Dhaka, Bangladesh" />
              </div>
            </div>

            <div className="prof-row-field">
              <label>Experience Year</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">⏱</span>
                <input value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="e.g. 2+ Years" />
              </div>
            </div>
          </div>

          <div className="port-position-box">
            <div className="prof-row-field">
              <label>Position / Role Title</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">💻</span>
                <input
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g. Full Stack Developer, UI/UX Designer..."
                />
              </div>
            </div>
            <div className="prof-skill-picker">
              {POSITION_PRESETS.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`prof-skill-opt ${position.toLowerCase() === pos.toLowerCase() ? "on" : ""}`}
                  onClick={() => setPosition(pos)}
                >
                  <span>{position.toLowerCase() === pos.toLowerCase() ? "✓" : "•"}</span> {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="prof-bio-field">
            <div className="prof-label-row">
              <label>Big Bio / Origin Story (max {BIG_BIO_MAX_WORDS} words)</label>
              <span
                className={`prof-word-counter ${
                  countWords(bigBio) >= BIG_BIO_MAX_WORDS || bigBio.length >= BIG_BIO_MAX_CHARS
                    ? "full"
                    : countWords(bigBio) >= BIG_BIO_MAX_WORDS - 15
                      ? "near"
                      : ""
                }`}
              >
                {countWords(bigBio)}/{BIG_BIO_MAX_WORDS} words · {bigBio.length}/{BIG_BIO_MAX_CHARS}
              </span>
            </div>
            <div className="prof-textarea-wrap">
              <span className="prof-in-ic">📝</span>
              <textarea
                rows={4}
                maxLength={BIG_BIO_MAX_CHARS}
                value={bigBio}
                onChange={(e) => setBigBio(clampWordsAndChars(e.target.value, BIG_BIO_MAX_WORDS, BIG_BIO_MAX_CHARS))}
                placeholder="Write your detailed story, expertise, mission, and background…"
              />
            </div>
          </div>

          <div className="port-stats-privacy-box">
            <div style={{ display: "grid", gap: 8 }}>
              <label className="small" style={{ fontWeight: 700 }}>
                Optional Hero Stats (up to 4 — leave blank to auto-calculate)
              </label>
              <div className="prof-repeat-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                {stats.map((st, idx) => (
                  <div key={idx} className="prof-repeat-card" style={{ padding: 10, display: "grid", gap: 6 }}>
                    <input
                      value={st.n}
                      onChange={(e) => setStats((p) => p.map((x, i) => (i === idx ? { ...x, n: e.target.value } : x)))}
                      placeholder={`Stat #${idx + 1} Value (e.g. 25+)`}
                    />
                    <input
                      value={st.l}
                      onChange={(e) => setStats((p) => p.map((x, i) => (i === idx ? { ...x, l: e.target.value } : x)))}
                      placeholder="Label (e.g. Projects)"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, paddingTop: 4 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input type="checkbox" checked={showEmail} onChange={(e) => setShowEmail(e.target.checked)} />
                <span>Show my email on the public page</span>
              </label>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input type="checkbox" checked={showPhone} onChange={(e) => setShowPhone(e.target.checked)} />
                <span>Show my phone &amp; WhatsApp on the public page</span>
              </label>
            </div>
          </div>
        </section>
      )}

      {tab === "skills" && (
        <div style={{ display: "grid", gap: 16 }}>
          <section className="card prof-section-box">
            <div className="prof-sec-head">
              <div>
                <h4>⚡ Technical Skills &amp; Proficiency ({levels.length})</h4>
                <span>Shown as interactive categorized skill cards with progress bars</span>
              </div>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setLevels((prev) => [...prev, { name: "", level: 88, category: "Frontend" }])}
              >
                + Add Technical Skill
              </button>
            </div>

            {levels.length === 0 ? (
              <p className="muted small" style={{ margin: 0 }}>
                No technical skills added yet. Click &ldquo;+ Add Technical Skill&rdquo; to add your skills &amp; percentages.
              </p>
            ) : (
              <div className="prof-repeat-list">
                {levels.map((lv, idx) => (
                  <div key={idx} className="prof-repeat-card">
                    <div className="prof-repeat-top">
                      <strong>Technical Skill #{idx + 1}</strong>
                      <button
                        type="button"
                        className="prof-del-btn"
                        onClick={() => setLevels((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="prof-repeat-grid" style={{ gridTemplateColumns: "1fr 180px 140px" }}>
                      <input
                        placeholder="Skill Name (e.g. React, Figma, Node.js)"
                        value={lv.name}
                        onChange={(e) =>
                          setLevels((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                        }
                      />
                      <select
                        value={lv.category || "Frontend"}
                        onChange={(e) =>
                          setLevels((prev) => prev.map((x, i) => (i === idx ? { ...x, category: e.target.value } : x)))
                        }
                      >
                        <option value="Frontend">Frontend</option>
                        <option value="Backend & Database">Backend &amp; Database</option>
                        <option value="Tools & Workflow">Tools &amp; Workflow</option>
                      </select>
                      <input
                        type="number"
                        min={10}
                        max={100}
                        value={lv.level}
                        onChange={(e) =>
                          setLevels((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, level: Math.min(100, Math.max(0, Number(e.target.value || 80))) } : x
                            )
                          )
                        }
                        placeholder="%"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card prof-section-box">
            <div className="prof-sec-head">
              <div>
                <h4>🛠️ My Services ({services.length})</h4>
                <span>Highlight the client services you offer on your public portfolio</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {services.length === 0 && (
                  <button type="button" className="btn ghost sm" onClick={() => setServices(DEFAULT_SERVICES)}>
                    ✨ Load Sample Services
                  </button>
                )}
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setServices((prev) => [...prev, { title: "", desc: "", color: "#22d3ee", icon: "code" }])}
                >
                  + Add Service
                </button>
              </div>
            </div>

            {services.length === 0 ? (
              <p className="muted small" style={{ margin: 0 }}>
                Default department services will show automatically, or add your own custom services.
              </p>
            ) : (
              <div className="prof-repeat-list">
                {services.map((sv, idx) => (
                  <div key={idx} className="prof-repeat-card">
                    <div className="prof-repeat-top">
                      <strong>Service #{idx + 1}</strong>
                      <button
                        type="button"
                        className="prof-del-btn"
                        onClick={() => setServices((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="prof-repeat-grid">
                      <input
                        placeholder="Service Title (e.g. UI/UX Web Design)"
                        value={sv.title}
                        onChange={(e) =>
                          setServices((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                        }
                      />
                      <select
                        value={sv.icon || "code"}
                        onChange={(e) =>
                          setServices((prev) => prev.map((x, i) => (i === idx ? { ...x, icon: e.target.value } : x)))
                        }
                      >
                        <option value="web">🌐 Web / Globe Icon</option>
                        <option value="code">💻 Code Icon</option>
                        <option value="mobile">📱 Responsive / Mobile Icon</option>
                        <option value="layers">🎨 UI / Layers Icon</option>
                        <option value="search">🔍 SEO / Search Icon</option>
                        <option value="chart">📊 Analytics / Chart Icon</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Brief description of what you deliver in this service…"
                      value={sv.desc}
                      onChange={(e) =>
                        setServices((prev) => prev.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "projects" && (
        <section className="card prof-section-box">
          <div className="prof-sec-head">
            <div>
              <h4>🚀 Featured Projects ({projects.length})</h4>
              <span>Each project opens with a full showcase page on your public profile</span>
            </div>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() =>
                setProjects([
                  ...projects,
                  { title: "", headline: "", link: "", repo: "", image: "", text: "", details: "", features: [], tech: [], role: "", timeline: "" },
                ])
              }
            >
              + Add Project
            </button>
          </div>

          {projects.length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}>
              No featured projects added yet. Click &ldquo;+ Add Project&rdquo; to showcase your work.
            </p>
          ) : (
            <div className="prof-repeat-list">
              {projects.map((p, i) => (
                <div key={i} className="prof-repeat-card">
                  <div className="prof-repeat-top">
                    <strong>Project #{i + 1}</strong>
                    <button
                      type="button"
                      className="prof-del-btn"
                      onClick={() => setProjects((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="prof-repeat-grid">
                    <input
                      placeholder="Project Title"
                      value={p.title ?? ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Headline (short catchy summary)"
                      value={p.headline ?? ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, headline: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Tech Stack (comma separated, e.g. React, TypeScript)"
                      value={Array.isArray(p.tech) ? p.tech.join(", ") : String(p.tech ?? "")}
                      onChange={(e) =>
                        setProjects((prev) =>
                          prev.map((x, idx) =>
                            idx === i
                              ? { ...x, tech: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                              : x
                          )
                        )
                      }
                    />
                    <input
                      placeholder="Your Role (e.g. Lead Developer)"
                      value={p.role ?? ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, role: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Timeline (e.g. 4 weeks)"
                      value={p.timeline ?? ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, timeline: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Live Demo URL (https://...)"
                      value={p.link ?? ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, link: e.target.value } : x)))}
                    />
                    <input
                      placeholder="GitHub / Case Link (https://github.com/...)"
                      value={p.repo ?? ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, repo: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Cover Image URL (or paste link)"
                      value={p.image && !String(p.image).startsWith("data:") ? p.image : ""}
                      onChange={(e) => setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, image: e.target.value } : x)))}
                    />
                    <label className="btn ghost sm" style={{ justifyContent: "center", cursor: "pointer" }}>
                      🖼️ Upload Cover
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) =>
                          uploadImg(e, (url) =>
                            setProjects((prev) => prev.map((x, idx) => (idx === i ? { ...x, image: url } : x)))
                          )
                        }
                      />
                    </label>
                  </div>
                  {safeImg(p.image) && (
                    <img
                      src={safeImg(p.image)}
                      alt={p.title || "Cover"}
                      style={{ width: 160, height: 96, objectFit: "cover", borderRadius: 10, border: "1px solid var(--line)" }}
                    />
                  )}
                  <textarea
                    rows={3}
                    placeholder="Detailed Case Study Description…"
                    value={p.details ?? p.text ?? ""}
                    onChange={(e) =>
                      setProjects((prev) =>
                        prev.map((x, idx) => (idx === i ? { ...x, details: e.target.value, text: e.target.value } : x))
                      )
                    }
                  />
                  <textarea
                    rows={3}
                    placeholder="Key Features (one per line)…"
                    value={(p.features ?? []).join("\n")}
                    onChange={(e) =>
                      setProjects((prev) =>
                        prev.map((x, idx) =>
                          idx === i ? { ...x, features: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) } : x
                        )
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "experience" && (
        <div style={{ display: "grid", gap: 16 }}>
          <section className="card prof-section-box">
            <div className="prof-sec-head">
              <div>
                <h4>💼 Job Experience ({experiences.length})</h4>
                <span>Displayed in your alternating Experience &amp; Education timeline</span>
              </div>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() =>
                  setExperiences((prev) => [
                    ...prev,
                    { id: `exp_${Date.now()}`, role: "", company: "", period: "", location: "", summary: "" },
                  ])
                }
              >
                + Add Experience
              </button>
            </div>

            {experiences.length === 0 ? (
              <p className="muted small" style={{ margin: 0 }}>
                No job experience added yet.
              </p>
            ) : (
              <div className="prof-repeat-list">
                {experiences.map((exp, idx) => (
                  <div key={exp.id || idx} className="prof-repeat-card">
                    <div className="prof-repeat-top">
                      <strong>Experience #{idx + 1}</strong>
                      <button
                        type="button"
                        className="prof-del-btn"
                        onClick={() => setExperiences((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="prof-repeat-grid">
                      <input
                        placeholder="Role / Position"
                        value={exp.role ?? ""}
                        onChange={(e) =>
                          setExperiences((prev) => prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))
                        }
                      />
                      <input
                        placeholder="Company / Studio"
                        value={exp.company ?? ""}
                        onChange={(e) =>
                          setExperiences((prev) => prev.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x)))
                        }
                      />
                      <input
                        placeholder="Period (e.g. 2024 – Present)"
                        value={exp.period ?? ""}
                        onChange={(e) =>
                          setExperiences((prev) => prev.map((x, i) => (i === idx ? { ...x, period: e.target.value } : x)))
                        }
                      />
                      <input
                        placeholder="Location / Remote"
                        value={exp.location ?? ""}
                        onChange={(e) =>
                          setExperiences((prev) => prev.map((x, i) => (i === idx ? { ...x, location: e.target.value } : x)))
                        }
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Key responsibilities & impact…"
                      value={exp.summary ?? ""}
                      onChange={(e) =>
                        setExperiences((prev) => prev.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card prof-section-box">
            <div className="prof-sec-head">
              <div>
                <h4>🎓 Education ({education.length})</h4>
                <span>Degrees, diplomas, or bootcamps completed</span>
              </div>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setEducation([...education, { degree: "", institution: "", year: "", details: "" }])}
              >
                + Add Education
              </button>
            </div>

            {education.length === 0 ? (
              <p className="muted small" style={{ margin: 0 }}>
                No education entries added yet.
              </p>
            ) : (
              <div className="prof-repeat-list">
                {education.map((ed, i) => (
                  <div key={i} className="prof-repeat-card">
                    <div className="prof-repeat-top">
                      <strong>Education #{i + 1}</strong>
                      <button
                        type="button"
                        className="prof-del-btn"
                        onClick={() => setEducation((prev) => prev.filter((_, idx) => idx !== i))}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="prof-repeat-grid">
                      <input
                        placeholder="Degree / Program (e.g. B.Sc. in CSE)"
                        value={ed.degree ?? ""}
                        onChange={(e) =>
                          setEducation((prev) => prev.map((x, idx) => (idx === i ? { ...x, degree: e.target.value } : x)))
                        }
                      />
                      <input
                        placeholder="Institution / University"
                        value={ed.institution ?? ""}
                        onChange={(e) =>
                          setEducation((prev) => prev.map((x, idx) => (idx === i ? { ...x, institution: e.target.value } : x)))
                        }
                      />
                      <input
                        placeholder="Year / Period (e.g. 2019 – 2023)"
                        value={ed.year ?? ""}
                        onChange={(e) =>
                          setEducation((prev) => prev.map((x, idx) => (idx === i ? { ...x, year: e.target.value } : x)))
                        }
                      />
                      <input
                        placeholder="Grade / GPA / Focus (optional)"
                        value={ed.details ?? ""}
                        onChange={(e) =>
                          setEducation((prev) => prev.map((x, idx) => (idx === i ? { ...x, details: e.target.value } : x)))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "certs" && (
        <section className="card prof-section-box">
          <div className="prof-sec-head">
            <div>
              <h4>🏅 Certificates ({certs.length})</h4>
              <span>Verified course certificates &amp; credentials</span>
            </div>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => setCerts([...certs, { title: "", issuer: "", year: "", link: "", image: "" }])}
            >
              + Add Certificate
            </button>
          </div>

          {certs.length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}>
              No certificates added yet.
            </p>
          ) : (
            <div className="prof-repeat-list">
              {certs.map((c, i) => (
                <div key={i} className="prof-repeat-card">
                  <div className="prof-repeat-top">
                    <strong>Certificate #{i + 1}</strong>
                    <button
                      type="button"
                      className="prof-del-btn"
                      onClick={() => setCerts((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="prof-repeat-grid">
                    <input
                      placeholder="Certificate Title"
                      value={c.title ?? ""}
                      onChange={(e) => setCerts((prev) => prev.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Issuing Organization"
                      value={c.issuer ?? ""}
                      onChange={(e) => setCerts((prev) => prev.map((x, idx) => (idx === i ? { ...x, issuer: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Issue Date / Year (e.g. 2025)"
                      value={c.year ?? ""}
                      onChange={(e) => setCerts((prev) => prev.map((x, idx) => (idx === i ? { ...x, year: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Credential Verify URL (https://...)"
                      value={c.link ?? ""}
                      onChange={(e) => setCerts((prev) => prev.map((x, idx) => (idx === i ? { ...x, link: e.target.value } : x)))}
                    />
                    <input
                      placeholder="Certificate Image URL (optional)"
                      value={c.image && !String(c.image).startsWith("data:") ? c.image : ""}
                      onChange={(e) => setCerts((prev) => prev.map((x, idx) => (idx === i ? { ...x, image: e.target.value } : x)))}
                    />
                    <label className="btn ghost sm" style={{ justifyContent: "center", cursor: "pointer" }}>
                      🖼️ Upload Cert Image
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={(e) =>
                          uploadImg(e, (url) =>
                            setCerts((prev) => prev.map((x, idx) => (idx === i ? { ...x, image: url } : x)))
                          )
                        }
                      />
                    </label>
                  </div>
                  {safeImg(c.image) && (
                    <img
                      src={safeImg(c.image)}
                      alt={c.title || "Certificate"}
                      style={{ width: 150, height: 92, objectFit: "cover", borderRadius: 10, border: "1px solid var(--line)" }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "contact" && (
        <section className="card prof-section-box">
          <div className="prof-sec-head">
            <div>
              <h4>📬 Contact &amp; Social Profiles</h4>
              <span>LinkedIn, Facebook, X, Instagram, WhatsApp, Telegram, GitHub &amp; Portfolio URL</span>
            </div>
          </div>
          <div className="prof-grid">
            <div className="prof-row-field">
              <label>LinkedIn URL</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">in</span>
                <input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://linkedin.com/in/..." />
              </div>
            </div>
            <div className="prof-row-field">
              <label>Facebook URL</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">f</span>
                <input value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/..." />
              </div>
            </div>
            <div className="prof-row-field">
              <label>X (Twitter) URL</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">𝕏</span>
                <input value={xUrl} onChange={(e) => setXUrl(e.target.value)} placeholder="https://x.com/..." />
              </div>
            </div>
            <div className="prof-row-field">
              <label>Instagram URL</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">📸</span>
                <input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/..." />
              </div>
            </div>
            <div className="prof-row-field">
              <label>WhatsApp Number</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">💬</span>
                <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+880 1XXX-XXXXXX" />
              </div>
            </div>
            <div className="prof-row-field">
              <label>Telegram (Username or URL)</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">✈️</span>
                <input value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="https://t.me/username or @username" />
              </div>
            </div>
            <div className="prof-row-field">
              <label>GitHub URL</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">💻</span>
                <input value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/..." />
              </div>
            </div>
            <div className="prof-row-field">
              <label>Portfolio Website URL</label>
              <div className="prof-input-wrap">
                <span className="prof-in-ic">🌐</span>
                <input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://yourportfolio.com" />
              </div>
            </div>
          </div>
        </section>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button type="button" className="btn" disabled={busy} onClick={save}>
          {busy ? "Saving…" : "💾 Save Public Page"}
        </button>
      </div>
    </div>
  );
}
