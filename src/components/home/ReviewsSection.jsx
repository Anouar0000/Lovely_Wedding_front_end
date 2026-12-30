import React, { useCallback, useEffect, useRef, useState } from "react";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

const REVIEWS = [
  {
    id: "lilia-rayen",
    initials: "L&R",
    name: "Lilia & Rayen",
    meta: "Achat vérifié · Formule Signature",
    date: "Sept. 2025",
    quote:
      "“Très professionnel ! Les invités ont particulièrement apprécié les invitations bilingues (français/arabe). On recommande à 100%.”",
  },
  {
    id: "sarah-hedi",
    initials: "S&H",
    name: "Sarah & Hedi",
    meta: "Achat vérifié · Formule Essentiel",
    date: "Juil. 2025",
    quote:
      "“L'ouverture de l'enveloppe avec notre chanson a fait son effet ! Tous nos proches nous ont demandé où nous l'avions créée. Un vrai coup de cœur.”",
  },
  {
    id: "ines-mehdi",
    initials: "I&M",
    name: "Ines & Mehdi",
    meta: "Achat vérifié · Formule Sur Mesure",
    date: "Août 2025",
    quote:
      "“Un accompagnement incroyable sur WhatsApp. Notre designer a capturé exactement l'ambiance de notre mariage et le suivi RSVP nous a sauvé la vie !”",
  },
];

function GoldStars({ count = 5, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-[3px] text-[#C59B38] ${className}`} aria-hidden>
      {Array.from({ length: count }).map((_, idx) => (
        <svg key={idx} width="15" height="14" viewBox="0 0 15 14" fill="currentColor">
          <path d="M7.5 0.6L9.45 4.82L14.08 5.38L10.65 8.55L11.57 13.12L7.5 10.86L3.43 13.12L4.35 8.55L0.92 5.38L5.55 4.82L7.5 0.6Z" />
        </svg>
      ))}
    </span>
  );
}

function getInitials(name = "") {
  const parts = String(name)
    .trim()
    .split(/[\s&]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    const hasAmp = name.includes("&");
    return hasAmp
      ? `${parts[0][0]}&${parts[1][0]}`.toUpperCase()
      : `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "LW").slice(0, 2).toUpperCase();
}

function normalizeReview(r, idx) {
  const rawQuote = r.quote || r.text || "";
  const trimmed = String(rawQuote).trim();
  const quote =
    trimmed.startsWith("“") || trimmed.startsWith('"') ? trimmed : `“${trimmed}”`;
  return {
    id: r.id || `${r.name || "review"}-${idx}-${r.date || ""}`,
    initials: r.initials || getInitials(r.name),
    name: r.name || "Mariés Lovely Wedding",
    meta: r.meta || "Achat vérifié",
    date: r.date || "",
    quote,
    rating: r.rating || 5,
  };
}

/** Enveloppe qui s'ouvre au clic pour révéler la lettre d'avis (#F7F2EC) et reste ouverte */
function ReviewBriefCard({ review, opened, onOpen }) {
  return (
    <article
      className="relative mx-auto h-[292px] w-[84vw] max-w-[336px] shrink-0 snap-start lg:h-[348px] lg:w-full lg:max-w-[407px] lg:shrink"
      style={{ perspective: "1200px" }}
    >
      {/* Contenu lettre révélé (Figma Review_Card_1/2/3) */}
      <div
        aria-hidden={!opened}
        className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[20px] border border-[#EAE0D5] bg-[#F7F2EC] px-7 pb-6 pt-6 text-left shadow-[0_14px_34px_-22px_rgba(75,66,66,0.28)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: opened ? "translateY(0px) scale(1)" : "translateY(32px) scale(0.95)",
          opacity: opened ? 1 : 0.15,
        }}
      >
        {/* Top stars & serif quotation mark */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <GoldStars count={review.rating || 5} className="mt-1" />
            <span
              aria-hidden
              className="font-lora text-[64px] font-normal leading-[0.65] text-[#E3D5C8] select-none"
            >
              “
            </span>
          </div>

          <p className="mt-4 font-glacial text-[16px] font-normal leading-[23px] text-[#3E3531]">
            {review.quote}
          </p>
        </div>

        {/* Footer author */}
        <div>
          <div className="h-px w-full bg-[#E3D5C8]" aria-hidden />
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-[#D8C5B6] bg-white/70 font-lora text-[12px] font-bold text-[#A97C72]">
                {review.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate font-lora text-[18px] font-normal leading-tight text-[#3E3531]">
                  {review.name}
                </p>
                <p className="mt-0.5 truncate font-glacial text-[12.5px] font-normal text-[#766B65]">
                  {review.meta}
                </p>
              </div>
            </div>
            <span className="shrink-0 font-glacial text-[11.5px] font-normal text-[#9E8B84]">
              {review.date}
            </span>
          </div>
        </div>
      </div>

      {/* Enveloppe scellée exacte (Figma Envelope_Front_Pocket) : s'ouvre uniquement au clic et reste ouverte */}
      <button
        type="button"
        onClick={onOpen}
        tabIndex={opened ? -1 : 0}
        aria-label={`Lire l'avis de ${review.name}`}
        className="absolute inset-0 z-10 cursor-pointer overflow-hidden rounded-[20px] border-0 bg-transparent p-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lw-primary"
        style={{
          pointerEvents: opened ? "none" : "auto",
          opacity: opened ? 0 : 1,
          transform: opened
            ? "translateY(42px) scale(0.94)"
            : "translateY(0px) scale(1)",
        }}
      >
        <img
          src={a.reviewsEnvelopePocket}
          alt=""
          draggable={false}
          className="h-full w-full object-fill"
        />
      </button>
    </article>
  );
}

export const STANDARD_REVIEWS_COUNT = REVIEWS.length;

/** Témoignages / Lettres d'amour — Mobile carousel + rose (Figma 2239:1139..1217) · Desktop 3 cartes */
function ReviewsSection({
  sectionId = "our-story",
  sectionRef = null,
  customReviews = null,
  includeStandardReviews = false,
  ctaLabel = "Lire tous les avis",
  ctaHref = "#communaute",
  onCtaClick = null,
} = {}) {
  const normalizedCustom = Array.isArray(customReviews)
    ? customReviews.map(normalizeReview)
    : [];

  const items = includeStandardReviews
    ? [...normalizedCustom, ...REVIEWS]
    : normalizedCustom.length > 0
      ? normalizedCustom
      : REVIEWS;

  const [openedIds, setOpenedIds] = useState(() =>
    items[0]?.id ? { [items[0].id]: true } : {}
  );
  const mobileTrackRef = useRef(null);
  const [progressPct, setProgressPct] = useState(0);

  // Ensure the first review is always open (including when a new review is prepended)
  useEffect(() => {
    const firstId = items[0]?.id;
    if (!firstId) return;
    setOpenedIds((prev) => (prev[firstId] ? prev : { ...prev, [firstId]: true }));
  }, [items[0]?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const openBrief = (id) => {
    setOpenedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const syncScrollProgress = useCallback(() => {
    const el = mobileTrackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) {
      setProgressPct(0);
      return;
    }
    setProgressPct(Math.max(0, Math.min(100, (el.scrollLeft / max) * 100)));
  }, []);

  useEffect(() => {
    const el = mobileTrackRef.current;
    if (!el) return undefined;
    syncScrollProgress();
    el.addEventListener("scroll", syncScrollProgress, { passive: true });
    window.addEventListener("resize", syncScrollProgress);
    return () => {
      el.removeEventListener("scroll", syncScrollProgress);
      window.removeEventListener("resize", syncScrollProgress);
    };
  }, [syncScrollProgress]);

  return (
    <section
      ref={sectionRef}
      id={sectionId}
      className="relative scroll-mt-24 overflow-x-clip bg-white px-4 pb-10 pt-6 lg:px-12 lg:py-24 xl:px-[160px]"
    >
      <div className="relative z-10 mx-auto w-full max-w-[428px] lg:max-w-none">
        {/* Header Row (Figma Reviews_Header 2139:693 & mobile 2239:1139) */}
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
          <div>
            <p className="font-glacial text-[18px] font-normal uppercase leading-8 tracking-[0.06em] text-lw-primary lg:text-[24px] lg:leading-[44px]">
              TÉMOIGNAGES
            </p>
            <h2 className="mt-0.5 font-lora text-[26px] font-medium leading-[34px] tracking-[-0.01em] text-[#332B29] lg:mt-1 lg:text-[48px] lg:leading-[58px]">
              Lettres d&apos;amour
            </h2>
            <p className="mt-1.5 font-glacial text-[18px] font-normal leading-6 text-[#332B29] lg:mt-3 lg:text-[22px] lg:leading-[30px]">
              Découvrez les avis de nos mariés.
            </p>
          </div>

          {/* Rating Summary Block (clean unboxed layout matching Figma) */}
          <div className="flex items-center gap-4">
            <p className="font-lora text-[54px] font-normal leading-none text-[#332B29]">
              4.7
            </p>
            <div>
              <GoldStars />
              <p className="mt-1.5 font-glacial text-[14px] font-bold leading-tight text-[#332B29]">
                Plus de 250 couples satisfaits
              </p>
              <p className="mt-0.5 font-glacial text-[13px] font-normal leading-[18px] tracking-[0.02em] text-[#766B65]">
                95% de recommandations positives
              </p>
            </div>
          </div>
        </div>

        {/* Rose aquarelle derrière la carte sur mobile >= 412px (Figma 2239:1141) */}
        <img
          src={a.reviewsRoseStem}
          alt=""
          aria-hidden
          draggable={false}
          className="pointer-events-none absolute -right-[138px] top-[83px] z-0 hidden w-[194px] max-w-none select-none opacity-95 min-[412px]:block lg:hidden"
          style={{ transform: "rotate(-40deg)" }}
        />

        {/* 3 Opening Briefs — Mobile horizontal carousel · Desktop 3-col grid */}
        <div className="relative mt-8 lg:mt-24">
          <img
            src={a.reviewsRoseStem}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute z-0 hidden w-[305px] max-w-none select-none opacity-95 lg:block xl:w-[320px]"
            style={{
              right: "105px",
              top: "-138px",
              transformOrigin: "50% 12%",
              transform: "rotate(-41deg)",
            }}
          />

          <div
            ref={mobileTrackRef}
            className="relative z-10 -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto hide-scrollbar scroll-px-4 px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-[29px] lg:overflow-visible lg:px-0 lg:pb-0"
          >
            {items.map((review) => (
              <ReviewBriefCard
                key={review.id}
                review={review}
                opened={Boolean(openedIds[review.id])}
                onOpen={() => openBrief(review.id)}
              />
            ))}
          </div>

          {/* Mobile scroll progress line (Figma 2247:1708) */}
          <div className="relative mt-6 h-px w-full bg-[#E2D6CC] lg:hidden" aria-hidden>
            <div
              className="absolute top-1/2 h-[2px] w-[77px] -translate-y-1/2 rounded-full bg-lw-primary transition-[left] duration-150 ease-out"
              style={{ left: `calc((100% - 77px) * ${progressPct / 100})` }}
            />
          </div>
        </div>

        {/* Outlined Crimson CTA (Figma Dynamic_CTA 2239:1214 — text left, arrow right on mobile) */}
        <div className="mt-9 flex justify-center lg:mt-12">
          {onCtaClick ? (
            <button
              type="button"
              onClick={onCtaClick}
              className="inline-flex h-[42px] w-[218px] items-center justify-between rounded-full border-[1.5px] border-lw-primary bg-white px-6 font-glacial text-[14px] font-bold text-lw-primary transition-all duration-200 hover:bg-lw-primary hover:text-white lg:h-[56px] lg:w-[285px] lg:justify-center lg:gap-2 lg:text-[20px]"
            >
              <span>{ctaLabel}</span>
              <span aria-hidden>→</span>
            </button>
          ) : (
            <a
              href={ctaHref}
              className="inline-flex h-[42px] w-[218px] items-center justify-between rounded-full border-[1.5px] border-lw-primary bg-white px-6 font-glacial text-[14px] font-bold text-lw-primary transition-all duration-200 hover:bg-lw-primary hover:text-white lg:h-[56px] lg:w-[285px] lg:justify-center lg:gap-2 lg:text-[20px]"
            >
              <span>{ctaLabel}</span>
              <span aria-hidden>→</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

export default ReviewsSection;
