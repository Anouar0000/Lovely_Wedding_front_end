import React, { useCallback, useEffect, useRef, useState } from "react";
import CommunityVideoCard from "./CommunityVideoCard";
import { communitySlides as slides } from "./communitySlides";

const FEATURED_META = [
  { id: "nourlookie", handleLabel: "@nourlookie", duration: "0:24", tag: "Imprimée" },
  { id: "najla", handleLabel: "@najla.chtourou", duration: "0:38", tag: "Modèle Passeport" },
  { id: "nourhen", handleLabel: "@nourhene.khayati", duration: "0:19", tag: "Sur Mesure" },
  { id: "raouia", handleLabel: "@dr.raouia", duration: "0:31", tag: "Digitale" },
];

const FEATURED_CARDS = FEATURED_META.map((meta) => {
  const slide = slides.find((s) => s.id === meta.id) || slides[0];
  return { ...meta, slide };
});

/** Communauté — mobile carousel + CTA (Figma 2247:1664..1698) · desktop grille 4 vidéos UGC (Figma 2139:829) */
function CommunitySection() {
  const [deskActive, setDeskActive] = useState(FEATURED_CARDS[0]?.slide.id);
  const [mobActive, setMobActive] = useState(FEATURED_CARDS[0]?.slide.id);
  const mobileTrackRef = useRef(null);
  const [progressPct, setProgressPct] = useState(0);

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
    <section id="communaute" className="scroll-mt-24 overflow-x-hidden bg-white py-6 lg:py-24">
      <div className="mx-auto w-full max-w-[428px] lg:max-w-none lg:px-12 xl:px-[160px]">
        <div className="px-4 text-left lg:px-0 lg:text-center">
          <div className="flex items-center justify-start gap-3.5 lg:justify-center">
            <h2 className="font-lora text-[26px] font-medium leading-[34px] text-[#3A2E2A] lg:text-[48px] lg:leading-[1.12] lg:tracking-[-0.02em] lg:text-[#332B29]">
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
          <p className="mt-1.5 max-w-[295px] font-glacial text-[16px] font-normal leading-[24px] text-[#332B29] lg:hidden">
            Écoutez les avis et découvrez les préparatifs de nos mariées en vidéo.
          </p>
          <p className="mx-auto mt-3 hidden max-w-[700px] font-glacial text-[22px] font-normal leading-[1.4] text-[#4C423E] lg:block">
            Un site personnalisé pour partager tous les détails de votre mariage.
          </p>
        </div>

        {/* Desktop — 4 vidéos UGC (Figma 2139:829) */}
        <div className="mt-14 hidden grid-cols-4 gap-7 lg:grid">
          {FEATURED_CARDS.map((card) => (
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

        {/* Mobile — snap carousel (Figma Mobile_UGC_Reels 2247:1670) */}
        <div className="mt-6 lg:hidden">
          <div
            ref={mobileTrackRef}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto hide-scrollbar scroll-px-4 scroll-smooth px-4 pb-1"
          >
            {FEATURED_CARDS.map((card) => (
              <figure key={card.id} className="w-[270px] shrink-0 snap-start text-left">
                <div className="relative aspect-[270/382] w-full overflow-hidden rounded-[12px] bg-[#1a1612] shadow-sm">
                  <CommunityVideoCard
                    slide={card.slide}
                    active={mobActive === card.slide.id}
                    onActivate={setMobActive}
                    className="h-full w-full rounded-[12px]"
                  />
                  <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-black/50 px-2.5 py-1 font-glacial text-[11px] font-bold tracking-wide text-white backdrop-blur-sm">
                    {card.duration}
                  </span>
                </div>
                <figcaption className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="truncate font-glacial text-[15px] font-normal text-[#766B65]">
                    {card.handleLabel}
                  </span>
                  <span className="shrink-0 font-glacial text-[14px] font-normal text-lw-primary">
                    {card.tag}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="px-4">
            {/* Mobile scroll progress bar */}
            <div className="relative mt-6 h-px w-full bg-[#E2D6CC]" aria-hidden>
              <div
                className="absolute top-1/2 h-[2px] w-[77px] -translate-y-1/2 rounded-full bg-lw-primary transition-[left] duration-150 ease-out"
                style={{ left: `calc((100% - 77px) * ${progressPct / 100})` }}
              />
            </div>

            <div className="mt-7 flex justify-center">
              <a
                href="https://www.instagram.com/invitationsmariagetn/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[42px] w-[218px] items-center justify-between rounded-full border-[1.5px] border-lw-primary bg-white px-6 font-glacial text-[14px] font-bold text-lw-primary transition-colors hover:bg-lw-primary hover:text-white"
              >
                <span>Suivre sur Instagram</span>
                <span aria-hidden>→</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CommunitySection;
