import React, { useEffect, useRef, useState } from "react";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

const EXPERIENCE_STEPS = [
  {
    num: "01",
    title: "Enveloppe animée",
    description:
      "Une ouverture fluide avec sceau de cire et musique pour créer une première impression mémorable.",
  },
  {
    num: "02",
    title: "Thèmes exclusifs & multilingues",
    description:
      "Des créations inspirées de notre patrimoine et adaptées à votre histoire, en français, anglais et arabe.",
  },
  {
    num: "03",
    title: "Support dédié sur WhatsApp",
    description:
      "Notre équipe vous accompagne à chaque étape pour ajuster vos textes, photos et derniers préparatifs.",
  },
  {
    num: "04",
    title: "Espace Client & suivi RSVP",
    description:
      "Centralisez vos confirmés, messages d'invités et vitrine cadeaux en temps réel depuis votre espace.",
  },
];

/** L'expérience — mobile & desktop Figma 2239:743..761 avec écrin, ruban & accordéon */
function ExperienceSection() {
  const desktopTrackRef = useRef(null);
  const mobileTrackRef = useRef(null);
  const [scrollActiveIdx, setScrollActiveIdx] = useState(0);
  const [manualIdx, setManualIdx] = useState(null);

  const activeIdx = manualIdx !== null ? manualIdx : scrollActiveIdx;

  // Scroll-linked step progression (mobile & desktop) as visitor scrolls through L'expérience
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) return undefined;

    let rafId = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const isDesktop = window.innerWidth >= 1024;
        const track = isDesktop ? desktopTrackRef.current : mobileTrackRef.current;
        if (!track) return;

        const rect = track.getBoundingClientRect();
        const scrollableSpan = Math.max(
          1,
          rect.height - window.innerHeight * (isDesktop ? 0.65 : 0.72)
        );
        const startOffset = window.innerHeight * (isDesktop ? 0.28 : 0.14);
        const passed = Math.max(0, Math.min(scrollableSpan, startOffset - rect.top));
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
      className="scroll-mt-24 overflow-x-clip bg-white px-4 pb-7 pt-5 lg:px-12 lg:py-16 xl:px-[160px]"
    >
      {/* ── MOBILE (< lg) — Figma 2239:743..761 (écrin + ruban au-dessus, puis scroll sticky sur L'EXPÉRIENCE 01..04) ── */}
      <div className="mx-auto w-full max-w-[428px] lg:hidden">
        <div className="relative mx-auto w-[372px] max-w-[94%] aspect-[333/314]">
          <img
            src={a.expRibbonBurgundy}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute z-0 w-[83.6%] max-w-none object-contain transition-transform duration-700 ease-out"
            style={{
              left: "-22.8%",
              bottom: "-14%",
              transform: `translateY(${activeIdx * 3}px)`,
            }}
          />
          <div className="relative z-10 h-full w-full overflow-hidden rounded-[20px]">
            <img
              src={a.expRingBox}
              alt="Écrin de bague Lovely Wedding"
              draggable={false}
              className="pointer-events-none absolute left-[12.5%] top-[-19.3%] h-[138.8%] w-[74.7%] max-w-none object-contain transition-transform duration-700 ease-out"
              style={{
                transform: `scale(${1 + activeIdx * 0.015}) translateY(${-activeIdx * 3}px)`,
              }}
            />
          </div>
          <img
            src={a.expISaidYes}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute z-20 w-[26%] max-w-none object-contain drop-shadow-[0_10px_22px_rgba(51,43,41,0.14)] transition-transform duration-700 ease-out"
            style={{
              left: "53.8%",
              top: "23%",
              transform: `translateY(${(activeIdx % 2 === 0 ? -1 : 1) * 4}px)`,
            }}
          />
        </div>

        <div ref={mobileTrackRef} className="relative mt-5 min-h-[155vh]">
          <div className="sticky top-[84px] text-left">
            <p className="font-glacial text-[18px] font-normal uppercase leading-8 tracking-[0.04em] text-lw-primary">
              L&apos;EXPÉRIENCE
            </p>
            <h2 className="mt-0.5 font-lora text-[26px] font-medium leading-[34px] text-[#332B29]">
              Tout ce qui rend votre
              <br />
              invitation unique.
            </h2>

            <div className="mt-6">
              {EXPERIENCE_STEPS.map((step, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => setManualIdx(idx)}
                    className={`block w-full border-b py-4 text-left transition-colors duration-300 focus-visible:outline-none ${
                      isActive ? "border-[#3E3531] border-b-[1.5px]" : "border-[#DFD4C9]"
                    }`}
                  >
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`shrink-0 font-lora text-[22px] leading-[30px] transition-colors duration-300 ${
                          isActive ? "font-semibold text-lw-primary" : "font-normal text-[#B5A99E]"
                        }`}
                      >
                        {step.num}
                      </span>
                      <span
                        className={`font-lora text-[20px] leading-[28px] tracking-[-0.01em] transition-colors duration-300 ${
                          isActive ? "font-medium text-[#332B29]" : "font-normal text-[#78716C]"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>

                    {/* Appearing description controlled by scroll + tap */}
                    <div
                      className="grid transition-[grid-template-rows,opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        gridTemplateRows: isActive ? "1fr" : "0fr",
                        opacity: isActive ? 1 : 0,
                        transform: isActive ? "translateY(0)" : "translateY(-6px)",
                      }}
                    >
                      <div className="overflow-hidden">
                        <p className="pl-[40px] pt-2 font-glacial text-[16px] font-normal leading-[24px] text-[#78716C]">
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

      {/* ── DESKTOP (lg+) — Figma L'EXPÉRIENCE (écrin, ruban LW & scroll reveal) ── */}
      <div ref={desktopTrackRef} className="relative mx-auto hidden w-full lg:block lg:min-h-[145vh]">
        <div className="grid grid-cols-[minmax(0,460px)_minmax(0,1fr)] items-start gap-12 min-[1440px]:grid-cols-[minmax(0,593px)_minmax(0,1fr)] min-[1440px]:gap-[67px] lg:sticky lg:top-24">
          {/* Left Visual Showcase Card (Figma 2146:1024 ruban derrière → 2108:770 écrin → 2146:1025 cœur) */}
          <div className="relative aspect-[593/559] w-full">
            {/* Ruban satin bordeaux "lovely wedding LW" derrière l'écrin (Figma 2146:1024) — collé au bord gauche */}
            <img
              src={a.expRibbonBurgundy}
              alt=""
              aria-hidden
              draggable={false}
              className="pointer-events-none absolute -bottom-[16%] -left-[54px] z-0 w-[calc(61%+54px)] max-w-none object-contain transition-transform duration-700 ease-out xl:-left-[166px] xl:w-[calc(61%+166px)]"
              style={{
                transform: `translateY(${activeIdx * 3}px)`,
              }}
            />

            <div className="relative z-10 h-full w-full overflow-hidden rounded-[20px]">
              <img
                src={a.expRingBox}
                alt="Écrin de bague Lovely Wedding"
                draggable={false}
                className="pointer-events-none absolute left-[12.5%] top-[-19.3%] h-[138.8%] w-[74.7%] max-w-none object-contain transition-transform duration-700 ease-out"
                style={{
                  transform: `scale(${1 + activeIdx * 0.015}) translateY(${-activeIdx * 3}px)`,
                }}
              />
            </div>

            {/* Cœur dentelle bordeaux "I said yes" (Figma 2146:1025) */}
            <img
              src={a.expISaidYes}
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

          {/* Right Editorial Text & Scroll-Animated Accordion */}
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

                    {/* Appearing description controlled by scroll + interaction */}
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

export default ExperienceSection;
