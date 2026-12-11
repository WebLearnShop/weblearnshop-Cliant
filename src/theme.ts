export type Theme = "light" | "dark";

const KEY = "fwd_theme";

export function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore storage errors
  }
  return "dark";
}

export function applyTheme(theme: Theme): Theme {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // ignore storage errors
  }
  return theme;
}

export function initTheme(): Theme {
  const t = getTheme();
  document.documentElement.dataset.theme = t;
  return t;
}

export function toggleTheme(): Theme {
  const next: Theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  return applyTheme(next);
}
