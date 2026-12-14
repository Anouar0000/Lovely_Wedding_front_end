import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { TRACKED_SECTIONS, getLineFromPath, homePathFor } from "./siteNavItems";

/** Past this many px the bar turns into frosted glass and gets slimmer */
const SCROLLED_AT = 8;
/** The bar only hides on scroll-down once we are past this point */
const HIDE_AFTER = 160;
/** Ignore tiny scroll jitter (trackpads, iOS bounce) */
const SCROLL_DELTA = 6;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * `scrolled` once the page moves, `hidden` while scrolling down
 * (shown again on any scroll up). Never hides while `locked`.
 */
export function useSmartHeader(locked) {
  const [state, setState] = useState(() => ({
    scrolled: typeof window !== "undefined" && window.scrollY > SCROLLED_AT,
    hidden: false,
  }));

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY);
      const dy = y - lastY;
      if (Math.abs(dy) < SCROLL_DELTA && y > SCROLLED_AT) return;
      lastY = y;
      setState((prev) => {
        const scrolled = y > SCROLLED_AT;
        let hidden = prev.hidden;
        if (locked || y < HIDE_AFTER) hidden = false;
        else if (dy > 0) hidden = true;
        else if (dy < 0) hidden = false;
        return prev.scrolled === scrolled && prev.hidden === hidden
          ? prev
          : { scrolled, hidden };
      });
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [locked]);

  const reveal = useCallback(
    () => setState((prev) => (prev.hidden ? { ...prev, hidden: false } : prev)),
    []
  );

  return { ...state, reveal };
}

/** Which tracked home section (if any) sits in the upper-middle of the screen */
export function useActiveSection(enabled) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return undefined;
    }
    let ticking = false;
    const check = () => {
      ticking = false;
      const mid = window.innerHeight * 0.4;
      const found = TRACKED_SECTIONS.find((id) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect && rect.top <= mid && rect.bottom > mid;
      });
      setActive(found || null);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [enabled]);

  return active;
}

/**
 * Resolves and follows a nav link (route, home section or external URL).
 * Returns { line, homePath, follow(link), hrefFor(link) }.
 */
export function useNavLinks() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const line = getLineFromPath(pathname);
  const homePath = homePathFor(line);

  const sectionHome = useCallback(
    (link) => {
      if (link.home === "current") return homePath;
      return homePathFor(link.home);
    },
    [homePath]
  );

  const hrefFor = useCallback(
    (link) => {
      if (link.href) return link.href;
      if (link.section) return `${sectionHome(link)}#${link.section}`;
      return link.to;
    },
    [sectionHome]
  );

  const follow = useCallback(
    (link) => {
      if (link.href) return; // native <a target="_blank">
      if (link.section) {
        const home = sectionHome(link);
        const el = pathname === home ? document.getElementById(link.section) : null;
        if (el) {
          el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
          window.history.replaceState(null, "", `#${link.section}`);
        } else {
          navigate(`${home}#${link.section}`);
        }
        return;
      }
      navigate(link.to);
    },
    [navigate, pathname, sectionHome]
  );

  return { line, homePath, follow, hrefFor };
}
