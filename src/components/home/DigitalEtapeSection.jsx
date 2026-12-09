import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiChevronDown } from "react-icons/fi";
import useHorizontalWheelScroll from "../../hooks/useHorizontalWheelScroll";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

/**
 * Bloc Figma sous Bestsellers / avant Invitations Web.
 * Mobile : Group 65 / 63 / 64 — Desktop : Figma 2042:34
 */
const STEPS = [
  { alt: "Étape 1 : Choisissez votre invitation", image: `${a.stepDigital1}?v=group65` },
  { alt: "Étape 2 : Remplissez le formulaire", image: `${a.stepDigital2}?v=group63` },
  { alt: "Étape 3 : Recevez votre invitation", image: `${a.stepDigital3}?v=group64` },
];

const DESKTOP_STEPS = [
  {
    num: "01",
    title: "Choisissez votre invitation",
    desc: "Parcourez nos créations, choisissez votre thème, votre design et les sections qui vous plaisent.",
  },
  {
    num: "02",
    title: "Personnalisez vos textes & photos",
    desc: "Adaptez chaque texte, ajoutez vos photos de couple, choisissez votre musique et prévisualisez en direct.",
  },
  {
    num: "03",
    title: "Partagez & suivez vos RSVP",
    desc: "Envoyez votre lien unique à vos invités et suivez leurs confirmations de présence en un clic.",
  },
];

function StepCard({ step }) {
  return (
    <div className="relative w-full shrink-0 snap-center overflow-hidden bg-[#F7F2EC]">
      <img
        src={step.image}
        alt={step.alt}
        className="block h-auto w-full object-contain object-top"
        draggable={false}
      />
    </div>
  );
}

function DigitalEtapeSection() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [activeDesktopStep, setActiveDesktopStep] = useState(0);
  const scrollerRef = useRef(null);
  useHorizontalWheelScroll(scrollerRef);

  const syncStep = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const w = el.clientWidth || 1;
    const i = Math.round(el.scrollLeft / w);
    setStep(Math.max(0, Math.min(STEPS.length - 1, i)));
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    syncStep();
    el.addEventListener("scroll", syncStep, { passive: true });
    window.addEventListener("resize", syncStep);
    return () => {
      el.removeEventListener("scroll", syncStep);
      window.removeEventListener("resize", syncStep);
    };
  }, [syncStep]);

  const goTo = (i) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setStep(i);
  };

  return (
    <section
      id="livraison"
      className="scroll-mt-24 overflow-x-clip bg-[#F7F2EC] lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:pb-[clamp(16px,3dvh,40px)] lg:pt-[clamp(74px,8.5dvh,96px)]"
    >
      {/* ─── Mobile — carrousel horizontal (inchangé) ─── */}
      <div className="relative mx-auto w-full max-w-[428px] lg:hidden">
        <div
          ref={scrollerRef}
          className="flex snap-x snap-mandatory overflow-x-auto hide-scrollbar"
        >
          {STEPS.map((s, i) => (
            <div key={i} className="w-full shrink-0 snap-center">
              <StepCard step={s} />
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[1] flex justify-center gap-1.5">
          {STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Étape ${i + 1}`}
              aria-current={i === step ? "true" : undefined}
              onClick={() => goTo(i)}
              className={
                i === step
                  ? "pointer-events-auto h-[6px] w-[18px] rounded-full bg-lw-text transition-all"
                  : "pointer-events-auto h-[6px] w-[6px] rounded-full bg-[#C9BDB3] transition-all"
              }
            />
          ))}
        </div>
      </div>

      {/* ─── Desktop — Figma 2042:34 ─── */}
      <div className="mx-auto hidden w-full max-w-[1440px] lg:block lg:px-12 xl:px-[77px]">
        <div className="grid grid-cols-[minmax(0,510px)_minmax(0,1fr)] items-center gap-8 xl:gap-12">
          {/* Left column: Title + 3-step accordion + CTA */}
          <div className="w-full max-w-[510px]">
            <h2 className="font-lora text-[36px] font-medium leading-[44px] tracking-normal text-[#4B4242] xl:text-[44px] xl:leading-[52px] 2xl:text-[48px] 2xl:leading-[58px]">
              Votre invitation
              <br />
              prête en 3 étapes
            </h2>

            <div className="mt-[clamp(14px,2.2dvh,26px)] flex w-full max-w-[496px] flex-col gap-[clamp(10px,1.5dvh,16px)]">
              {DESKTOP_STEPS.map((item, idx) => {
                const isOpen = activeDesktopStep === idx;
                return (
                  <div
                    key={item.num}
                    className="overflow-hidden rounded-[24px] border border-[#C4A69C]/70 bg-white transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(169,124,114,0.08)]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setActiveDesktopStep(idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-[18px] py-[clamp(12px,1.8dvh,18px)] text-left"
                    >
                      <div className="flex min-w-0 items-center gap-[12px]">
                        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#A97C72] font-lora text-[15px] font-bold leading-none text-white xl:size-[36px] xl:text-[16px]">
                          {item.num}
                        </span>
                        <span className="whitespace-nowrap font-glacial text-[18px] font-normal leading-[24px] text-[#3E3531] xl:text-[21px] xl:leading-[27px] 2xl:text-[22px]">
                          {item.title}
                        </span>
                      </div>

                      {!isOpen ? (
                        <FiChevronDown
                          size={18}
                          strokeWidth={1.8}
                          className="shrink-0 text-[#9E796F]"
                          aria-hidden
                        />
                      ) : null}
                    </button>

                    {isOpen ? (
                      <p className="px-[18px] pb-[clamp(12px,1.8dvh,18px)] pl-[64px] pr-[28px] font-glacial text-[15px] font-normal leading-[22px] text-[#78716C] xl:pl-[66px] xl:text-[17px] xl:leading-[24px]">
                        {item.desc}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => navigate("/invitations-digital")}
              className="mt-[clamp(16px,2.6dvh,32px)] inline-flex h-[clamp(52px,6.5dvh,64px)] w-[270px] items-center justify-center gap-2.5 rounded-full bg-[#A97C72] px-6 font-glacial text-[18px] font-bold leading-[24px] text-white shadow-[0_8px_20px_rgba(168,125,115,0.28)] transition-colors hover:bg-[#966B62] xl:w-[296px] xl:text-[20px]"
            >
              <span>Découvrir la collection</span>
              <span aria-hidden className="text-[20px] leading-none">
                →
              </span>
            </button>
          </div>

          {/* Right column: Envelope + 3 cards + floral wax seal + badge */}
          <div className="relative flex items-center justify-end">
            <div
              className="relative w-full"
              style={{
                maxWidth: "clamp(340px, calc((100dvh - 150px) * 0.978), 540px)",
                aspectRatio: "1152 / 1178",
              }}
            >
              <img
                src={a.etapeEnvelopeShowcase}
                alt="Enveloppe ouverte avec trois aperçus d'invitations digitales et cachet de cire floral"
                className="pointer-events-none block h-full w-full object-contain"
                draggable={false}
              />
              <button
                type="button"
                aria-label="Découvrir les invitations digitales"
                onClick={() => navigate("/invitations-digital")}
                className="absolute bottom-[1%] right-[0.5%] size-[20%] cursor-pointer rounded-full transition-transform duration-300 hover:scale-105"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default DigitalEtapeSection;
