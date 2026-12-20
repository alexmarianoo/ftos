"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { applyTheme, isDarkTheme } from "@/lib/theme";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("ftos-theme", onStoreChange);
  return () => window.removeEventListener("ftos-theme", onStoreChange);
}

function getServerSnapshot() {
  return true;
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const dark = useSyncExternalStore(subscribe, isDarkTheme, getServerSnapshot);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark Mode"
      title="Dark Mode"
      onClick={() => applyTheme(!dark)}
      className={`inline-flex items-center gap-2 rounded-[var(--radius-control)] text-sm text-sidebar-foreground transition-colors duration-150 hover:bg-accent hover:text-accent-foreground ${
        compact ? "min-h-9 justify-center px-1" : "px-2 py-1.5"
      }`}
    >
      {dark ? (
        <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span
        aria-hidden="true"
        className={`relative h-5 w-9 shrink-0 rounded-full border border-input transition-colors duration-150 ${
          dark ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-card transition-[left] duration-150 ${
            dark ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
      {compact ? <span className="sr-only">Dark Mode</span> : "Dark Mode"}
    </button>
  );
}
