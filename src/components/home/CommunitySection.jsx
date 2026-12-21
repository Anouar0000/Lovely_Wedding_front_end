import React, { useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import CommunityVideoCard from "./CommunityVideoCard";
import { communitySlides as slides } from "./communitySlides";
import { useCommunityCarousel } from "./useCommunityCarousel";

const DESKTOP_FEATURED_META = [
  { id: "nourlookie", handleLabel: "@nourlookie", duration: "0:24", tag: "Imprimée" },
  { id: "najla", handleLabel: "@najla.chtourou", duration: "0:38", tag: "Modèle Passeport" },
  { id: "nourhen", handleLabel: "@nourhene.khayati", duration: "0:19", tag: "Sur Mesure" },
  { id: "raouia", handleLabel: "@dr.raouia", duration: "0:31", tag: "Digitale" },
];

const DESKTOP_CARDS = DESKTOP_FEATURED_META.map((meta) => {
  const slide = slides.find((s) => s.id === meta.id) || slides[0];
  return { ...meta, slide };
});

/** Communauté — mobile snap · desktop grille 4 vidéos UGC (Figma 2139:829) */
function CommunitySection() {
  const { scrollerRef, index, activeId, go, setActiveId } = useCommunityCarousel(slides);
  const [deskActive, setDeskActive] = useState(DESKTOP_CARDS[0]?.slide.id);

  return (
    <section id="communaute" className="scroll-mt-24 overflow-x-hidden bg-white py-12 lg:py-24">
      <div className="mx-auto w-full max-w-[428px] lg:max-w-none lg:px-12 xl:px-[160px]">
        <div className="px-4 text-center lg:px-0">
          <div className="flex items-center justify-center gap-3.5">
            <h2 className="lw-h1 lg:font-lora lg:text-[48px] lg:font-medium lg:leading-[1.12] lg:tracking-[-0.02em] lg:text-[#332B29]">
              Communauté
            </h2>
            <div className="hidden items-center gap-2.5 pt-1 lg:flex">
              <a
                href="https://www.instagram.com/invitationsmariagetn/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Lovely Invitations"
                className="text-[#332B29] transition-opacity hover:opacity-70"
              >
                <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.tiktok.com/@invitationsmariagetn"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok Lovely Invitations"
                className="text-[#332B29] transition-opacity hover:opacity-70"
              >
                <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                </svg>
              </a>
            </div>
          </div>
          <p className="mx-auto mt-2 max-w-[241px] lw-sub lg:mt-3 lg:hidden">
            Ecoutez leurs avis
          </p>
          <p className="mx-auto mt-3 hidden max-w-[700px] font-glacial text-[22px] font-normal leading-[1.4] text-[#4C423E] lg:block">
            Un site personnalisé pour partager tous les détails de votre mariage.
          </p>
        </div>

        {/* Desktop — 4 vidéos UGC (Figma 2139:829) */}
        <div className="mt-14 hidden grid-cols-4 gap-7 lg:grid">
          {DESKTOP_CARDS.map((card) => (
            <figure key={card.id} className="min-w-0 text-left">
              <div className="relative aspect-[305/486] w-full overflow-hidden rounded-[12px] bg-[#1a1612] shadow-sm">
                <CommunityVideoCard
                  slide={card.slide}
                  active={deskActive === card.slide.id}
                  onActivate={setDeskActive}
                  className="h-full w-full rounded-[12px]"
                />
                <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-black/50 px-2.5 py-1 font-glacial text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
                  {card.duration}
                </span>
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-2 px-0.5">
                <span className="truncate font-glacial text-[14px] font-bold text-[#332B29]">
                  {card.handleLabel}
                </span>
                <span className="shrink-0 font-glacial text-[12px] font-medium text-lw-primary">
                  {card.tag}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Mobile — snap carousel */}
        <div className="relative mt-8 lg:hidden">
          <div
            ref={scrollerRef}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto hide-scrollbar scroll-smooth px-[calc((100%-min(78vw,305px))/2)] pb-1"
          >
            {slides.map((s) => (
              <figure
                key={s.id}
                className="w-[min(78vw,305px)] shrink-0 snap-center text-left"
              >
                <CommunityVideoCard
                  slide={s}
                  active={activeId === s.id}
                  onActivate={setActiveId}
                  className="mx-auto aspect-[305/486] w-full shadow-md"
                />
                <figcaption className="mt-3 text-left font-glacial text-[14px] font-medium text-lw-text">
                  {s.handle}
                </figcaption>
              </figure>
            ))}
          </div>

          <button
            type="button"
            aria-label="Précédent"
            onClick={() => go(-1)}
            className="absolute left-2 top-[42%] z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lw-text shadow"
          >
            <FiChevronLeft className="text-base" />
          </button>
          <button
            type="button"
            aria-label="Suivant"
            onClick={() => go(1)}
            className="absolute right-2 top-[42%] z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lw-text shadow"
          >
            <FiChevronRight className="text-base" />
          </button>

          <div className="mt-4 flex justify-center gap-1.5">
            {slides.map((s, i) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index ? "w-4 bg-lw-accent" : "w-1.5 bg-lw-line"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default CommunitySection;
