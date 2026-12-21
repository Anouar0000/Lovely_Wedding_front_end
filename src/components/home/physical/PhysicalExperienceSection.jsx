import React, { useCallback, useEffect, useRef, useState } from "react";
import useHorizontalWheelScroll from "../../../hooks/useHorizontalWheelScroll";
import { homeDigitalAssets as da } from "../homeDigitalAssets";
import { homePhysicalAssets as pa } from "../homePhysicalAssets";

const CARDS = [
  {
    title: "Papiers raffinés",
    text: "Des papiers choisis pour leur qualité et leur élégance.",
    image: pa.expCard1,
  },
  {
    title: "Finitions soignées",
    text: "Des détails travaillés avec soin pour une invitation unique.",
    image: pa.expCard2,
  },
  {
    title: "Sceaux & rubans",
    text: "Des embellissements artisanaux pour un rendu d’exception.",
    image: pa.expCard3,
  },
  {
    title: "Formats uniques",
    text: "Cartes, parchemins et créations sur-mesure pour votre jour.",
    image: pa.expCard4,
  },
];

const EXPERIENCE_STEPS = [
  {
    num: "01",
    title: "Papiers raffinés & texturés",
    description:
      "Des papiers coton, calque givré et créations rigides choisis pour un toucher inoubliable dès l'ouverture.",
  },
  {
    num: "02",
    title: "Cachets de cire & rubans",
    description:
      "Sceaux moulés à la main, nœuds de satin ivoire et finitions dorées assemblés avec délicatesse dans notre atelier.",
  },
  {
    num: "03",
    title: "Calligraphie FR & Arabe",
    description:
      "Mise en page sur mesure avec calligraphie arabe, latine et monogrammes personnalisés à votre image.",
  },
  {
    num: "04",
    title: "Accompagnement & livraison",
    description:
      "Maquette validée ensemble sur WhatsApp puis coffrets emballés et expédiés avec soin partout en Tunisie.",
  },
];

/** L'expérience physique — mobile scroll · desktop Figma 1121:289 avec révélation au scroll */
function PhysicalExperienceSection() {
  const scrollerRef = useRef(null);
  const desktopTrackRef = useRef(null);
  const [scrollActiveIdx, setScrollActiveIdx] = useState(0);
  const [manualIdx, setManualIdx] = useState(null);

  const THUMB_W = 93;
  const TRACK_W = 396;
  const [thumbLeft, setThumbLeft] = useState(0);

  const activeIdx = manualIdx !== null ? manualIdx : scrollActiveIdx;

  const updateProgress = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) {
      setThumbLeft(0);
      return;
    }
    const travel = TRACK_W - THUMB_W;
    setThumbLeft((el.scrollLeft / max) * travel);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    updateProgress();
    el.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      el.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [updateProgress]);

  useHorizontalWheelScroll(scrollerRef);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) return undefined;

    let rafId = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const track = desktopTrackRef.current;
        if (!track || window.innerWidth < 1024) return;

        const rect = track.getBoundingClientRect();
        const scrollableSpan = Math.max(1, rect.height - window.innerHeight * 0.65);
        const passed = Math.max(0, Math.min(scrollableSpan, window.innerHeight * 0.28 - rect.top));
        const ratio = passed / scrollableSpan;
        const nextIdx = Math.min(
          EXPERIENCE_STEPS.length - 1,
          Math.floor(ratio * EXPERIENCE_STEPS.length)
        );
        setScrollActiveIdx((prev) => {
          if (prev !== nextIdx) {
            setManualIdx(null);
          }
          return nextIdx;
        });
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="experience"
      className="scroll-mt-24 bg-[#F7F2EC] px-0 pt-8 pb-[92px] lg:bg-white lg:px-12 lg:py-16 xl:px-[160px]"
    >
      {/* ── MOBILE (< lg) — conservé intact ── */}
      <div className="mx-auto w-full max-w-[428px] lg:hidden">
        <div className="mx-auto flex w-[399px] max-w-[calc(100%-16px)] flex-col items-center gap-3 text-center">
          <h2 className="mt-[5px] font-lora text-[30px] font-medium leading-[34px] text-lw-text">
            L&apos;expérience
          </h2>
          <p className="font-glacial text-[18px] font-normal leading-6 text-lw-muted">
            Découvrez tout ce qui rend
            <br />
            votre invitation unique.
          </p>
        </div>

        <div
          ref={scrollerRef}
          className="mt-8 flex gap-[30px] overflow-x-auto hide-scrollbar px-4 pb-1"
        >
          {CARDS.map((card) => (
            <article
              key={card.title}
              className="relative h-[408px] w-[280px] shrink-0 overflow-hidden rounded-[5px]"
            >
              <img
                src={card.image}
                alt=""
                className="h-full w-full object-cover"
                draggable={false}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pb-5 pt-16">
                <h3 className="font-lora text-[22px] font-medium leading-7 text-white drop-shadow-sm">
                  {card.title}
                </h3>
                <p className="mt-1 max-w-[220px] font-glacial text-[14px] font-normal leading-5 text-white/95 drop-shadow-sm">
                  {card.text}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div
          className="relative mx-auto mt-[32px] h-px w-[396px] max-w-[calc(100%-32px)] bg-[#C4BBB3]"
          aria-hidden
        >
          <div
            className="absolute top-1/2 h-0.5 w-[93px] -translate-y-1/2 rounded-full bg-[#4B4242] transition-[left] duration-150 ease-out"
            style={{ left: `${thumbLeft}px` }}
          />
        </div>
      </div>

      {/* ── DESKTOP (lg+) — Figma 1121:289 (écrin aquarelle, ruban & scroll reveal) ── */}
      <div ref={desktopTrackRef} className="relative mx-auto hidden w-full lg:block lg:min-h-[145vh]">
        <div className="grid grid-cols-[minmax(0,460px)_minmax(0,1fr)] items-start gap-12 min-[1440px]:grid-cols-[minmax(0,593px)_minmax(0,1fr)] min-[1440px]:gap-[67px] lg:sticky lg:top-24">
          <div className="relative aspect-[593/559] w-full">
            <img
              src={da.expRibbonBurgundy}
              alt=""
              aria-hidden
              draggable={false}
              className="pointer-events-none absolute z-0 w-[83.6%] max-w-none object-contain transition-transform duration-700 ease-out"
              style={{
                left: "-22.8%",
                bottom: "-16%",
                transform: `translateY(${activeIdx * 3}px)`,
              }}
            />

            <div className="relative z-10 h-full w-full overflow-hidden rounded-[20px]">
              <img
                src={pa.expBoxV2}
                alt="Écrin de bague Lovely Wedding"
                draggable={false}
                className="pointer-events-none absolute left-[12.5%] top-[-19.3%] h-[138.8%] w-[74.7%] max-w-none object-contain transition-transform duration-700 ease-out"
                style={{
                  transform: `scale(${1 + activeIdx * 0.015}) translateY(${-activeIdx * 3}px)`,
                }}
              />
            </div>

            <img
              src={da.expISaidYes}
              alt=""
              aria-hidden
              draggable={false}
              className="pointer-events-none absolute z-20 w-[26%] max-w-none object-contain drop-shadow-[0_10px_22px_rgba(51,43,41,0.14)] transition-transform duration-700 ease-out"
              style={{
                left: "53.8%",
                top: "22.9%",
                transform: `translateY(${(activeIdx % 2 === 0 ? -1 : 1) * 4}px)`,
              }}
            />
          </div>

          <div className="pt-1">
            <p className="font-glacial text-[24px] font-normal uppercase leading-[40px] tracking-[0.04em] text-lw-primary">
              L&apos;EXPÉRIENCE
            </p>
            <h2 className="mt-1 font-lora text-[44px] font-medium leading-[54px] text-[#332B29] xl:text-[48px] xl:leading-[58px]">
              Tout ce qui rend votre invitation unique.
            </h2>

            <div className="mt-9 border-t border-[#E6DCD2]">
              {EXPERIENCE_STEPS.map((step, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => setManualIdx(idx)}
                    onMouseEnter={() => setManualIdx(idx)}
                    className="group block w-full border-b border-[#E6DCD2] py-5 text-left transition-colors duration-300 focus-visible:outline-none"
                  >
                    <div className="flex items-baseline gap-5">
                      <span
                        className={`shrink-0 font-lora text-[24px] leading-[34px] transition-colors duration-300 ${
                          isActive
                            ? "font-semibold text-lw-primary"
                            : "font-normal text-[#B5A99E] group-hover:text-lw-primary/70"
                        }`}
                      >
                        {step.num}
                      </span>
                      <span
                        className={`font-lora text-[26px] leading-[34px] tracking-[-0.01em] transition-colors duration-300 xl:text-[28px] ${
                          isActive
                            ? "font-medium text-[#332B29]"
                            : "font-normal text-[#78716C] group-hover:text-[#332B29]"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>

                    <div
                      className="grid transition-[grid-template-rows,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        gridTemplateRows: isActive ? "1fr" : "0fr",
                        opacity: isActive ? 1 : 0,
                        transform: isActive ? "translateY(0)" : "translateY(-6px)",
                      }}
                    >
                      <div className="overflow-hidden">
                        <p className="pl-[48px] pt-2.5 font-glacial text-[18px] font-normal leading-[27px] text-[#78716C] xl:text-[19px] xl:leading-[28px]">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PhysicalExperienceSection;
