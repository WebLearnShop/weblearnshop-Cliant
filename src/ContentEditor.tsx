import { ChangeEvent, ReactNode, useEffect, useState } from "react";
import { ABOUT, AboutContent } from "./About";
import { DEFAULT_TESTIMONIALS, DEFAULT_WORK, TestimonialItem, WorkFeature, WorkItem } from "./App";
import { api, Row, toastOk, useLoad } from "./api";
import { FAQ, Qa } from "./Faq";
import { err } from "./pages";
import { Plan, PLANS } from "./Pricing";
import { SERVICES, Svc } from "./Services";

const SVC_CATS = ["Design", "Development", "E-commerce", "Mobile", "Marketing", "Support & Security", "Extras"];

async function resizeProjectImg(file: File, max = 1280): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const DEFAULT_HERO = {
  prefix: "We turn ideas into",
  words: ["beautiful websites", "powerful web apps", "online shops that sell", "mobile apps people love", "your dream project"],
  text: "Web Learn Shop is a team of builders crafting fast, modern and reliable websites, courses and web apps with React, TypeScript and Node.js.",
};

function ListEd<T>({
  items,
  label,
  makeEmpty,
  renderRow,
  onSave,
  onReset,
}: {
  items: T[];
  label: (item: T, i: number) => string;
  makeEmpty: () => T;
  renderRow: (item: T, setItem: (next: T) => void) => ReactNode;
  onSave: (list: T[]) => Promise<void>;
  onReset: () => Promise<void>;
}) {
  const [list, setList] = useState<T[]>(items);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setList(items);
  }, [items]);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setList(copy);
  };

  const [confirmDelIdx, setConfirmDelIdx] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const del = (idx: number) => {
    setList(list.filter((_, i) => i !== idx));
    setConfirmDelIdx(null);
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {list.map((item, i) => {
        const isOpen = !!open[i];
        return (
          <div key={i} className="card" style={{ padding: 14, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <button
                type="button"
                className="btn ghost sm"
                style={{ flex: 1, justifyContent: "flex-start" }}
                onClick={() => setOpen((p) => ({ ...p, [i]: !p[i] }))}
              >
                {isOpen ? "▾" : "▸"} {label(item, i)}
              </button>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" className="btn ghost sm" onClick={() => move(i, -1)} disabled={i === 0}>
                  ↑
                </button>
                <button type="button" className="btn ghost sm" onClick={() => move(i, 1)} disabled={i === list.length - 1}>
                  ↓
                </button>
                {confirmDelIdx === i ? (
                  <>
                    <button type="button" className="btn danger sm" onClick={() => del(i)}>
                      Confirm
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => setConfirmDelIdx(null)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn danger sm" onClick={() => setConfirmDelIdx(i)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
            {isOpen && (
              <div className="fgrid">
                {renderRow(item, (next) => setList((prev) => prev.map((x, idx) => (idx === i ? next : x))))}
              </div>
            )}
          </div>
        );
      })}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            const idx = list.length;
            setList([...list, makeEmpty()]);
            setOpen((p) => ({ ...p, [idx]: true }));
          }}
        >
          + Add new
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onSave(list);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Saving…" : "Save changes"}
        </button>
        {confirmReset ? (
          <>
            <button
              type="button"
              className="btn danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onReset();
                  setConfirmReset(false);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Confirm Reset
            </button>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn ghost"
            disabled={busy}
            onClick={() => setConfirmReset(true)}
          >
            Reset to default
          </button>
        )}
      </div>
    </div>
  );
}

export default function ContentEditor() {
  const [content, reload] = useLoad<Row>("/content", {});
  const [tab, setTab] = useState<"hero" | "about" | "services" | "pricing" | "work" | "testimonials" | "faq">("hero");

  const [prefix, setPrefix] = useState(DEFAULT_HERO.prefix);
  const [wordsText, setWordsText] = useState(DEFAULT_HERO.words.join("\n"));
  const [heroText, setHeroText] = useState(DEFAULT_HERO.text);

  const [aboutHeading, setAboutHeading] = useState(ABOUT.heading);
  const [aboutParas, setAboutParas] = useState(ABOUT.paras.join("\n\n"));
  const [aboutPoints, setAboutPoints] = useState(ABOUT.points.join("\n"));

  useEffect(() => {
    const h = content.hero ?? {};
    setPrefix(h.prefix ?? DEFAULT_HERO.prefix);
    setWordsText((h.words?.length ? h.words : DEFAULT_HERO.words).join("\n"));
    setHeroText(h.text ?? DEFAULT_HERO.text);

    const a: Partial<AboutContent> = content.about ?? {};
    setAboutHeading(a.heading ?? ABOUT.heading);
    setAboutParas((a.paras?.length ? a.paras : ABOUT.paras).join("\n\n"));
    setAboutPoints((a.points?.length ? a.points : ABOUT.points).join("\n"));
  }, [content]);

  const saveSection = async (section: string, value: unknown) => {
    try {
      await api("/content", "PUT", { [section]: value });
      toastOk(value === null ? "Reset to default ✔" : "Saved ✔ Website updated.");
      reload();
    } catch (e) {
      err(e);
    }
  };

  const services: Svc[] = Array.isArray(content.services) ? content.services : SERVICES;
  const pricing: Plan[] = Array.isArray(content.pricing) ? content.pricing : PLANS;
  const work: WorkItem[] = Array.isArray(content.work) ? content.work : DEFAULT_WORK;
  const testimonials: TestimonialItem[] = Array.isArray(content.testimonials) ? content.testimonials : DEFAULT_TESTIMONIALS;
  const faq: Qa[] = Array.isArray(content.faq) ? content.faq : FAQ;

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <h2>Website Content</h2>

      <div className="tabs" style={{ marginBottom: 0 }}>
        <button type="button" className={tab === "hero" ? "on" : ""} onClick={() => setTab("hero")}>🏠 Home banner</button>
        <button type="button" className={tab === "about" ? "on" : ""} onClick={() => setTab("about")}>ℹ️ About us</button>
        <button type="button" className={tab === "services" ? "on" : ""} onClick={() => setTab("services")}>🛠 Services</button>
        <button type="button" className={tab === "pricing" ? "on" : ""} onClick={() => setTab("pricing")}>💰 Pricing</button>
        <button type="button" className={tab === "work" ? "on" : ""} onClick={() => setTab("work")}>💼 Portfolio</button>
        <button type="button" className={tab === "testimonials" ? "on" : ""} onClick={() => setTab("testimonials")}>⭐ Testimonials</button>
        <button type="button" className={tab === "faq" ? "on" : ""} onClick={() => setTab("faq")}>❓ FAQ</button>
      </div>

      {tab === "hero" && (
        <div className="card fgrid">
          <div className="field full">
            <label>Headline prefix</label>
            <input value={prefix} onChange={(e) => setPrefix(e.target.value)} />
          </div>
          <div className="field full">
            <label>Typewriter words (one per line)</label>
            <textarea rows={5} value={wordsText} onChange={(e) => setWordsText(e.target.value)} />
          </div>
          <div className="field full">
            <label>Hero paragraph</label>
            <textarea rows={3} value={heroText} onChange={(e) => setHeroText(e.target.value)} />
          </div>
          <div className="full" style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="btn"
              onClick={() =>
                saveSection("hero", {
                  prefix,
                  words: wordsText.split("\n").map((s) => s.trim()).filter(Boolean),
                  text: heroText,
                })
              }
            >
              Save changes
            </button>
            <button type="button" className="btn ghost" onClick={() => saveSection("hero", null)}>
              Reset to default
            </button>
          </div>
        </div>
      )}

      {tab === "about" && (
        <div className="card fgrid">
          <div className="field full">
            <label>Heading</label>
            <input value={aboutHeading} onChange={(e) => setAboutHeading(e.target.value)} />
          </div>
          <div className="field full">
            <label>Paragraphs (separated by blank lines)</label>
            <textarea rows={6} value={aboutParas} onChange={(e) => setAboutParas(e.target.value)} />
          </div>
          <div className="field full">
            <label>Tick points (one per line)</label>
            <textarea rows={4} value={aboutPoints} onChange={(e) => setAboutPoints(e.target.value)} />
          </div>
          <div className="full" style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="btn"
              onClick={() =>
                saveSection("about", {
                  heading: aboutHeading,
                  paras: aboutParas.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
                  points: aboutPoints.split("\n").map((s) => s.trim()).filter(Boolean),
                })
              }
            >
              Save changes
            </button>
            <button type="button" className="btn ghost" onClick={() => saveSection("about", null)}>
              Reset to default
            </button>
          </div>
        </div>
      )}

      {tab === "services" && (
        <ListEd<Svc>
          items={services}
          label={(s, i) => `${i + 1}. ${s.icon} ${s.title || "New service"} (${s.cat})`}
          makeEmpty={() => ({ cat: "Development", icon: "🌐", title: "New Service", text: "", points: [], more: "", tools: [] })}
          onSave={(list) => saveSection("services", list)}
          onReset={() => saveSection("services", null)}
          renderRow={(s, setS) => (
            <>
              <div className="field">
                <label>Icon</label>
                <input value={s.icon} onChange={(e) => setS({ ...s, icon: e.target.value })} />
              </div>
              <div className="field">
                <label>Category</label>
                <select value={s.cat} onChange={(e) => setS({ ...s, cat: e.target.value })}>
                  {SVC_CATS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label>Title</label>
                <input value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
              </div>
              <div className="field full">
                <label>Short description</label>
                <textarea rows={2} value={s.text} onChange={(e) => setS({ ...s, text: e.target.value })} />
              </div>
              <div className="field full">
                <label>Included points (one per line)</label>
                <textarea
                  rows={4}
                  value={(s.points ?? []).join("\n")}
                  onChange={(e) => setS({ ...s, points: e.target.value.split("\n").filter((x) => x.trim().length > 0) })}
                />
              </div>
              <div className="field full">
                <label>Longer description</label>
                <textarea rows={3} value={s.more ?? ""} onChange={(e) => setS({ ...s, more: e.target.value })} />
              </div>
              <div className="field full">
                <label>Tools (one per line)</label>
                <textarea
                  rows={3}
                  value={(s.tools ?? []).join("\n")}
                  onChange={(e) => setS({ ...s, tools: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })}
                />
              </div>
            </>
          )}
        />
      )}

      {tab === "pricing" && (
        <ListEd<Plan>
          items={pricing}
          label={(p, i) => `${i + 1}. ${p.icon} ${p.name || "Plan"} — ${p.price}`}
          makeEmpty={() => ({ icon: "✨", name: "New Plan", who: "", pre: "Starting from", price: "৳ 0", feats: [], pop: false })}
          onSave={(list) => saveSection("pricing", list)}
          onReset={() => saveSection("pricing", null)}
          renderRow={(p, setP) => (
            <>
              <div className="field">
                <label>Icon</label>
                <input value={p.icon} onChange={(e) => setP({ ...p, icon: e.target.value })} />
              </div>
              <div className="field">
                <label>Name</label>
                <input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
              </div>
              <div className="field full">
                <label>Who it is for</label>
                <input value={p.who} onChange={(e) => setP({ ...p, who: e.target.value })} />
              </div>
              <div className="field">
                <label>Price prefix</label>
                <input value={p.pre} onChange={(e) => setP({ ...p, pre: e.target.value })} />
              </div>
              <div className="field">
                <label>Price</label>
                <input value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} />
              </div>
              <div className="field full">
                <label>Features (one per line)</label>
                <textarea
                  rows={4}
                  value={(p.feats ?? []).join("\n")}
                  onChange={(e) => setP({ ...p, feats: e.target.value.split("\n").filter((x) => x.trim().length > 0) })}
                />
              </div>
              <label className="full" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" checked={!!p.pop} onChange={(e) => setP({ ...p, pop: e.target.checked })} />
                <span>Most popular</span>
              </label>
            </>
          )}
        />
      )}

      {tab === "work" && (
        <ListEd<WorkItem>
          items={work}
          label={(w, i) => `${i + 1}. ${w.name || "Project"} (${w.tag || "Web"})`}
          makeEmpty={() => ({
            name: "New Project",
            headline: "",
            tag: "Web App",
            text: "",
            details: "",
            coverImage: "",
            images: [],
            client: "",
            timeline: "",
            stack: [],
            challenge: "",
            solution: "",
            liveUrl: "",
            githubUrl: "",
            otherUrl: "",
            otherLabel: "",
            features: [],
          })}
          onSave={(list) => saveSection("work", list)}
          onReset={() => saveSection("work", null)}
          renderRow={(w, setW) => {
            const gallery = w.images ?? [];
            const feats: WorkFeature[] = w.features ?? [];

            const onCoverFile = async (e: ChangeEvent<HTMLInputElement>) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const dataUrl = await resizeProjectImg(f, 1280);
                setW({ ...w, coverImage: dataUrl });
              } catch {
                // ignore invalid image
              }
              e.target.value = "";
            };

            const onGalleryFiles = async (e: ChangeEvent<HTMLInputElement>) => {
              const files = Array.from(e.target.files ?? []);
              if (!files.length) return;
              const added: string[] = [];
              for (const f of files) {
                try {
                  added.push(await resizeProjectImg(f, 1280));
                } catch {
                  // skip invalid file
                }
              }
              if (added.length) {
                setW({ ...w, images: [...gallery, ...added] });
              }
              e.target.value = "";
            };

            const onFeatureFile = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const dataUrl = await resizeProjectImg(f, 960);
                setW({
                  ...w,
                  features: feats.map((it, k) => (k === idx ? { ...it, image: dataUrl } : it)),
                });
              } catch {
                // ignore
              }
              e.target.value = "";
            };

            return (
              <>
                <div className="field">
                  <label>Project name</label>
                  <input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} />
                </div>
                <div className="field">
                  <label>Category / Tag</label>
                  <input value={w.tag} onChange={(e) => setW({ ...w, tag: e.target.value })} placeholder="E-commerce, Web App..." />
                </div>
                <div className="field full">
                  <label>Project headline (shown under cover image)</label>
                  <input
                    value={w.headline ?? ""}
                    onChange={(e) => setW({ ...w, headline: e.target.value })}
                    placeholder="Short punchy headline for cards and detail header"
                  />
                </div>
                <div className="field">
                  <label>Client</label>
                  <input value={w.client ?? ""} onChange={(e) => setW({ ...w, client: e.target.value })} />
                </div>
                <div className="field">
                  <label>Timeline</label>
                  <input value={w.timeline ?? ""} onChange={(e) => setW({ ...w, timeline: e.target.value })} placeholder="e.g. 3 weeks" />
                </div>

                {/* Cover Picture */}
                <div className="field full" style={{ padding: 12, borderRadius: 14, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <label style={{ fontWeight: 700 }}>Cover picture</label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
                    <input
                      style={{ flex: 1, minWidth: 200 }}
                      value={w.coverImage ?? ""}
                      onChange={(e) => setW({ ...w, coverImage: e.target.value })}
                      placeholder="Paste cover image URL or upload file..."
                    />
                    <label className="btn ghost sm" style={{ cursor: "pointer" }}>
                      📷 Upload cover
                      <input type="file" accept="image/*" hidden onChange={onCoverFile} />
                    </label>
                    {w.coverImage && (
                      <button type="button" className="btn danger sm" onClick={() => setW({ ...w, coverImage: "" })}>
                        Clear
                      </button>
                    )}
                  </div>
                  {w.coverImage && (
                    <img
                      src={w.coverImage}
                      alt="Cover preview"
                      style={{ marginTop: 10, width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 12, border: "1px solid var(--line)" }}
                    />
                  )}
                </div>

                {/* Additional Gallery Photos */}
                <div className="field full" style={{ padding: 12, borderRadius: 14, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <label style={{ fontWeight: 700, margin: 0 }}>Project gallery photos ({gallery.length})</label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <label className="btn ghost sm" style={{ cursor: "pointer" }}>
                        🖼 + Upload photos
                        <input type="file" accept="image/*" multiple hidden onChange={onGalleryFiles} />
                      </label>
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => setW({ ...w, images: [...gallery, ""] })}
                      >
                        + Add image URL
                      </button>
                    </div>
                  </div>
                  {gallery.length > 0 && (
                    <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                      {gallery.map((imgUrl, idx) => (
                        <div key={idx} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          {imgUrl && (
                            <img
                              src={imgUrl}
                              alt={`Gallery ${idx + 1}`}
                              style={{ width: 64, height: 44, objectFit: "cover", borderRadius: 8, border: "1px solid var(--line)" }}
                            />
                          )}
                          <input
                            style={{ flex: 1, minWidth: 180 }}
                            value={imgUrl}
                            placeholder={`Photo ${idx + 1} URL`}
                            onChange={(e) =>
                              setW({ ...w, images: gallery.map((x, k) => (k === idx ? e.target.value : x)) })
                            }
                          />
                          <button
                            type="button"
                            className="btn danger sm"
                            onClick={() => setW({ ...w, images: gallery.filter((_, k) => k !== idx) })}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="field full">
                  <label>Short summary</label>
                  <textarea rows={2} value={w.text} onChange={(e) => setW({ ...w, text: e.target.value })} />
                </div>
                <div className="field full">
                  <label>Full project details</label>
                  <textarea
                    rows={3}
                    value={w.details ?? ""}
                    onChange={(e) => setW({ ...w, details: e.target.value })}
                    placeholder="Detailed overview shown when visitors open the project..."
                  />
                </div>
                <div className="field">
                  <label>Challenge</label>
                  <textarea rows={2} value={w.challenge ?? ""} onChange={(e) => setW({ ...w, challenge: e.target.value })} />
                </div>
                <div className="field">
                  <label>Solution</label>
                  <textarea rows={2} value={w.solution ?? ""} onChange={(e) => setW({ ...w, solution: e.target.value })} />
                </div>
                <div className="field full">
                  <label>Tech stack (comma separated)</label>
                  <input
                    value={(w.stack ?? []).join(", ")}
                    onChange={(e) => setW({ ...w, stack: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                  />
                </div>

                {/* Project Links */}
                <div className="field">
                  <label>Live URL</label>
                  <input
                    value={w.liveUrl ?? w.url ?? ""}
                    onChange={(e) => setW({ ...w, liveUrl: e.target.value, url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="field">
                  <label>GitHub URL</label>
                  <input
                    value={w.githubUrl ?? ""}
                    onChange={(e) => setW({ ...w, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                  />
                </div>
                <div className="field">
                  <label>Other link label (optional)</label>
                  <input
                    value={w.otherLabel ?? ""}
                    onChange={(e) => setW({ ...w, otherLabel: e.target.value })}
                    placeholder="e.g. Figma Design / Case Study"
                  />
                </div>
                <div className="field">
                  <label>Other link URL</label>
                  <input
                    value={w.otherUrl ?? ""}
                    onChange={(e) => setW({ ...w, otherUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>

                {/* Individual Features with Feature Photos */}
                <div className="field full" style={{ padding: 14, borderRadius: 16, background: "var(--bg2)", border: "1px solid var(--line)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <div>
                      <strong style={{ display: "block" }}>Project Features ({feats.length})</strong>
                      <span className="muted small">Add each feature separately with its own title, description, and picture.</span>
                    </div>
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => setW({ ...w, features: [...feats, { title: "", description: "", image: "" }] })}
                    >
                      + Add Feature
                    </button>
                  </div>

                  {feats.length > 0 && (
                    <div style={{ display: "grid", gap: 10 }}>
                      {feats.map((feat, idx) => (
                        <div key={idx} className="card" style={{ padding: 12, display: "grid", gap: 10 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <strong className="small">Feature #{idx + 1}</strong>
                            <button
                              type="button"
                              className="btn danger sm"
                              onClick={() => setW({ ...w, features: feats.filter((_, k) => k !== idx) })}
                            >
                              Delete feature
                            </button>
                          </div>
                          <div className="field">
                            <label>Feature title</label>
                            <input
                              value={feat.title}
                              placeholder="e.g. Real-time bKash Checkout"
                              onChange={(e) =>
                                setW({
                                  ...w,
                                  features: feats.map((it, k) => (k === idx ? { ...it, title: e.target.value } : it)),
                                })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Feature description</label>
                            <textarea
                              rows={2}
                              value={feat.description}
                              placeholder="Explain what this feature does..."
                              onChange={(e) =>
                                setW({
                                  ...w,
                                  features: feats.map((it, k) => (k === idx ? { ...it, description: e.target.value } : it)),
                                })
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Feature picture (optional)</label>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                              <input
                                style={{ flex: 1, minWidth: 180 }}
                                value={feat.image ?? ""}
                                placeholder="Paste image URL or upload..."
                                onChange={(e) =>
                                  setW({
                                    ...w,
                                    features: feats.map((it, k) => (k === idx ? { ...it, image: e.target.value } : it)),
                                  })
                                }
                              />
                              <label className="btn ghost sm" style={{ cursor: "pointer" }}>
                                📷 Upload photo
                                <input type="file" accept="image/*" hidden onChange={(ev) => onFeatureFile(idx, ev)} />
                              </label>
                              {feat.image && (
                                <button
                                  type="button"
                                  className="btn danger sm"
                                  onClick={() =>
                                    setW({
                                      ...w,
                                      features: feats.map((it, k) => (k === idx ? { ...it, image: "" } : it)),
                                    })
                                  }
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            {feat.image && (
                              <img
                                src={feat.image}
                                alt={`Feature ${idx + 1} preview`}
                                style={{ marginTop: 8, width: "100%", maxHeight: 140, objectFit: "cover", borderRadius: 10, border: "1px solid var(--line)" }}
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            );
          }}
        />
      )}

      {tab === "testimonials" && (
        <ListEd<TestimonialItem>
          items={testimonials}
          label={(t, i) => `${i + 1}. ${t.name || "Client"} — ${t.project || ""}`}
          makeEmpty={() => ({ name: "Client Name", role: "Founder", project: "Website", quote: "", rating: 5 })}
          onSave={(list) => saveSection("testimonials", list)}
          onReset={() => saveSection("testimonials", null)}
          renderRow={(t, setT) => (
            <>
              <div className="field">
                <label>Client name</label>
                <input value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} />
              </div>
              <div className="field">
                <label>Role / Company</label>
                <input value={t.role} onChange={(e) => setT({ ...t, role: e.target.value })} />
              </div>
              <div className="field">
                <label>Project tag</label>
                <input value={t.project} onChange={(e) => setT({ ...t, project: e.target.value })} />
              </div>
              <div className="field">
                <label>Rating (1–5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={t.rating ?? 5}
                  onChange={(e) => setT({ ...t, rating: Math.min(5, Math.max(1, Number(e.target.value))) })}
                />
              </div>
              <div className="field full">
                <label>Quote</label>
                <textarea rows={3} value={t.quote} onChange={(e) => setT({ ...t, quote: e.target.value })} />
              </div>
            </>
          )}
        />
      )}

      {tab === "faq" && (
        <ListEd<Qa>
          items={faq}
          label={(q, i) => `${i + 1}. ${q.q || "Question"}`}
          makeEmpty={() => ({ q: "New question", a: "" })}
          onSave={(list) => saveSection("faq", list)}
          onReset={() => saveSection("faq", null)}
          renderRow={(q, setQ) => (
            <>
              <div className="field full">
                <label>Question</label>
                <input value={q.q} onChange={(e) => setQ({ ...q, q: e.target.value })} />
              </div>
              <div className="field full">
                <label>Answer</label>
                <textarea rows={3} value={q.a} onChange={(e) => setQ({ ...q, a: e.target.value })} />
              </div>
            </>
          )}
        />
      )}
    </div>
  );
}
