import React, { useCallback, useEffect, useRef, useState } from "react";
import useHorizontalWheelScroll from "../../hooks/useHorizontalWheelScroll";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

const CARDS = [
  { title: "Enveloppe animée", image: a.webCard1 },
  { title: "Thèmes exclusifs", image: a.webCard2 },
  { title: "Accompagnement", image: a.webCard3 },
  { title: "Espace Client", image: a.webCard4 },
];

const DESKTOP_STRIPS = [
  {
    num: "01",
    title: "Enveloppe animée",
    collapsedTitle: ["Enveloppe", "animée"],
    description: "Une ouverture animée pour créer une première impression mémorable.",
    image: a.expEnv,
    cropBottomText: false,
  },
  {
    num: "02",
    title: "Thèmes exclusifs",
    collapsedTitle: ["Thèmes", "exclusifs"],
    description: "Choisissez le thème qui vous ressemble.",
    image: a.expThemes,
    cropBottomText: false,
  },
  {
    num: "03",
    title: "Accompagnement",
    collapsedTitle: ["Accompag-", "nement"],
    description: "Nous sommes là pour vous accompagner à chaque étape.",
    image: a.webCard3,
    cropBottomText: true,
  },
  {
    num: "04",
    title: "Espace Client",
    collapsedTitle: ["Espace", "Client"],
    description: "Suivez et gérez les réponses de vos invités en temps réel.",
    image: a.webCard4,
    cropBottomText: true,
  },
];

/** L'expérience — mobile scroll · desktop accordéon interactif Figma 2047:36 */
function ExperienceSection() {
  const scrollerRef = useRef(null);
  const [activeDesktopIdx, setActiveDesktopIdx] = useState(0);
  /** Figma mini-bar : 93×1.5 sur piste 396 (même Save The Dates) */
  const THUMB_W = 93;
  const TRACK_W = 396;
  const [thumbLeft, setThumbLeft] = useState(0);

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

  return (
    <section
      id="experience"
      className="scroll-mt-24 bg-[#F7F2EC] px-0 pt-8 pb-[92px] lg:bg-white lg:px-8 lg:pb-24 lg:pt-8"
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
                alt={card.title}
                className="h-full w-full object-cover"
                draggable={false}
              />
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

      {/* ── DESKTOP (lg+) — Figma 2047:36 "L’expérience" ── */}
      <div className="mx-auto hidden w-full max-w-[1278px] lg:block">
        {/* Top divider line */}
        <div className="h-[1.5px] w-full bg-[#332B29]" aria-hidden />

        {/* Header row */}
        <div className="mt-11 flex items-start justify-between gap-8 px-1">
          <div>
            <h2 className="font-lora text-[48px] font-medium leading-[58px] text-[#4B4242]">
              L&apos;expérience
            </h2>
            <p className="mt-3 font-glacial text-[22px] font-normal leading-[30px] text-[#78716C]">
              Découvrez tout ce qui rend votre invitation unique.
            </p>
          </div>
          <span className="shrink-0 font-glacial text-[24px] font-normal uppercase leading-[54px] tracking-[0.04em] text-lw-primary">
            Authentique
          </span>
        </div>

        {/* 4 Interactive Accordion Strips (540 / 228 / 228 / 228 ratio) */}
        <div className="mt-9 flex h-[420px] w-full gap-[18px]">
          {DESKTOP_STRIPS.map((strip, idx) => {
            const isActive = idx === activeDesktopIdx;
            return (
              <button
                key={strip.num}
                type="button"
                aria-expanded={isActive}
                onClick={() => setActiveDesktopIdx(idx)}
                onMouseEnter={() => setActiveDesktopIdx(idx)}
                style={{ flexGrow: isActive ? 540 : 228 }}
                className="group relative h-full min-w-0 basis-0 overflow-hidden rounded-[8px] text-left transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A97C72]"
              >
                <img
                  src={strip.image}
                  alt={strip.title}
                  draggable={false}
                  className={
                    strip.cropBottomText
                      ? "pointer-events-none absolute left-0 top-0 h-[145%] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      : "pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  }
                />

                {/* Bottom dark brown vignette matching Figma fill_a9f9d39e */}
                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-500 ${
                    isActive ? "h-[260px]" : "h-[230px]"
                  }`}
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(34, 27, 24, 0) 0%, rgba(34, 27, 24, 0.32) 50%, rgba(34, 27, 24, 0.78) 100%)",
                  }}
                  aria-hidden
                />

                {/* Copy overlay */}
                {isActive ? (
                  <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end p-[34px] pb-[27px]">
                    <span className="font-glacial text-[30px] font-normal leading-[38px] text-white">
                      {strip.num}
                    </span>
                    <h3 className="mt-1 whitespace-nowrap font-lora text-[28px] font-normal leading-[36px] text-white">
                      {strip.title}
                    </h3>
                    <p className="mt-2 w-[366px] max-w-full font-glacial text-[18px] font-normal leading-[24px] text-white/95">
                      {strip.description}
                    </p>
                  </div>
                ) : (
                  <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end px-[26px] pb-[20px]">
                    <span className="font-glacial text-[30px] font-normal leading-[38px] text-white">
                      {strip.num}
                    </span>
                    <h3 className="mt-2 font-lora text-[28px] font-normal leading-[36px] text-white">
                      {strip.collapsedTitle[0]}
                      <br />
                      {strip.collapsedTitle[1]}
                    </h3>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ExperienceSection;
