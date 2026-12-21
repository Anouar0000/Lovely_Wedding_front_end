import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiChevronDown } from "react-icons/fi";
import useHorizontalWheelScroll from "../../../hooks/useHorizontalWheelScroll";
import { homeDigitalAssets as da } from "../homeDigitalAssets";
import { homePhysicalAssets as pa } from "../homePhysicalAssets";

/** Étapes home imprimée — mobile Group 63 / 64 / 65 phy · desktop Figma 1121:289 */
const STEPS = [
  { alt: "Étape 1 : Choisissez votre invitation", image: `${pa.stepPhy1}?v=order123` },
  { alt: "Étape 2 : Personnalisez votre invitation", image: `${pa.stepPhy2}?v=order123` },
  { alt: "Étape 3 : Recevez vos invitations", image: `${pa.stepPhy3}?v=order123` },
];

const DESKTOP_STEPS = [
  {
    num: "01",
    title: "Choisissez votre invitation",
    desc: "Parcourez nos créations, choisissez votre style, votre papier et les finitions qui vous ressemblent.",
  },
  {
    num: "02",
    title: "Personnalisez textes & formats",
    desc: "Adaptez vos textes en français ou arabe, sélectionnez format, motif, cachet de cire et quantité.",
  },
  {
    num: "03",
    title: "Validation & livraison soignée",
    desc: "Nous préparons votre maquette pour validation puis imprimons et expédions vos coffrets prêts à offrir.",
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

function PhysicalLivraisonSection() {
  const navigate = useNavigate();
  const badgeRingId = useId().replace(/:/g, "");
  const [step, setStep] = useState(0);
  const [activeDesktopStep, setActiveDesktopStep] = useState(0);
  const [hasEnvelopeRevealed, setHasEnvelopeRevealed] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const scrollerRef = useRef(null);
  const envelopeRef = useRef(null);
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

  useEffect(() => {
    if (hasEnvelopeRevealed) return undefined;
    const node = envelopeRef.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setHasEnvelopeRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnvelopeRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.32 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasEnvelopeRevealed]);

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

      {/* ─── Desktop — Figma 1121:289 (aligné gauche/droite à 160px) ─── */}
      <div className="mx-auto hidden w-full lg:block lg:px-12 xl:px-[160px]">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-center gap-6">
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
                        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-lw-primary font-lora text-[15px] font-bold leading-none text-white xl:size-[36px] xl:text-[16px]">
                          {item.num}
                        </span>
                        <span className="whitespace-nowrap font-glacial text-[18px] font-normal leading-[24px] text-[#3E3531] xl:text-[18px] xl:leading-[24px] min-[1440px]:text-[22px] min-[1440px]:leading-[27px]">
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
              onClick={() => navigate("/invitations-physique")}
              className="mt-[clamp(16px,2.6dvh,32px)] inline-flex h-[56px] min-w-[285px] items-center justify-center gap-[10px] whitespace-nowrap rounded-full bg-lw-primary pl-6 pr-5 font-glacial text-[20px] font-bold leading-[24px] text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347]"
            >
              <span>Découvrir la collection</span>
              <FiArrowRight aria-hidden className="size-[22px] shrink-0" strokeWidth={1.75} />
            </button>
          </div>

          {/* Right column: Envelope + 3 printed cards emerging from inside */}
          <div className="relative flex w-full items-center justify-end justify-self-end">
            <div
              ref={envelopeRef}
              className="relative w-full"
              style={{
                maxWidth: "clamp(340px, calc((100dvh - 150px) * 0.978), 540px)",
                aspectRatio: "1152 / 1178",
              }}
            >
              <img
                src={da.etapeEnvelopeBack}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[1] block h-full w-full object-contain"
                draggable={false}
              />

              <div
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{
                  clipPath:
                    "polygon(0% 0%, 100% 0%, 100% 42.6%, 91.6% 42.6%, 91.6% 88%, 7.4% 88%, 7.4% 42.6%, 0% 42.6%)",
                }}
              >
                {/* Carte imprimée gauche */}
                <img
                  src={pa.invV2_2}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="absolute z-[1] rounded-[12px] object-cover shadow-[0_8px_22px_rgba(51,43,41,0.22)]"
                  style={{
                    left: "16%",
                    top: "12%",
                    width: "34%",
                    height: "48%",
                    transform: hasEnvelopeRevealed
                      ? "translate3d(0, 0, 0) rotate(-13deg) scale(1)"
                      : "translate3d(14%, 38%, 0) rotate(2deg) scale(0.88)",
                    opacity: hasEnvelopeRevealed ? 1 : 0,
                    transformOrigin: "50% 80%",
                    transition:
                      "transform 1650ms cubic-bezier(0.22, 1, 0.36, 1) 340ms, opacity 600ms ease-out 340ms",
                    willChange: "transform, opacity",
                  }}
                />

                {/* Carte imprimée droite */}
                <img
                  src={pa.invV2_3}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="absolute z-[1] rounded-[12px] object-cover shadow-[0_8px_22px_rgba(51,43,41,0.22)]"
                  style={{
                    right: "16%",
                    top: "13%",
                    width: "34%",
                    height: "48%",
                    transform: hasEnvelopeRevealed
                      ? "translate3d(0, 0, 0) rotate(13deg) scale(1)"
                      : "translate3d(-14%, 38%, 0) rotate(-2deg) scale(0.88)",
                    opacity: hasEnvelopeRevealed ? 1 : 0,
                    transformOrigin: "50% 80%",
                    transition:
                      "transform 1650ms cubic-bezier(0.22, 1, 0.36, 1) 480ms, opacity 600ms ease-out 480ms",
                    willChange: "transform, opacity",
                  }}
                />

                {/* Carte imprimée centrale */}
                <img
                  src={pa.heroFrontV2}
                  alt="Enveloppe ouverte avec trois créations d'invitations imprimées"
                  draggable={false}
                  className="absolute z-[2] rounded-[14px] object-cover shadow-[0_12px_28px_rgba(51,43,41,0.26)]"
                  style={{
                    left: "31%",
                    top: "8%",
                    width: "38%",
                    height: "52%",
                    transform: hasEnvelopeRevealed
                      ? "translate3d(0, 0, 0) scale(1)"
                      : "translate3d(0, 38%, 0) scale(0.92)",
                    opacity: hasEnvelopeRevealed ? 1 : 0,
                    transformOrigin: "50% 75%",
                    transition:
                      "transform 1500ms cubic-bezier(0.22, 1, 0.36, 1) 120ms, opacity 550ms ease-out 120ms",
                    willChange: "transform, opacity",
                  }}
                />
              </div>

              <img
                src={da.etapeEnvelopeFront}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[3] block h-full w-full object-contain"
                draggable={false}
              />

              {/* Ticket circulaire rotatif en bas à droite */}
              <div
                aria-hidden
                style={{ left: "78.1%", top: "79.8%", width: "21.3%" }}
                className="pointer-events-none absolute z-[4] aspect-square"
              >
                <svg viewBox="0 0 120 120" className="lw-spin-slow block h-full w-full">
                  <defs>
                    <path
                      id={badgeRingId}
                      d="M 60,60 m -43,0 a 43,43 0 1,1 86,0 a 43,43 0 1,1 -86,0"
                    />
                  </defs>
                  <text
                    fill="#A1092B"
                    fontSize="10.4"
                    fontWeight="700"
                    style={{ fontFamily: "'Urbanist', sans-serif" }}
                  >
                    <textPath href={`#${badgeRingId}`} startOffset="0%" textLength="261">
                      VIEW MASTERPIECE • VIEW MASTERPIECE •
                    </textPath>
                  </text>
                </svg>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="absolute left-1/2 top-1/2 size-[23%] -translate-x-1/2 -translate-y-1/2 text-[#A1092B]"
                >
                  <path
                    d="M6 18L18 6M18 6H9M18 6V15"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PhysicalLivraisonSection;
