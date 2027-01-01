import { useLayoutEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
const key = "traceqa-appearance";
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved
      ? saved === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
  });
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      className="theme"
      aria-label={label}
      title={label}
      onClick={() => {
        setDark(!dark);
        localStorage.setItem(key, dark ? "light" : "dark");
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
