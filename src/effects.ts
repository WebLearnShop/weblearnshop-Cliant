export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function initScrollProgress(): () => void {
  const bar = document.querySelector<HTMLElement>(".sprog");
  const topBtn = document.querySelector<HTMLElement>(".totop");

  const update = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
    if (bar) bar.style.width = `${pct}%`;
    if (topBtn) {
      if (window.scrollY > 420) topBtn.classList.add("show");
      else topBtn.classList.remove("show");
    }
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  return () => {
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
  };
}

export function initCounters(root: ParentNode = document): () => void {
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-count]"));
  if (!els.length) return () => {};

  const finish = (el: HTMLElement) => {
    const target = Number(el.dataset.count ?? "0");
    const suffix = el.dataset.suffix ?? "";
    el.textContent = `${target}${suffix}`;
  };

  if (reducedMotion() || typeof IntersectionObserver === "undefined") {
    els.forEach(finish);
    return () => {};
  }

  const seen = new WeakSet<HTMLElement>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        if (seen.has(el)) continue;
        seen.add(el);
        const target = Number(el.dataset.count ?? "0");
        const suffix = el.dataset.suffix ?? "";
        const start = performance.now();
        const dur = 900;
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = `${Math.round(target * eased)}${suffix}`;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        io.unobserve(el);
      }
    },
    { threshold: 0.25 }
  );

  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

export function initReveals(root: ParentNode = document): () => void {
  const els = Array.from(root.querySelectorAll<HTMLElement>(".rv, .rv3"));
  if (!els.length) return () => {};

  const show = (el: HTMLElement) => {
    if (el.classList.contains("rv")) el.classList.add("in");
    if (el.classList.contains("rv3")) el.classList.add("in3");
  };

  if (reducedMotion() || typeof IntersectionObserver === "undefined") {
    els.forEach(show);
    return () => {};
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          show(entry.target as HTMLElement);
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );

  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
