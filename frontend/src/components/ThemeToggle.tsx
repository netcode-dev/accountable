import { Moon } from "lucide-react";
import { useState } from "react";
import { applyTheme, savedTheme } from "../lib/theme";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(savedTheme);
  const dark = theme === "dark";

  const toggle = () => {
    const next = dark ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };

  return (
    <button
      role="switch"
      aria-checked={dark}
      className="flex w-full items-center gap-[11px] rounded-[10px] p-2.5 hover:bg-white/10"
      onClick={toggle}
    >
      <Moon className="size-[18px]" strokeWidth={1.8} aria-hidden />
      Dark mode
      <span
        className={`ml-auto flex h-4 w-7 rounded-full p-0.5 ${dark ? "bg-sea justify-end" : "bg-white/25"}`}
        aria-hidden
      >
        <span className="size-3 rounded-full bg-white" />
      </span>
    </button>
  );
}
