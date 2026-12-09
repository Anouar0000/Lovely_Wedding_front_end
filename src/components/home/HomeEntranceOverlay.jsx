import React, { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "lw_home_entrance_seen";
const FADE_DURATION_MS = 900;
const FALLBACK_MAX_MS = 5500;
const VIDEO_SRC = `${process.env.PUBLIC_URL || ""}/assets/videos/home-entrance.mp4`;

function shouldPlayEntrance() {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") return false;
  if (!window.matchMedia("(min-width: 1024px)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;

  const params = new URLSearchParams(window.location.search);
  if (params.get("skipIntro") === "1" || params.get("preview") === "1") {
    return false;
  }
  if (params.get("replayIntro") === "1") {
    return true;
  }

  try {
    return window.sessionStorage.getItem(STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

function markEntranceSeen() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* ignore storage restrictions */
  }
}

/**
 * Desktop-only home entrance video overlay (dove opening curtains).
 * Plays once per session over the already-rendered HomePage and cross-fades to transparent.
 */
function HomeEntranceOverlay() {
  const [phase, setPhase] = useState(() => (shouldPlayEntrance() ? "playing" : "done"));
  const videoRef = useRef(null);
  const fadingRef = useRef(false);
  const fadeTimerRef = useRef(null);

  const startFadeOut = useCallback(() => {
    if (fadingRef.current) return;
    fadingRef.current = true;
    markEntranceSeen();
    setPhase("fading");
    fadeTimerRef.current = window.setTimeout(() => {
      setPhase("done");
    }, FADE_DURATION_MS);
  }, []);

  useEffect(() => {
    if (phase !== "playing") return undefined;
    markEntranceSeen();

    const el = videoRef.current;
    if (el) {
      const playPromise = el.play?.();
      if (playPromise?.catch) {
        playPromise.catch(() => {
          startFadeOut();
        });
      }
    }

    const fallbackId = window.setTimeout(startFadeOut, FALLBACK_MAX_MS);
    const onKeyDown = (e) => {
      if (e.key === "Escape") startFadeOut();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(fallbackId);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, startFadeOut]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  if (phase === "done") return null;

  const isFading = phase === "fading";

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || fadingRef.current) return;
    const { currentTime, duration } = el;
    // Start cross-fading right as the curtains part open so the real home page emerges behind them
    if (Number.isFinite(duration) && duration > 1.2 && currentTime >= duration - 0.85) {
      startFadeOut();
    } else if (currentTime >= 2.15) {
      startFadeOut();
    }
  };

  return (
    <div
      role="presentation"
      onClick={startFadeOut}
      style={{ transitionDuration: `${FADE_DURATION_MS}ms` }}
      className={`fixed inset-0 z-[9999] hidden cursor-pointer items-center justify-center bg-[#F7F2EC] transition-opacity ease-out lg:flex ${
        isFading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        autoPlay
        muted
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={startFadeOut}
        onError={startFadeOut}
        aria-label="Animation d'ouverture Lovely Wedding"
        className="h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          startFadeOut();
        }}
        className={`absolute bottom-7 right-8 rounded-full border border-[#4B4242]/20 bg-[#F7F2EC]/85 px-4 py-1.5 font-glacial text-[12px] tracking-[0.08em] text-[#4B4242] backdrop-blur-sm transition-opacity duration-300 hover:bg-white ${
          isFading ? "opacity-0" : "opacity-100"
        }`}
      >
        Passer →
      </button>
    </div>
  );
}

export default HomeEntranceOverlay;
