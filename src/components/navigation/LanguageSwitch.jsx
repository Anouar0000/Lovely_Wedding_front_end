import React, { useSyncExternalStore } from "react";

/**
 * FR / AR language preference.
 * Only the choice is stored for now (localStorage + <html lang>): the Arabic
 * translation of the site does not exist yet. When it does, read
 * `useSiteLanguage()` wherever text is rendered (and set dir="rtl").
 */
export const SITE_LANGUAGES = [
  { code: "fr", label: "FR", name: "Français" },
  { code: "ar", label: "AR", name: "العربية" },
];

const STORAGE_KEY = "lw-lang";
const listeners = new Set();

function readLanguage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return SITE_LANGUAGES.some((l) => l.code === saved) ? saved : "fr";
  } catch {
    return "fr";
  }
}

export function setSiteLanguage(code) {
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* private mode: keep it in memory only */
  }
  document.documentElement.lang = code;
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useSiteLanguage() {
  return useSyncExternalStore(subscribe, readLanguage, () => "fr");
}

/** Figma "toggle button" (2190:509): 82×34 pill, active segment slides */
function LanguageSwitch({ className = "" }) {
  const lang = useSiteLanguage();
  const activeIndex = Math.max(
    0,
    SITE_LANGUAGES.findIndex((l) => l.code === lang)
  );

  return (
    <div
      role="radiogroup"
      aria-label="Langue"
      className={`relative inline-flex h-[34px] w-[82px] shrink-0 items-center rounded-full border border-[#E6DCD2] bg-white p-[2px] ${className}`}
    >
      <span
        aria-hidden
        className="absolute left-[2px] top-[2px] h-[28px] w-[38px] rounded-full bg-lw-primary transition-transform duration-300 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none"
        style={{ transform: `translateX(${activeIndex * 38}px)` }}
      />
      {SITE_LANGUAGES.map((l) => {
        const on = l.code === lang;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={l.name}
            onClick={() => setSiteLanguage(l.code)}
            className={`relative z-10 flex h-[28px] flex-1 items-center justify-center rounded-full font-glacial text-[11.5px] font-bold leading-none transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-primary ${
              on ? "text-white" : "text-[#766B65] hover:text-lw-ink"
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}

export default LanguageSwitch;
