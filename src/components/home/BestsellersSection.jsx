import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { homeDigitalAssets as a } from "./homeDigitalAssets";
import { INVITATION_VIDEOS } from "../../assets/videos/inviteVideos";

/** Mobile : taille dynamique selon la carte centrée */
const MOBILE_CARDS = [
  {
    src: a.bestsellerLeft,
    alt: "",
    mobileOrder: "order-2",
  },
  {
    src: a.bestsellerCenter,
    alt: "Best-seller Delicate Beige",
    mobileOrder: "order-1",
  },
  {
    src: a.bestsellerRight,
    alt: "",
    mobileOrder: "order-3",
  },
];

/** Desktop : 6 vidéos individuelles (3 visibles à la fois, style Gisou) */
const DESKTOP_BESTSELLERS = [
  {
    slug: "bridgerton",
    title: "Bridgerton",
    subtitle: "Enveloppe nacrée · Version Digitale",
    poster: a.bsCard1,
    video: INVITATION_VIDEOS.bridgerton,
  },
  {
    slug: "majestic-white",
    title: "Majestic White",
    subtitle: "Dentelle & cachet · Version Digitale",
    poster: a.heroCoverMajestic,
    video: INVITATION_VIDEOS["majestic-white"],
  },
  {
    slug: "sidi-bousaid",
    title: "Sidi Bou Said",
    subtitle: "Côte méditerranéenne · Version Digitale",
    poster: a.heroCoverSidi,
    video: INVITATION_VIDEOS["sidi-bousaid"],
  },
  {
    slug: "dolce-vita",
    title: "Dolce Vita",
    subtitle: "Riviera italienne · Version Digitale",
    poster: a.heroCoverDolce,
    video: INVITATION_VIDEOS["dolce-vita"],
  },
  {
    slug: "club-capri",
    title: "Club Capri",
    subtitle: "French Riviera · Version Digitale",
    poster: a.heroCoverCapri,
    video: INVITATION_VIDEOS["club-capri"],
  },
  {
    slug: "sakura-koi",
    title: "Sakura Koi",
    subtitle: "Jardin japonais · Version Digitale",
    poster: a.heroCoverSakura,
    video: INVITATION_VIDEOS["sakura-koi"],
  },
];

const VISIBLE_SLOTS = 3;
const MAX_WINDOW_START = DESKTOP_BESTSELLERS.length - VISIBLE_SLOTS; // 3

function computeLayoutMetrics(viewportWidth, windowHeight) {
  const safeViewportW = viewportWidth > 0 ? viewportWidth : 950;
  const safeWindowH = windowHeight > 0 ? windowHeight : 860;
  const gap = safeViewportW >= 820 ? 30 : 20;
  const maxByViewportHeight = Math.min(550, Math.max(330, safeWindowH - 235));
  const maxByViewportWidth = (safeViewportW - 2 * gap) / 1.6182;
  const hBig = Math.floor(Math.max(310, Math.min(maxByViewportHeight, maxByViewportWidth)));
  const wBig = Math.round(hBig * 0.6);
  const hSmall = Math.round(hBig * (420 / 550));
  const wSmall = Math.round(hSmall * (280 / 420));
  return { gap, hBig, wBig, hSmall, wSmall, step: wSmall + gap };
}

/** Best-sellers — mobile: rail centré · desktop: vitrine 6 vidéos glissables (3 visibles) */
function BestsellersSection() {
  const navigate = useNavigate();
  const railRef = useRef(null);
  const cardRefs = useRef([]);
  const viewportRef = useRef(null);
  const activeVideoRef = useRef(null);

  /** Mobile active card (featured = 1 au chargement) */
  const [mobileActiveIndex, setMobileActiveIndex] = useState(1);

  /** Desktop: active video index (0..5) + viewport start index (0..3) + manual pause toggle */
  const [activeIdx, setActiveIdx] = useState(0);
  const [windowStart, setWindowStart] = useState(0);
  const [isPausedManually, setIsPausedManually] = useState(false);

  /** Responsive dimensions for exact 3-card fit without overflow */
  const [metrics, setMetrics] = useState(() =>
    computeLayoutMetrics(
      typeof window !== "undefined" ? Math.min(950, window.innerWidth - 460) : 950,
      typeof window !== "undefined" ? window.innerHeight : 860
    )
  );

  /** Smooth pointer drag state */
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const dragStateRef = useRef({
    pointerId: null,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    deltaX: 0,
    didMove: false,
    suppressClick: false,
  });
  const suppressTimerRef = useRef(0);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;

    let raf = 0;
    let settleTimer = 0;

    const updateActive = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        setMobileActiveIndex(1);
        return;
      }

      const railRect = rail.getBoundingClientRect();
      const centerX = railRect.left + railRect.width / 2;
      let best = 0;
      let bestDist = Infinity;

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dist = Math.abs(r.left + r.width / 2 - centerX);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });

      setMobileActiveIndex((prev) => (prev === best ? prev : best));
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateActive);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(updateActive, 120);
    };

    updateActive();
    rail.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      rail.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  /** Measure desktop carousel viewport cleanly */
  const updateMetrics = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const width = vp.clientWidth;
    if (width <= 0) return;
    setMetrics(computeLayoutMetrics(width, window.innerHeight));
  }, []);

  useLayoutEffect(() => {
    updateMetrics();
    const vp = viewportRef.current;
    if (!vp) return undefined;

    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateMetrics);
      ro.observe(vp);
    }
    window.addEventListener("resize", updateMetrics);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateMetrics);
    };
  }, [updateMetrics]);

  /** Auto-play the active video whenever activeIdx changes (unless manually paused) */
  useEffect(() => {
    const vid = activeVideoRef.current;
    if (!vid) return;
    if (isPausedManually) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  }, [activeIdx, isPausedManually]);

  useEffect(() => {
    return () => {
      window.clearTimeout(suppressTimerRef.current);
    };
  }, []);

  const selectVideoIndex = useCallback((nextIdx) => {
    const clamped = Math.max(0, Math.min(DESKTOP_BESTSELLERS.length - 1, nextIdx));
    const nextStart = Math.min(clamped, MAX_WINDOW_START);
    setActiveIdx(clamped);
    setWindowStart(nextStart);
    setIsPausedManually(false);
  }, []);

  const handleCardClick = (idx) => {
    if (dragStateRef.current.suppressClick) return;
    if (idx === activeIdx) {
      setIsPausedManually((prev) => !prev);
    } else {
      selectVideoIndex(idx);
    }
  };

  /** Apply rubber-band resistance only when dragging beyond 0 or MAX_WINDOW_START */
  const clampTrackOffsetWithResistance = (rawTranslateX) => {
    const minTranslate = -MAX_WINDOW_START * metrics.step;
    if (rawTranslateX > 0) {
      return rawTranslateX * 0.25;
    }
    if (rawTranslateX < minTranslate) {
      return minTranslate + (rawTranslateX - minTranslate) * 0.25;
    }
    return rawTranslateX;
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: now,
      velocityX: 0,
      deltaX: 0,
      didMove: false,
      suppressClick: false,
    };
  };

  const handlePointerMove = (e) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(1, now - ds.lastTime);
    const instVel = (e.clientX - ds.lastX) / dt;
    ds.velocityX = ds.velocityX * 0.6 + instVel * 0.4;
    ds.lastX = e.clientX;
    ds.lastTime = now;
    ds.deltaX = e.clientX - ds.startX;

    if (!ds.didMove && Math.abs(ds.deltaX) >= 6) {
      ds.didMove = true;
      setIsDragging(true);
      if (e.currentTarget.setPointerCapture) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* ignore pointer capture restrictions */
        }
      }
    }
    if (ds.didMove) {
      setDragOffsetPx(ds.deltaX);
    }
  };

  const finishDrag = (e) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;

    const didMove = ds.didMove;
    const deltaX = ds.deltaX;
    const velocityX = ds.velocityX;

    ds.active = false;
    ds.pointerId = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (!didMove) return;

    ds.suppressClick = true;
    window.clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => {
      dragStateRef.current.suppressClick = false;
    }, 80);

    const baseX = -windowStart * metrics.step;
    const projectedX = baseX + deltaX + velocityX * 110;
    const rawStep = -projectedX / metrics.step;

    // Last 3 items special behavior:
    // - Dragging past the end (or swiping left while at windowStart === 3) plays the rightmost video (#5) in place.
    // - The middle video (#4) among the final 3 stays click-only; dragging back right returns smoothly.
    if (
      rawStep > MAX_WINDOW_START + 0.18 ||
      (windowStart === MAX_WINDOW_START && activeIdx === MAX_WINDOW_START && deltaX < -28)
    ) {
      setWindowStart(MAX_WINDOW_START);
      setActiveIdx(DESKTOP_BESTSELLERS.length - 1);
      setIsPausedManually(false);
      return;
    }

    if (windowStart === MAX_WINDOW_START && activeIdx > MAX_WINDOW_START && deltaX > 28 && rawStep > MAX_WINDOW_START - 0.5) {
      setWindowStart(MAX_WINDOW_START);
      setActiveIdx(MAX_WINDOW_START);
      setIsPausedManually(false);
      return;
    }

    const snappedWindow = Math.max(0, Math.min(MAX_WINDOW_START, Math.round(rawStep)));
    setWindowStart(snappedWindow);
    setActiveIdx(snappedWindow);
    setIsPausedManually(false);
  };

  const activeItem = DESKTOP_BESTSELLERS[activeIdx];
  const baseTranslateX = -windowStart * metrics.step;
  const currentTranslateX = isDragging
    ? clampTrackOffsetWithResistance(baseTranslateX + dragOffsetPx)
    : baseTranslateX;
  const viewportTrackWidth = metrics.wBig + metrics.wSmall * 2 + metrics.gap * 2;

  return (
    <section className="overflow-x-clip bg-white pb-12 pt-8 lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:pb-[clamp(24px,4dvh,52px)] lg:pt-[clamp(80px,10dvh,108px)]">
      {/* ─── Mobile layout (unchanged) ─── */}
      <div className="lg:hidden">
        <div className="mx-auto w-full max-w-[428px]">
          <h2 className="px-4 text-center font-lora text-[26px] font-medium leading-9 tracking-[-0.01em] text-lw-text">
            Les Best-Sellers
          </h2>
          <p className="mx-auto mt-2 max-w-[calc(100%-32px)] text-center font-glacial text-[16px] font-normal leading-6 text-lw-muted min-[385px]:w-[357px] min-[385px]:whitespace-nowrap min-[385px]:text-[18px]">
            Les créations que vous avez le plus aimées.
          </p>
        </div>

        <div
          ref={railRef}
          className="mt-[35px] flex snap-x snap-mandatory items-end gap-6 overflow-x-auto hide-scrollbar pb-1 max-lg:[padding-left:max(16px,calc((100%-256px)/2))] max-lg:pr-[18%]"
        >
          {MOBILE_CARDS.map((card, i) => {
            const isActive = mobileActiveIndex === i;
            return (
              <div
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`flex h-[410px] w-[256px] shrink-0 snap-center items-end ${card.mobileOrder}`}
              >
                <img
                  src={card.src}
                  alt={card.alt}
                  className={`lw-product-card w-[256px] rounded-[20px] object-cover transition-[height,opacity,box-shadow] duration-300 ease-out ${
                    isActive ? "h-[410px] opacity-100 shadow-md" : "h-[320px] opacity-90"
                  }`}
                  draggable={false}
                  loading={i > 0 ? "lazy" : undefined}
                />
              </div>
            );
          })}
        </div>

        <div className="mx-auto mt-5 w-[256px] text-left">
          <h3 className="lw-feature">Delicate Beige</h3>
          <p className="mt-[10px] w-[261px] max-w-full font-glacial text-[16px] font-normal leading-6 text-lw-muted">
            Classic stationery-inspired designs and Elevate your event with curated envelopes,
            liners, and stamps
          </p>
          <button
            type="button"
            onClick={() => navigate("/invitations-digital")}
            className="mt-5 inline-flex h-[42px] items-center justify-center gap-2 rounded-full border-[1.5px] border-lw-primary bg-white px-5 font-glacial text-[14px] font-bold leading-none text-lw-primary transition-colors hover:bg-lw-primary hover:text-white"
          >
            Choisir ce modèle
            <span aria-hidden className="text-[16px] leading-none">
              →
            </span>
          </button>
        </div>
      </div>

      {/* ─── Desktop layout (6 videos, 3 visible, Gisou-style track) ─── */}
      <div className="mx-auto hidden w-full lg:block lg:px-12 xl:px-[160px]">
        <div className="flex items-center gap-6 xl:gap-[24px]">
          {/* Left column (active selection details) */}
          <div className="w-[260px] shrink-0 min-[1440px]:w-[316px]">
            <h2 className="font-lora text-[42px] font-medium leading-[50px] tracking-normal text-[#4B4242] xl:text-[48px] xl:leading-[58px]">
              Best-Sellers
            </h2>
            <p className="mt-[16px] font-glacial text-[20px] font-normal leading-[28px] text-[#78716C] xl:mt-[17px] xl:text-[22px] xl:leading-[30px]">
              Les créations que vous avez
              <br />
              le plus aimées.
            </p>

            <div className="mt-[28px] h-px w-[91px] bg-[#A97C72] xl:mt-[32px]" aria-hidden />

            {/* Active model details */}
            <h3 className="mt-[14px] font-glacial text-[26px] font-normal leading-[44px] text-lw-ink xl:mt-[17px] xl:text-[30px] xl:leading-[54px]">
              {activeItem.title}
            </h3>
            <p className="mt-[2px] min-h-[56px] font-glacial text-[20px] font-normal leading-[28px] text-[#78716C] xl:min-h-[60px] xl:text-[22px] xl:leading-[30px]">
              {activeItem.subtitle}
            </p>

            <button
              type="button"
              onClick={() => navigate(`/invitations-digital/${activeItem.slug}`)}
              className="mt-[28px] inline-flex h-[48px] w-[246px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-lw-primary bg-white px-5 font-glacial text-[16px] font-bold leading-none text-lw-primary transition-colors hover:bg-lw-primary hover:text-white xl:mt-[36px]"
            >
              <span>Choisir ce modèle</span>
              <span aria-hidden className="text-[17px] leading-none">
                →
              </span>
            </button>
          </div>

          {/* Right column: 3-card sliding viewport */}
          <div className="min-w-0 flex-1 overflow-hidden" ref={viewportRef}>
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onDragStart={(e) => e.preventDefault()}
              style={{
                width: viewportTrackWidth,
                height: metrics.hBig,
              }}
              className={`relative select-none touch-pan-y overflow-hidden ${
                isDragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              <div
                className="flex h-full items-center"
                style={{
                  gap: `${metrics.gap}px`,
                  transform: `translate3d(${currentTranslateX}px, 0, 0)`,
                  transition: isDragging
                    ? "none"
                    : "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)",
                  willChange: "transform",
                }}
              >
                {DESKTOP_BESTSELLERS.map((item, idx) => {
                  const isActive = idx === activeIdx;
                  const w = isActive ? metrics.wBig : metrics.wSmall;
                  const h = isActive ? metrics.hBig : metrics.hSmall;

                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => handleCardClick(idx)}
                      aria-label={
                        isActive
                          ? isPausedManually
                            ? `Reprendre ${item.title}`
                            : `Mettre en pause ${item.title}`
                          : `Afficher et lire ${item.title}`
                      }
                      style={{
                        width: `${w}px`,
                        height: `${h}px`,
                        transition: isDragging
                          ? "none"
                          : "width 460ms cubic-bezier(0.22, 1, 0.36, 1), height 460ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 300ms ease",
                      }}
                      className={`group relative shrink-0 overflow-hidden rounded-[22px] bg-[#1A1817] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A97C72] ${
                        isActive
                          ? "shadow-[0_14px_38px_rgba(62,53,49,0.18)]"
                          : "shadow-[0_8px_22px_rgba(62,53,49,0.1)]"
                      }`}
                    >
                      {isActive ? (
                        <video
                          key={item.slug}
                          ref={activeVideoRef}
                          src={item.video}
                          poster={item.poster}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          draggable={false}
                          className="pointer-events-none h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.poster}
                          alt={item.title}
                          draggable={false}
                          className="pointer-events-none h-full w-full object-cover brightness-[0.65] transition-all duration-300 group-hover:scale-[1.03] group-hover:brightness-[0.8]"
                        />
                      )}

                      {/* Dark tint layer on inactive cards */}
                      {!isActive ? (
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-0 bg-[#1A1817]/30 transition-opacity duration-300 group-hover:opacity-60"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Pagination dots (1 per video, 0..5) */}
        <div
          className="mt-[clamp(24px,4.5dvh,64px)] flex items-center justify-center gap-[9px]"
          role="tablist"
          aria-label="Modèles best-sellers"
        >
          {DESKTOP_BESTSELLERS.map((item, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={item.slug}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={item.title}
                onClick={() => selectVideoIndex(idx)}
                className={
                  active
                    ? "h-[7px] w-[25px] rounded-full bg-[#332B29] transition-all"
                    : "size-[9px] rounded-full bg-[#C4A69C]/70 transition-colors hover:bg-[#A97C72]"
                }
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default BestsellersSection;
