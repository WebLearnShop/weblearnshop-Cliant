import { useCallback, useEffect, useState } from "react";
import { reducedMotion } from "./effects";
import heroTeamImg from "./assets/images/hero_agency_team_1796336475029.jpg";
import heroArchImg from "./assets/images/hero_web_architecture_1796336475311.jpg";
import heroMobileImg from "./assets/images/hero_mobile_commerce_1796336475280.jpg";

type Slide = {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
};

const SLIDES: Slide[] = [
  {
    src: heroTeamImg,
    alt: "Our web development and UI/UX design team collaborating together",
    title: "Together we build better",
    subtitle: "DESIGN · CODE · LAUNCH",
  },
  {
    src: heroArchImg,
    alt: "Modern full-stack web engineering workstation and analytics dashboard",
    title: "Fast & scalable architecture",
    subtitle: "REACT · TYPESCRIPT · NODE.JS",
  },
  {
    src: heroMobileImg,
    alt: "Responsive e-commerce web and mobile storefront showcase",
    title: "Built for real customers",
    subtitle: "E-COMMERCE · APPS · GROWTH",
  },
];

export default function HeroSlider() {
  const [cur, setCur] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [broken, setBroken] = useState<Record<number, boolean>>({});

  const go = useCallback(
    (nextIndex: number) => {
      const target = ((nextIndex % SLIDES.length) + SLIDES.length) % SLIDES.length;
      if (target === cur) return;
      setLeaving(cur);
      setCur(target);
      window.setTimeout(() => {
        setLeaving((prev) => (prev === cur ? null : prev));
      }, 800);
    },
    [cur]
  );

  const next = useCallback(() => {
    go(cur + 1);
  }, [cur, go]);

  useEffect(() => {
    if (paused || reducedMotion()) return;
    const id = window.setInterval(next, 4200);
    return () => window.clearInterval(id);
  }, [paused, next]);

  return (
    <div
      className="hslider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="hslider-stage"
        onClick={next}
        role="button"
        tabIndex={0}
        aria-label="Next team photo"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            next();
          }
        }}
      >
        {SLIDES.map((s, i) => {
          let cls = "hidden";
          if (i === cur) cls = "front";
          else if (i === leaving) cls = "leave";
          else if (i === (cur + 1) % SLIDES.length) cls = "behind";

          return (
            <div key={s.src} className={`hslide ${cls}`}>
              {!broken[i] ? (
                <img
                  src={s.src}
                  alt={s.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setBroken((b) => ({ ...b, [i]: true }))}
                />
              ) : (
                <div className="hslide-fallback">
                  <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <rect x="6" y="10" width="52" height="38" rx="6" />
                    <path d="M6 20h52M22 31l-6 5 6 5M42 31l6 5-6 5M34 29l-4 14" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <strong>Web Learn Shop</strong>
                  <span className="small muted">{s.alt}</span>
                </div>
              )}
              {s.title && (
                <div className="hslide-badge">
                  <strong>{s.title}</strong>
                  {s.subtitle && <span>{s.subtitle}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="hdots" role="tablist" aria-label="Slider navigation">
        {SLIDES.map((s, i) => (
          <button
            key={s.src}
            type="button"
            className={i === cur ? "on" : ""}
            aria-label={`Slide ${i + 1}`}
            aria-selected={i === cur}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </div>
  );
}
