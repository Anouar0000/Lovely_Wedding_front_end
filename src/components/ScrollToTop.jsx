import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Remonte en haut à chaque changement de route (évite milieu/fin de page). */
function ScrollToTop() {
  const { pathname, search, state } = useLocation();
  const keepScroll = Boolean(state?.keepScroll);

  useEffect(() => {
    if (!keepScroll) window.scrollTo(0, 0);
  }, [pathname, search, keepScroll]);

  return null;
}

export default ScrollToTop;
