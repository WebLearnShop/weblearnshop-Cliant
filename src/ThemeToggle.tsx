import { useState } from "react";
import { getTheme, Theme, toggleTheme } from "./theme";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => getTheme());

  const onToggle = () => {
    setTheme(toggleTheme());
  };

  return (
    <button
      type="button"
      className="theme-btn"
      onClick={onToggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span aria-hidden="true">{theme === "dark" ? "☀️" : "🌙"}</span>
    </button>
  );
}
