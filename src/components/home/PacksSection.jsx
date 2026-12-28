import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { isEssentielV2Enabled } from "../../config/featureFlags";
import { track } from "../../lib/analytics";
import { saveEntryPoint, withPlan } from "../../utils/orderPlan";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

const TWINKLE_SPARKLES_CRIMSON = [
  { top: "14%", left: "19%", size: 12, dur: "2.3s", delay: "-0.4s" },
  { top: "24%", left: "84%", size: 11, dur: "2.8s", delay: "-1.5s" },
  { top: "48%", left: "12%", size: 9, dur: "2.1s", delay: "-0.9s" },
  { top: "54%", left: "89%", size: 13, dur: "3.1s", delay: "-2.1s" },
  { top: "76%", left: "24%", size: 11, dur: "2.5s", delay: "-1.1s" },
  { top: "79%", left: "78%", size: 10, dur: "2.7s", delay: "-0.2s" },
  { top: "28%", left: "58%", size: 8, dur: "2.2s", delay: "-1.8s" },
];

const TWINKLE_SPARKLES_GOLD = [
  { top: "16%", left: "22%", size: 13, dur: "2.2s", delay: "-0.5s" },
  { top: "22%", left: "82%", size: 14, dur: "2.7s", delay: "-1.4s" },
  { top: "46%", left: "14%", size: 10, dur: "2.4s", delay: "-1.9s" },
  { top: "52%", left: "86%", size: 12, dur: "2.1s", delay: "-0.8s" },
  { top: "74%", left: "26%", size: 12, dur: "2.9s", delay: "-1.2s" },
  { top: "78%", left: "74%", size: 11, dur: "2.3s", delay: "-0.3s" },
  { top: "30%", left: "48%", size: 9, dur: "2.6s", delay: "-2.0s" },
];

const TWINKLE_DOTS = [
  { top: "18%", left: "34%", size: 3, dur: "1.9s", delay: "-0.7s" },
  { top: "20%", left: "70%", size: 2.5, dur: "2.4s", delay: "-1.6s" },
  { top: "40%", left: "8%", size: 2.5, dur: "2.1s", delay: "-0.2s" },
  { top: "64%", left: "92%", size: 3, dur: "2.5s", delay: "-1.3s" },
  { top: "82%", left: "42%", size: 2.5, dur: "2.0s", delay: "-0.9s" },
  { top: "84%", left: "63%", size: 3, dur: "2.6s", delay: "-1.8s" },
];

export function ShiningStarsOverlay({ variant = "crimson", className = "rounded-t-[24px]" }) {
  const isGold = variant === "gold";
  const sparkles = isGold ? TWINKLE_SPARKLES_GOLD : TWINKLE_SPARKLES_CRIMSON;
  const starFill = isGold ? "#FFE7B8" : "#FFFFFF";
  const glowColor = isGold ? "rgba(255, 224, 150, 0.95)" : "rgba(255, 255, 255, 0.95)";

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      <img
        src={isGold ? a.pricingStarsDark : a.pricingStarsCrimson}
        alt=""
        className={`lw-sur-mesure-stars-bg h-full w-full object-cover mix-blend-screen ${
          isGold ? "opacity-95" : "opacity-90"
        }`}
      />
      {isGold ? (
        <span
          className="lw-pack-glint pointer-events-none absolute -top-1/2 left-1/4 h-[220%] w-[26%]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,235,186,0.22) 50%, transparent 100%)",
          }}
        />
      ) : null}
      {sparkles.map((s, idx) => (
        <svg
          key={`sp-${idx}`}
          viewBox="0 0 24 24"
          className="lw-pack-sparkle"
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            "--lw-star-dur": s.dur,
            "--lw-star-delay": s.delay,
            filter: `drop-shadow(0 0 5px ${glowColor})`,
          }}
        >
          <path
            d="M12 0L14.3 9.7L24 12L14.3 14.3L12 24L9.7 14.3L0 12L9.7 9.7L12 0Z"
            fill={starFill}
          />
        </svg>
      ))}
      {TWINKLE_DOTS.map((d, idx) => (
        <span
          key={`dt-${idx}`}
          className="lw-sur-mesure-star"
          style={{
            top: d.top,
            left: d.left,
            width: d.size,
            height: d.size,
            background: starFill,
            "--lw-star-dur": d.dur,
            "--lw-star-delay": d.delay,
          }}
        />
      ))}
    </div>
  );
}

const VIP_PILL_STYLE = {
  background: "linear-gradient(90deg, #A8824C 0%, #D4B27D 50%, #9E7843 100%)",
};

const COMPARISON_ROWS = [
  { label: "Niveau de création", essentiel: "Modèle existant", signature: "Retouché par graphiste", surMesure: "Créé de zéro (designer)" },
  { label: "Langues incluses", essentiel: "1 langue", signature: "2 langues (FR / AR)", surMesure: "3 langues (FR / EN / AR)" },
  { label: "Espace client & RSVP", essentiel: "✓", signature: "✓", surMesure: "✓" },
  { label: "Enveloppe animée & musique", essentiel: "✓", signature: "✓", surMesure: "✓" },
  { label: "Cadeaux & cagnottes", essentiel: "—", signature: "✓", surMesure: "✓" },
  { label: "Vidéo Save The Date", essentiel: "—", signature: "Incluse", surMesure: "100% sur-mesure", gold: true },
  { label: "Gestionnaire d'invités", essentiel: "—", signature: "✓", surMesure: "✓" },
  { label: "Monogramme & Palette", essentiel: "—", signature: "Personnalisées", surMesure: "100% sur-mesure", gold: true },
  { label: "Illustrations exclusives", essentiel: "—", signature: "—", surMesure: "100% sur-mesure", gold: true },
];

const PLANS_META = [
  {
    id: "essentiel",
    eyebrow: "INSTANTANÉE",
    name: "Essentiel",
    price: "99 DT",
    pill: null,
    cta: "Choisir Essentiel",
    valueKey: "essentiel",
  },
  {
    id: "signature",
    eyebrow: "PERSONNALISÉE",
    name: "Signature",
    price: "175 DT",
    pill: "Le plus choisi",
    cta: "Choisir Signature",
    valueKey: "signature",
  },
  {
    id: "sur-mesure",
    eyebrow: "CRÉATION UNIQUE",
    name: "Sur Mesure",
    price: "275 DT",
    pill: "Expérience VIP",
    cta: "Choisir Sur Mesure",
    valueKey: "surMesure",
  },
];

/* ─── Mobile Interactive Plan Tabs + Active Spec Card (Figma 2243:1353..1400) ─── */
function MobilePlanComparator({ onChoose }) {
  const [selectedId, setSelectedId] = useState("signature");
  const plan = PLANS_META.find((p) => p.id === selectedId) || PLANS_META[1];
  const isSignature = plan.id === "signature";
  const isSurMesure = plan.id === "sur-mesure";

  return (
    <div className="mt-6 w-full lg:hidden">
      {/* 3-Tab Segmented Selector (Figma Mobile_Plan_Tabs 2243:1353) */}
      <div
        className="grid grid-cols-3 rounded-[24px] border border-[#E5DBD2] bg-white p-1"
        role="tablist"
        aria-label="Choisir une formule à comparer"
      >
        {PLANS_META.map((tab) => {
          const active = tab.id === selectedId;
          const tabSurMesure = tab.id === "sur-mesure";
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(tab.id)}
              className={`flex flex-col items-center justify-center rounded-[20px] px-2 py-2.5 text-center transition-all duration-200 ${
                active
                  ? tabSurMesure
                    ? "bg-[#332B29] text-white shadow-sm"
                    : "bg-lw-primary text-white shadow-sm"
                  : "bg-transparent text-[#3A2E2A]"
              }`}
            >
              <span className="font-lora text-[15px] font-normal leading-tight">{tab.name}</span>
              <span
                className={`mt-0.5 font-glacial text-[12px] font-bold leading-none ${
                  active
                    ? tabSurMesure
                      ? "text-[#FFE7B8]"
                      : "text-[#F2D8DF]"
                    : "text-[#332B29]"
                }`}
              >
                {tab.price}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Spec Card (Figma Mobile_Active_Spec_Card 2243:1362) */}
      <article className="mt-4 overflow-hidden rounded-[24px] border border-[#E5DBD2] bg-white shadow-[0_14px_34px_-22px_rgba(51,43,41,0.18)]">
        {/* Colored Header Band */}
        <div
          className={`relative overflow-hidden px-5 pb-4 pt-5 text-left text-white ${
            isSurMesure ? "bg-[#332B29]" : "bg-lw-primary"
          }`}
        >
          {isSignature ? (
            <ShiningStarsOverlay variant="crimson" className="rounded-t-[24px]" />
          ) : null}
          {isSurMesure ? (
            <ShiningStarsOverlay variant="gold" className="rounded-t-[24px]" />
          ) : null}

          <div className="relative z-10 flex items-start justify-between gap-2">
            <span
              className={`font-glacial text-[10px] font-bold uppercase tracking-[0.08em] ${
                isSurMesure ? "text-[#FFE7B8]" : "text-[#F2D8DF]"
              }`}
            >
              {plan.eyebrow}
            </span>
            {isSignature ? (
              <span className="rounded-full bg-[#211A18] px-3.5 py-1 font-glacial text-[10.5px] font-bold leading-none text-white">
                Le plus choisi
              </span>
            ) : null}
            {isSurMesure ? (
              <span
                className="rounded-full px-3.5 py-1 font-glacial text-[10.5px] font-bold leading-none text-white shadow-sm"
                style={VIP_PILL_STYLE}
              >
                Expérience VIP
              </span>
            ) : null}
          </div>

          <h3 className="relative z-10 mt-1 font-lora text-[22px] font-normal leading-tight text-white">
            {plan.name}
          </h3>
          <p className="relative z-10 mt-1 flex items-baseline gap-1.5">
            <span className="font-lora text-[28px] font-bold leading-none text-white">
              {plan.price}
            </span>
            <span
              className={`font-glacial text-[12.5px] font-normal ${
                isSurMesure ? "text-[#FFE7B8]" : "text-[#F2D8DF]"
              }`}
            >
              · Paiement unique
            </span>
          </p>
        </div>

        {/* Comparison Spec Rows */}
        <div className="px-5 pt-2">
          {COMPARISON_ROWS.map((row, idx) => {
            const val = row[plan.valueKey];
            const isDash = val === "—";
            return (
              <div
                key={row.label}
                className={`flex items-center justify-between gap-3 py-3 text-[13px] ${
                  idx < COMPARISON_ROWS.length - 1 ? "border-b border-[#EFE6DC]" : ""
                }`}
              >
                <span className={isDash ? "text-[#9E8B84]" : "font-bold text-[#3A2E2A]"}>
                  {row.label}
                </span>
                {isSurMesure && row.gold ? (
                  <span className="shrink-0 text-right font-normal" style={GOLD_GRADIENT_TEXT_STYLE}>
                    {val}
                  </span>
                ) : (
                  <span
                    className={`shrink-0 text-right ${
                      isDash
                        ? "text-[#C9BEB7]"
                        : isSurMesure
                          ? "font-normal text-[#332B29]"
                          : "font-normal text-lw-primary"
                    }`}
                  >
                    {val}
                  </span>
                )}
              </div>
            );
          })}

          <div className="pb-5 pt-4">
            <button
              type="button"
              onClick={() => onChoose(plan.id)}
              className={`inline-flex h-[48px] w-full items-center justify-center rounded-full font-glacial text-[14.5px] font-bold text-white transition-colors ${
                isSurMesure
                  ? "border border-[#D4B27D] bg-[#332B29] hover:bg-[#1F1A18]"
                  : "bg-lw-primary hover:bg-lw-primaryHover"
              }`}
            >
              {plan.cta} →
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

const GOLD_GRADIENT_TEXT_STYLE = {
  backgroundImage:
    "linear-gradient(172deg, #DFB86C 0%, #B88E4A 45%, #8D6428 85%, #C89F58 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

export function PacksComparisonTable({ onChoose, className = "mt-16" }) {
  const [hoveredPlan, setHoveredPlan] = useState(null);
  const activePlan = hoveredPlan || "signature";

  return (
    <div
      className={`relative hidden rounded-[28px] border border-[#EAE0D5] bg-white shadow-[0_24px_60px_-34px_rgba(51,43,41,0.18)] lg:block ${className}`}
      onMouseLeave={() => setHoveredPlan(null)}
    >
          <div className="grid grid-cols-[1.55fr_1fr_1fr_1fr]">
            {/* ── Header Row ── */}
            <div className="flex flex-col justify-center rounded-tl-[28px] border-b border-[#EFE6DC] px-8 py-9">
              <h3 className="font-lora text-[28px] font-normal leading-tight text-[#332B29]">
                Ce qui est inclus
              </h3>
              <p className="mt-1.5 font-glacial text-[16px] text-[#78716C]">
                Paiement unique · Sans abonnement
              </p>
            </div>

            {PLANS_META.map((plan) => {
              const isCrimsonActive =
                (plan.id === "essentiel" && activePlan === "essentiel") ||
                (plan.id === "signature" && activePlan === "signature");
              const isSurMesure = plan.id === "sur-mesure";
              const isSurMesureHovered = isSurMesure && activePlan === "sur-mesure";

              return (
                <div
                  key={plan.id}
                  onMouseEnter={() => setHoveredPlan(plan.id)}
                  className={`relative flex cursor-pointer flex-col items-center justify-center border-b border-[#EFE6DC] px-5 text-center transition-all duration-300 ${
                    isCrimsonActive
                      ? "-mt-5 rounded-t-[24px] bg-[#A1092B] pt-11 pb-7 text-white shadow-[0_14px_34px_-12px_rgba(161,9,43,0.45)]"
                      : isSurMesureHovered
                        ? "-mt-5 rounded-t-[24px] bg-[#332B29] pt-11 pb-7 text-white shadow-[0_16px_38px_-12px_rgba(51,43,41,0.45)] ring-2 ring-[#D4B27D]/70"
                        : `${isSurMesure ? "rounded-tr-[28px] " : ""}bg-white py-7 text-[#3A2E2A]`
                  }`}
                >
                  {/* Starry twinkling overlay on Signature (when active) and Sur Mesure (when hovered) */}
                  {plan.id === "signature" && isCrimsonActive ? (
                    <ShiningStarsOverlay variant="crimson" />
                  ) : null}
                  {isSurMesureHovered ? (
                    <ShiningStarsOverlay variant="gold" />
                  ) : null}

                  {/* Floating top pill badge */}
                  {plan.id === "signature" ? (
                    <span
                      className={`absolute -top-3.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1 font-glacial text-[11px] font-bold transition-colors duration-300 ${
                        isCrimsonActive
                          ? "bg-[#332B29] text-white shadow-sm"
                          : "border border-[#E3D5C8] bg-[#FAF6F1] text-[#332B29]"
                      }`}
                    >
                      Le plus choisi
                    </span>
                  ) : null}

                  {isSurMesure ? (
                    <span
                      className="absolute -top-3.5 left-1/2 z-20 inline-flex h-6 w-[118px] -translate-x-1/2 items-center justify-center whitespace-nowrap rounded-full font-glacial text-[11px] font-bold text-white shadow-sm"
                      style={VIP_PILL_STYLE}
                    >
                      Expérience VIP
                    </span>
                  ) : null}

                  <span
                    className={`relative z-10 font-glacial text-[14px] uppercase tracking-[0.06em] ${
                      isCrimsonActive || isSurMesureHovered ? "text-white/90" : "text-lw-primary"
                    }`}
                  >
                    {plan.eyebrow}
                  </span>
                  <span
                    className={`relative z-10 mt-1 font-lora text-[26px] font-normal leading-tight ${
                      isCrimsonActive || isSurMesureHovered ? "text-white" : "text-[#3A2E2A]"
                    }`}
                  >
                    {plan.name}
                  </span>
                  <span
                    className={`relative z-10 mt-1 font-lora text-[32px] font-medium leading-tight ${
                      isCrimsonActive || isSurMesureHovered ? "text-white" : "text-[#3A2E2A]"
                    }`}
                  >
                    {plan.price}
                  </span>
                </div>
              );
            })}

            {/* ── Feature Comparison Rows ── */}
            {COMPARISON_ROWS.map((row) => (
              <React.Fragment key={row.label}>
                <div className="flex items-center border-b border-[#EFE6DC] px-8 py-4 font-glacial text-[17px] text-[#3A2E2A]">
                  {row.label}
                </div>

                {PLANS_META.map((plan) => {
                  const val = row[plan.valueKey];
                  const isCrimsonActive =
                    (plan.id === "essentiel" && activePlan === "essentiel") ||
                    (plan.id === "signature" && activePlan === "signature");
                  const isSurMesureHovered =
                    plan.id === "sur-mesure" && activePlan === "sur-mesure";
                  const isDash = val === "—";

                  return (
                    <div
                      key={`${row.label}-${plan.id}`}
                      onMouseEnter={() => setHoveredPlan(plan.id)}
                      className={`flex cursor-pointer items-center justify-center border-b border-[#EFE6DC] px-4 py-4 text-center font-glacial text-[16px] transition-colors duration-300 ${
                        isCrimsonActive
                          ? "bg-[#FDF3F5]"
                          : isSurMesureHovered
                            ? "bg-[#F5F1EE]"
                            : "bg-white"
                      }`}
                    >
                      {isSurMesureHovered && row.gold ? (
                        <span
                          className="font-semibold"
                          style={GOLD_GRADIENT_TEXT_STYLE}
                        >
                          {val}
                        </span>
                      ) : (
                        <span
                          className={`${
                            val === "✓" ? "font-bold text-[15px]" : ""
                          } ${
                            isDash
                              ? "text-[#A89E96]"
                              : isCrimsonActive
                                ? "font-medium text-[#8E0B29]"
                                : isSurMesureHovered
                                  ? "font-medium text-[#332B29]"
                                  : "text-[#78716C]"
                          }`}
                        >
                          {val}
                        </span>
                      )}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}

            {/* ── Bottom CTA Row ── */}
            <div className="rounded-bl-[28px] px-8 py-8" />

            {PLANS_META.map((plan) => {
              const isCrimsonActive =
                (plan.id === "essentiel" && activePlan === "essentiel") ||
                (plan.id === "signature" && activePlan === "signature");
              const isSurMesureHovered =
                plan.id === "sur-mesure" && activePlan === "sur-mesure";

              return (
                <div
                  key={`cta-${plan.id}`}
                  onMouseEnter={() => setHoveredPlan(plan.id)}
                  className={`flex cursor-pointer items-center justify-center px-5 py-7 transition-colors duration-300 ${
                    isCrimsonActive
                      ? "bg-[#FDF3F5]"
                      : isSurMesureHovered
                        ? "rounded-br-[28px] bg-[#F5F1EE]"
                        : plan.id === "sur-mesure"
                          ? "rounded-br-[28px] bg-white"
                          : "bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onChoose?.(plan.id)}
                    className={`inline-flex h-[46px] items-center justify-center gap-2 rounded-full px-5 font-glacial text-[14px] font-bold transition-all duration-300 lg:min-w-[168px] min-[1440px]:min-w-[205px] min-[1440px]:px-6 ${
                      isCrimsonActive
                        ? "bg-[#A1092B] text-white shadow-[0_10px_24px_-10px_rgba(161,9,43,0.65)] hover:bg-[#8A0724]"
                        : isSurMesureHovered
                          ? "border border-[#D4B27D] bg-[#332B29] text-white shadow-[0_12px_26px_-10px_rgba(51,43,41,0.55)]"
                          : "border-[1.5px] border-[#A1092B] bg-white text-[#A1092B] hover:bg-[#A1092B] hover:text-white"
                    }`}
                  >
                    <span>
                      {plan.cta}
                      {isCrimsonActive || isSurMesureHovered ? " →" : ""}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
  );
}

function PacksSection() {
  const navigate = useNavigate();

  const choose = (packId) => {
    if (isEssentielV2Enabled()) {
      track("plan_selected", { plan: packId });
      saveEntryPoint("pricing");
      navigate(withPlan("/invitations-digital", packId));
      return;
    }
    navigate("/invitations-digital", { state: { pack: packId } });
  };

  return (
    <section id="forfaits" className="scroll-mt-24 bg-[#F7F2EC] px-4 py-12 lg:px-12 lg:py-24 xl:px-[160px]">
      <div className="mx-auto w-full max-w-[428px] lg:max-w-none">
        {/* Header */}
        <div className="mx-auto flex flex-col items-center text-center lg:max-w-2xl">
          <h2 className="font-lora text-[30px] font-medium leading-[36px] text-[#332B29] lg:text-[48px] lg:leading-[58px]">
            Trouvez votre forfait
          </h2>
          <p className="mt-2 font-glacial text-[18px] font-normal leading-6 text-[#4B4242] lg:mt-3 lg:text-[22px] lg:leading-[30px]">
            Comparez nos formules en un coup d&apos;œil.
          </p>
        </div>

        {/* ── MOBILE (< lg) — Sélecteur par onglets + Carte Spécifications (Figma 2243:1353..1400) ── */}
        <MobilePlanComparator onChoose={choose} />

        {/* ── DESKTOP (lg+) — Tableau comparatif interactif Figma 2139:130 ── */}
        <PacksComparisonTable onChoose={choose} />

        {/* Bottom inline trust strip */}
        <p className="mt-6 text-center font-glacial text-[12px] font-normal leading-5 text-[#332B29] lg:mt-10 lg:text-[14px] lg:leading-6">
          <span className="block lg:inline">
            ✓ Paiement unique, sans abonnement · Modifications 30j
          </span>
          <span className="hidden lg:inline"> &nbsp;·&nbsp; </span>
          <span className="block lg:inline">✓ Support WhatsApp 7j/7</span>
        </p>
      </div>
    </section>
  );
}

export default PacksSection;
