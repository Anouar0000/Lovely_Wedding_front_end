import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Remonte en haut à chaque changement de route (évite milieu/fin de page). */
function ScrollToTop() {
  const { pathname, search, state } = useLocation();
  const keepScroll = Boolean(state?.keepScroll);

  useEffect(() => {
    if (!keepScroll) window.scrollTo(0, 0);
  }, [pathname, search, keepScroll]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const inEmbedFrame =
      typeof window !== "undefined" &&
      (window.self !== window.top || params.get("hideScrollbar") === "1");
    if (!inEmbedFrame) return undefined;

    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById("root");
    html.classList.add("hide-scrollbar");
    body.classList.add("hide-scrollbar");
    root?.classList.add("hide-scrollbar");
    html.style.overflowX = "hidden";
    body.style.overflowX = "hidden";
    return () => {
      html.classList.remove("hide-scrollbar");
      body.classList.remove("hide-scrollbar");
      root?.classList.remove("hide-scrollbar");
    };
  }, [search]);

  return null;
}

export default ScrollToTop;
