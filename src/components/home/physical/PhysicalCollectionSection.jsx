import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { homePhysicalAssets as a } from "../homePhysicalAssets";

const CARDS = [
  { src: a.bestsellerLeft, alt: "", mobileOrder: "order-2" },
  { src: a.bestsellerCenter, alt: "Best-seller Delicate Beige", mobileOrder: "order-1" },
  { src: a.bestsellerRight, alt: "", mobileOrder: "order-3" },
];

const DESKTOP_BESTSELLERS = [
  {
    id: "sceau-dore",
    name: "Versailles",
    title: "Sceau Doré",
    subtitle: "Vellum floral & cachet bronze · Imprimée",
    category: "Cire",
    image: a.heroFrontV2,
  },
  {
    id: "vellum-botanique",
    name: "Aimé",
    title: "Vellum Botanique",
    subtitle: "Calque givré & sceau nacré · Imprimée",
    category: "Cire",
    image: a.invV2_1,
  },
  {
    id: "sauge-ficelle",
    name: "Rustique 3",
    title: "Sauge & Cordelette",
    subtitle: "Feuillage naturel & papier texturé · Imprimée",
    category: "Rustique",
    image: a.invV2_2,
  },
  {
    id: "ruban-satin",
    name: "Sacré cœur",
    title: "Ruban Satin Ivoire",
    subtitle: "Cadre classique & nœud satin · Imprimée",
    category: "Classique",
    image: a.invV2_3,
  },
  {
    id: "kholoud-dore",
    name: "Arabesque 1",
    title: "Kholoud Doré",
    subtitle: "Calligraphie arabe & pompon · Imprimée",
    category: "Outeya",
    image: a.invV2_5,
  },
  {
    id: "arabesque-orient",
    name: "Arabesque 1",
    title: "Arabesque d'Or",
    subtitle: "Motifs géométriques & dorure · Imprimée",
    category: "Outeya",
    image: a.invV2_8,
  },
];

const VISIBLE_SLOTS = 3;
const MAX_WINDOW_START = DESKTOP_BESTSELLERS.length - VISIBLE_SLOTS;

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

/** Best-Sellers physiques — mobile: rail centré · desktop: vitrine 6 créations (3 visibles, style Gisou) */
function PhysicalCollectionSection() {
  const navigate = useNavigate();
  const railRef = useRef(null);
  const cardRefs = useRef([]);
  const viewportRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(1);
  const [desktopActiveIdx, setDesktopActiveIdx] = useState(0);
  const [windowStart, setWindowStart] = useState(0);
  const [metrics, setMetrics] = useState(() =>
    computeLayoutMetrics(
      950,
      typeof window !== "undefined" ? window.innerHeight : 860
    )
  );
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({ active: false, pointerId: null, startX: 0, deltaX: 0 });
  const suppressNextClickRef = useRef(false);

  // Mobile rail centering
  useLayoutEffect(() => {
    const rail = railRef.current;
    const mid = cardRefs.current[1];
    if (!rail || !mid) return;
    rail.scrollLeft = Math.max(0, mid.offsetLeft - (rail.clientWidth - mid.offsetWidth) / 2);
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    let frame = 0;
    const syncActive = () => {
      frame = 0;
      const center = rail.scrollLeft + rail.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      cardRefs.current.forEach((node, i) => {
        if (!node) return;
        const d = Math.abs(node.offsetLeft + node.offsetWidth / 2 - center);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      setActiveIndex((prev) => (prev === best ? prev : best));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(syncActive);
    };
    rail.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncActive);
    return () => {
      rail.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncActive);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // Desktop viewport ResizeObserver
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;

    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setMetrics(computeLayoutMetrics(w, window.innerHeight));
      }
    };
    update();

    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(update);
      ro.observe(el);
    }
    window.addEventListener("resize", update);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const selectIndex = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(DESKTOP_BESTSELLERS.length - 1, idx));
    setDesktopActiveIdx(clamped);
    setWindowStart(Math.min(clamped, MAX_WINDOW_START));
  }, []);

  const handleCardClick = (idx) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    selectIndex(idx);
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragRef.current = { active: true, pointerId: e.pointerId, startX: e.clientX, deltaX: 0 };
    suppressNextClickRef.current = false;
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const rawDelta = e.clientX - d.startX;
    if (!isDragging && Math.abs(rawDelta) > 6) {
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic events.
      }
    }
    if (Math.abs(rawDelta) > 6) {
      suppressNextClickRef.current = true;
    }
    let clamped = rawDelta;
    if (windowStart === 0 && clamped > 0) clamped *= 0.25;
    if (windowStart === MAX_WINDOW_START && clamped < 0) clamped *= 0.25;
    d.deltaX = clamped;
    setDragDeltaX(clamped);
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d.active || (e && d.pointerId !== e.pointerId)) return;
    const moved = d.deltaX;
    dragRef.current = { active: false, pointerId: null, startX: 0, deltaX: 0 };
    setIsDragging(false);
    setDragDeltaX(0);

    try {
      if (e?.currentTarget?.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors.
    }

    const threshold = Math.max(42, metrics.step * 0.2);
    if (Math.abs(moved) > threshold) {
      const shift = Math.round(-moved / metrics.step) || (moved < 0 ? 1 : -1);
      const nextWindow = Math.max(0, Math.min(MAX_WINDOW_START, windowStart + shift));
      setWindowStart(nextWindow);
      setDesktopActiveIdx(nextWindow === MAX_WINDOW_START ? DESKTOP_BESTSELLERS.length - 1 : nextWindow);
    }
  };

  const activeItem = DESKTOP_BESTSELLERS[desktopActiveIdx];
  const baseTranslateX = -windowStart * metrics.step;
  const currentTranslateX = baseTranslateX + dragDeltaX;
  const viewportTrackWidth = metrics.wBig + 2 * metrics.wSmall + 2 * metrics.gap;

  const openActiveModel = () => {
    navigate(`/invitation-model/${encodeURIComponent(activeItem.name)}`, {
      state: {
        model: {
          name: activeItem.name,
          price: 1.5,
          unitPrice: 1.5,
          image: activeItem.image,
          modelImage: activeItem.image,
          templateId: activeItem.name,
        },
        productId: activeItem.id,
        selectedCategory: activeItem.category,
      },
    });
  };

  return (
    <section className="overflow-x-hidden bg-white pb-12 pt-8 lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:py-8">
      {/* ─── Mobile layout (aligné avec BestsellersSection Digitale) ─── */}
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
          {CARDS.map((card, i) => {
            const isActive = activeIndex === i;
            return (
              <div
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`flex h-[410px] w-[256px] shrink-0 snap-center items-end ${card.mobileOrder}`}
              >
                <button
                  type="button"
                  onClick={() => navigate("/invitations-physique")}
                  className={`lw-product-card w-[256px] overflow-hidden rounded-[20px] transition-[height,opacity,box-shadow] duration-300 ease-out ${
                    isActive ? "h-[410px] opacity-100 shadow-md" : "h-[320px] opacity-90"
                  }`}
                  aria-label="Voir la collection imprimée"
                >
                  <img
                    src={card.src}
                    alt={card.alt}
                    className="pointer-events-none h-full w-full rounded-[20px] object-cover"
                    draggable={false}
                    loading={i > 0 ? "lazy" : undefined}
                  />
                </button>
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
            onClick={() => navigate("/invitations-physique")}
            className="mt-5 inline-flex h-[42px] items-center justify-center gap-2 rounded-full border-[1.5px] border-lw-primary bg-white px-5 font-glacial text-[14px] font-bold leading-none text-lw-primary transition-colors hover:bg-lw-primary hover:text-white"
          >
            Choisir ce modèle
            <span aria-hidden className="text-[16px] leading-none">
              →
            </span>
          </button>
        </div>
      </div>

      {/* ─── Desktop layout (6 créations, 3 visibles, style Gisou) ─── */}
      <div className="mx-auto hidden w-full lg:block lg:px-12 xl:px-[160px]">
        <div className="flex items-center gap-6 xl:gap-[24px]">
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

            <h3 className="mt-[14px] font-glacial text-[26px] font-normal leading-[44px] text-lw-ink xl:mt-[17px] xl:text-[30px] xl:leading-[54px]">
              {activeItem.title}
            </h3>
            <p className="mt-[2px] min-h-[56px] font-glacial text-[20px] font-normal leading-[28px] text-[#78716C] xl:min-h-[60px] xl:text-[22px] xl:leading-[30px]">
              {activeItem.subtitle}
            </p>

            <button
              type="button"
              onClick={openActiveModel}
              className="mt-[28px] inline-flex h-[48px] w-[246px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-lw-primary bg-white px-5 font-glacial text-[16px] font-bold leading-none text-lw-primary transition-colors hover:bg-lw-primary hover:text-white xl:mt-[36px]"
            >
              <span>Choisir ce modèle</span>
              <span aria-hidden className="text-[17px] leading-none">
                →
              </span>
            </button>
          </div>

          <div className="min-w-0 flex-1 overflow-hidden" ref={viewportRef}>
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onDragStart={(e) => e.preventDefault()}
              style={{ width: viewportTrackWidth, height: metrics.hBig }}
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
                  const isActive = idx === desktopActiveIdx;
                  const w = isActive ? metrics.wBig : metrics.wSmall;
                  const h = isActive ? metrics.hBig : metrics.hSmall;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleCardClick(idx)}
                      aria-label={`Afficher ${item.title}`}
                      style={{
                        width: `${w}px`,
                        height: `${h}px`,
                        transition: isDragging
                          ? "none"
                          : "width 460ms cubic-bezier(0.22, 1, 0.36, 1), height 460ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 300ms ease",
                      }}
                      className={`group relative shrink-0 overflow-hidden rounded-[22px] bg-[#F7F2EC] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A97C72] ${
                        isActive
                          ? "shadow-[0_14px_38px_rgba(62,53,49,0.18)]"
                          : "shadow-[0_8px_22px_rgba(62,53,49,0.1)]"
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        draggable={false}
                        className="pointer-events-none h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      {!isActive ? (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-0 bg-black/20 transition-opacity duration-300 group-hover:bg-black/10"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Pagination dots (1 per item, aligned with Digital Best-Sellers) */}
        <div
          className="mt-[clamp(24px,4.5dvh,64px)] flex items-center justify-center gap-[9px]"
          role="tablist"
          aria-label="Choisir une création Best-Seller"
        >
          {DESKTOP_BESTSELLERS.map((item, idx) => {
            const isActive = idx === desktopActiveIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={item.title}
                onClick={() => selectIndex(idx)}
                className={
                  isActive
                    ? "h-[7px] w-[25px] rounded-full bg-[#332B29] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A97C72]"
                    : "size-[9px] rounded-full bg-[#C4A69C]/70 transition-colors hover:bg-[#A97C72] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A97C72]"
                }
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default PhysicalCollectionSection;
