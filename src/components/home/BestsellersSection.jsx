import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaPause, FaPlay } from "react-icons/fa";
import { homeDigitalAssets as a } from "./homeDigitalAssets";
import { INVITATION_VIDEOS } from "../../assets/videos/inviteVideos";
import majesticInsideVideo from "../../assets/videos/majestic white inside.mp4";
import sakuraInsideVideo from "../../assets/videos/sakura koi inside.mp4";
import flowerBranchVideo from "../../assets/videos/Flower_appearing_from_branch_20261015115421.mp4";
import koiSwimVideo from "../../assets/videos/Animate_fish_swimming_20260930202922.mp4";

/** Mobile : taille dynamique selon la carte centrée */
const MOBILE_CARDS = [
  {
    src: a.bestsellerLeft,
    alt: "",
    mobileOrder: "order-2",
  },
  {
    src: a.bestsellerCenter,
    alt: "Best-seller Delicate Beige",
    mobileOrder: "order-1",
  },
  {
    src: a.bestsellerRight,
    alt: "",
    mobileOrder: "order-3",
  },
];

/** Desktop : carrousel Figma 2040:33 — 3 cartes info/vidéo par invitation */
const DESKTOP_BESTSELLERS = [
  {
    slug: "bridgerton",
    title: "Bridgerton",
    subtitle: "Enveloppe nacrée · Version Digitale",
    cards: [
      { poster: a.bsCard1, video: INVITATION_VIDEOS.bridgerton, label: "Aperçu Bridgerton" },
      { poster: a.bsCard2, video: flowerBranchVideo, label: "Détail dentelle Bridgerton" },
      { poster: a.bsCard3, video: majesticInsideVideo, label: "Cachet & papeterie Bridgerton" },
    ],
  },
  {
    slug: "majestic-white",
    title: "Majestic White",
    subtitle: "Dentelle & cachet · Version Digitale",
    cards: [
      { poster: a.heroCoverMajestic, video: INVITATION_VIDEOS["majestic-white"], label: "Aperçu Majestic White" },
      { poster: a.galleryMajestic2, video: majesticInsideVideo, label: "Intérieur Majestic White" },
      { poster: a.galleryMajestic3, video: flowerBranchVideo, label: "Détails Majestic White" },
    ],
  },
  {
    slug: "sidi-bousaid",
    title: "Sidi Bou Said",
    subtitle: "Côte méditerranéenne · Version Digitale",
    cards: [
      { poster: a.heroCoverSidi, video: INVITATION_VIDEOS["sidi-bousaid"], label: "Aperçu Sidi Bou Said" },
      { poster: a.gallerySidi2, video: "/assets/digital/sidi-bousaid/entrance.mp4", label: "Entrée Sidi Bou Said" },
      { poster: a.gallerySidi3, video: INVITATION_VIDEOS["sidi-bousaid"], label: "Détails Sidi Bou Said" },
    ],
  },
  {
    slug: "dolce-vita",
    title: "Dolce Vita",
    subtitle: "Riviera italienne · Version Digitale",
    cards: [
      { poster: a.heroCoverDolce, video: INVITATION_VIDEOS["dolce-vita"], label: "Aperçu Dolce Vita" },
      { poster: a.galleryDolce2, video: INVITATION_VIDEOS["dolce-vita"], label: "Programme Dolce Vita" },
      { poster: a.galleryDolce3, video: INVITATION_VIDEOS["dolce-vita"], label: "Menu & RSVP Dolce Vita" },
    ],
  },
  {
    slug: "club-capri",
    title: "Club Capri",
    subtitle: "French Riviera · Version Digitale",
    cards: [
      { poster: a.heroCoverCapri, video: INVITATION_VIDEOS["club-capri"], label: "Aperçu Club Capri" },
      { poster: a.galleryCapri2, video: "/assets/digital/club-capri/entrance.mp4", label: "Cartes postales Club Capri" },
      { poster: a.galleryCapri3, video: INVITATION_VIDEOS["club-capri"], label: "Détails Club Capri" },
    ],
  },
  {
    slug: "sakura-koi",
    title: "Sakura Koi",
    subtitle: "Jardin japonais · Version Digitale",
    cards: [
      { poster: a.heroCoverSakura, video: INVITATION_VIDEOS["sakura-koi"], label: "Aperçu Sakura Koi" },
      { poster: a.gallerySakura2, video: sakuraInsideVideo, label: "Intérieur Sakura Koi" },
      { poster: a.gallerySakura3, video: koiSwimVideo, label: "Animation koï Sakura" },
    ],
  },
  {
    slug: "brezza-marina",
    title: "Brezza Marina",
    subtitle: "Vague & perles · Version Digitale",
    cards: [
      { poster: a.heroCoverBrezza, video: INVITATION_VIDEOS["brezza-marina"], label: "Aperçu Brezza Marina" },
      { poster: a.galleryBrezza2, video: INVITATION_VIDEOS["brezza-marina"], label: "Chronologie Brezza Marina" },
      { poster: a.galleryBrezza3, video: INVITATION_VIDEOS["brezza-marina"], label: "Détails Brezza Marina" },
    ],
  },
  {
    slug: "celestial",
    title: "Celestial",
    subtitle: "Thème astral · Version Digitale",
    cards: [
      { poster: a.heroCoverCelestial, video: INVITATION_VIDEOS.celestial, label: "Aperçu Celestial" },
      { poster: a.galleryCelestial2, video: "/assets/digital/celestial/entrance.mp4", label: "Constellations Celestial" },
      { poster: a.galleryCelestial3, video: INVITATION_VIDEOS.celestial, label: "Programme Celestial" },
    ],
  },
];

/** Best-sellers — mobile: rail centré · desktop: Figma 2040:33 */
function BestsellersSection() {
  const navigate = useNavigate();
  const railRef = useRef(null);
  const cardRefs = useRef([]);
  const videoRefs = useRef([]);
  const trackRef = useRef(null);
  const slideTimerRef = useRef(0);

  /** Mobile active card (featured = 1 au chargement) */
  const [mobileActiveIndex, setMobileActiveIndex] = useState(1);
  /** Desktop active invitation index */
  const [desktopIndex, setDesktopIndex] = useState(0);
  const desktopIndexRef = useRef(0);
  desktopIndexRef.current = desktopIndex;
  /** Which of the 3 cards (0, 1, 2) is currently playing video, or null */
  const [playingCardIdx, setPlayingCardIdx] = useState(null);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;

    let raf = 0;
    let settleTimer = 0;

    const updateActive = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        setMobileActiveIndex(1);
        return;
      }

      const railRect = rail.getBoundingClientRect();
      const centerX = railRect.left + railRect.width / 2;
      let best = 0;
      let bestDist = Infinity;

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dist = Math.abs(r.left + r.width / 2 - centerX);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });

      setMobileActiveIndex((prev) => (prev === best ? prev : best));
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateActive);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(updateActive, 120);
    };

    updateActive();
    rail.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      rail.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  useEffect(() => {
    videoRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (playingCardIdx === idx) {
        el.currentTime = 0;
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    });
  }, [playingCardIdx, desktopIndex]);

  useEffect(() => {
    return () => {
      window.clearTimeout(slideTimerRef.current);
    };
  }, []);

  const totalDesktop = DESKTOP_BESTSELLERS.length;
  const activeItem = DESKTOP_BESTSELLERS[desktopIndex];

  const selectTemplate = (nextIndex) => {
    const normalized = ((nextIndex % totalDesktop) + totalDesktop) % totalDesktop;
    if (normalized === desktopIndexRef.current) return;

    const dir = normalized > desktopIndexRef.current ? -1 : 1;
    const track = trackRef.current;
    window.clearTimeout(slideTimerRef.current);

    if (!track) {
      setDesktopIndex(normalized);
      setPlayingCardIdx(null);
      return;
    }

    track.style.transition =
      "transform 170ms cubic-bezier(0.4, 0, 1, 1), opacity 170ms ease-out";
    track.style.transform = `translate3d(${dir * 48}px, 0, 0)`;
    track.style.opacity = "0";

    slideTimerRef.current = window.setTimeout(() => {
      if (trackRef.current) {
        trackRef.current.style.transition = "none";
        trackRef.current.style.transform = `translate3d(${-dir * 40}px, 0, 0)`;
      }
      setDesktopIndex(normalized);
      setPlayingCardIdx(null);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!trackRef.current) return;
          trackRef.current.style.transition =
            "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out";
          trackRef.current.style.transform = "translate3d(0, 0, 0)";
          trackRef.current.style.opacity = "1";
        });
      });
    }, 160);
  };

  const toggleCardVideo = (cardIdx) => {
    setPlayingCardIdx((prev) => (prev === cardIdx ? null : cardIdx));
  };

  return (
    <section className="overflow-x-clip bg-white pb-12 pt-8 lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:pb-[clamp(24px,4dvh,52px)] lg:pt-[clamp(80px,10dvh,108px)]">
      {/* ─── Mobile layout (unchanged) ─── */}
      <div className="lg:hidden">
        <div className="mx-auto w-full max-w-[428px]">
          <h2 className="px-4 text-center font-lora text-[26px] font-medium leading-9 tracking-[-0.01em] text-lw-text">
            Les Best-Sellers
          </h2>
          <p className="mx-auto mt-2 w-[357px] max-w-[calc(100%-16px)] whitespace-nowrap text-center font-glacial text-[18px] font-normal leading-6 text-lw-muted">
            Les créations que vous avez le plus aimées.
          </p>
        </div>

        <div
          ref={railRef}
          className="mt-[35px] flex snap-x snap-mandatory items-end gap-6 overflow-x-auto hide-scrollbar pb-1 max-lg:[padding-left:max(16px,calc((100%-256px)/2))] max-lg:pr-[18%]"
        >
          {MOBILE_CARDS.map((card, i) => {
            const isActive = mobileActiveIndex === i;
            return (
              <div
                key={i}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`flex h-[410px] w-[256px] shrink-0 snap-center items-end ${card.mobileOrder}`}
              >
                <img
                  src={card.src}
                  alt={card.alt}
                  className={`lw-product-card w-[256px] rounded-[5px] object-cover transition-[height,opacity,box-shadow] duration-300 ease-out ${
                    isActive ? "h-[410px] opacity-100 shadow-md" : "h-[320px] opacity-90"
                  }`}
                  draggable={false}
                  loading={i > 0 ? "lazy" : undefined}
                />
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
            onClick={() => navigate("/invitations-digital")}
            className="mt-5 inline-flex h-[44px] items-center justify-center gap-2 rounded-full border border-[#A97C72] px-6 font-glacial text-[14px] font-bold leading-none text-[#A97C72] transition-colors hover:bg-[#A97C72] hover:text-white"
          >
            Créer mon invitation
            <span aria-hidden className="text-[16px] leading-none">
              →
            </span>
          </button>
        </div>
      </div>

      {/* ─── Desktop layout (Figma 2040:33) ─── */}
      <div className="mx-auto hidden w-full max-w-[1440px] lg:block lg:px-12 xl:px-[77px]">
        <div className="flex items-center gap-8 xl:gap-[20px]">
          {/* Left column (x: 0..316) */}
          <div className="w-[290px] shrink-0 xl:w-[316px]">
            <h2 className="font-lora text-[42px] font-medium leading-[50px] tracking-normal text-[#4B4242] xl:text-[48px] xl:leading-[58px]">
              Best-Sellers
            </h2>
            <p className="mt-[16px] font-glacial text-[20px] font-normal leading-[28px] text-[#78716C] xl:mt-[17px] xl:text-[22px] xl:leading-[30px]">
              Les créations que vous avez
              <br />
              le plus aimées.
            </p>

            {/* Thin rose divider line (#1978:606 — 91px) */}
            <div className="mt-[28px] h-px w-[91px] bg-[#A97C72] xl:mt-[32px]" aria-hidden />

            {/* Active model details */}
            <h3 className="mt-[14px] font-glacial text-[26px] font-bold leading-[44px] text-[#A97C72] xl:mt-[17px] xl:text-[30px] xl:leading-[54px]">
              {activeItem.title}
            </h3>
            <p className="mt-[2px] min-h-[56px] font-glacial text-[20px] font-normal leading-[28px] text-[#78716C] xl:min-h-[60px] xl:text-[22px] xl:leading-[30px]">
              {activeItem.subtitle}
            </p>

            <button
              type="button"
              onClick={() => navigate(`/invitations-digital/${activeItem.slug}`)}
              className="mt-[28px] inline-flex h-[48px] w-[246px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-[#A97C72] bg-white px-5 font-glacial text-[16px] font-bold leading-none text-[#A97C72] transition-colors hover:bg-[#A97C72] hover:text-white xl:mt-[36px]"
            >
              <span>Personnaliser ce modèle</span>
              <span aria-hidden className="text-[17px] leading-none">
                →
              </span>
            </button>
          </div>

          {/* Right column: 3 info/video cards for the selected template */}
          <div
            ref={trackRef}
            style={{ willChange: "transform, opacity" }}
            className="flex min-w-0 flex-1 items-center gap-6 xl:gap-[32px]"
          >
            {/* Card 1 — Large Showcase Card (330x550) */}
            {(() => {
              const card = activeItem.cards[0];
              const isPlaying = playingCardIdx === 0;
              return (
                <div
                  className="group relative shrink-0 overflow-hidden rounded-[22px] bg-[#F7F2EC] shadow-[0_14px_38px_rgba(62,53,49,0.12)]"
                  style={{
                    height: "clamp(360px, calc(100dvh - 230px), 550px)",
                    aspectRatio: "330 / 550",
                  }}
                >
                  <button
                    type="button"
                    aria-label={isPlaying ? `Mettre en pause ${card.label}` : `Lire ${card.label}`}
                    onClick={() => toggleCardVideo(0)}
                    className="relative block h-full w-full cursor-pointer text-left"
                  >
                    {isPlaying ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[0] = el;
                        }}
                        src={card.video}
                        playsInline
                        muted
                        loop
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={card.poster}
                        alt={card.label}
                        className="pointer-events-none h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        draggable={false}
                      />
                    )}

                    {/* Top-right play/pause badge (#1976:133 — 36x36) */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute right-[20px] top-[20px] z-10 flex size-[36px] items-center justify-center rounded-full bg-[#1A1817]/45 text-white backdrop-blur-sm transition-transform group-hover:scale-105 group-hover:bg-[#1A1817]/70"
                    >
                      {isPlaying ? (
                        <FaPause size={11} />
                      ) : (
                        <FaPlay size={11} className="ml-0.5" />
                      )}
                    </span>
                  </button>
                </div>
              );
            })()}

            {/* Cards 2 & 3 — Smaller Detail Video Cards (280x420) */}
            {[1, 2].map((cardIdx) => {
              const card = activeItem.cards[cardIdx];
              const isPlaying = playingCardIdx === cardIdx;
              return (
                <button
                  key={`${activeItem.slug}-card-${cardIdx}`}
                  type="button"
                  onClick={() => toggleCardVideo(cardIdx)}
                  aria-label={isPlaying ? `Mettre en pause ${card.label}` : `Lire ${card.label}`}
                  className={`group relative shrink-0 cursor-pointer overflow-hidden rounded-[22px] bg-[#F7F2EC] transition-all duration-300 ${
                    cardIdx === 2 ? "hidden xl:block" : ""
                  } ${isPlaying ? "opacity-100 shadow-[0_14px_38px_rgba(62,53,49,0.14)]" : "opacity-[0.88] hover:opacity-100"}`}
                  style={{
                    height: "clamp(275px, calc((100dvh - 230px) * 0.7636), 420px)",
                    aspectRatio: "280 / 420",
                  }}
                >
                  {isPlaying ? (
                    <video
                      ref={(el) => {
                        videoRefs.current[cardIdx] = el;
                      }}
                      src={card.video}
                      playsInline
                      muted
                      loop
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={card.poster}
                      alt={card.label}
                      className="pointer-events-none h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      draggable={false}
                    />
                  )}

                  <span
                    aria-hidden
                    className={`pointer-events-none absolute left-1/2 top-1/2 flex size-[52px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#3E3531] shadow-sm transition-all group-hover:scale-110 ${
                      isPlaying ? "opacity-0 group-hover:opacity-100" : "opacity-100"
                    }`}
                  >
                    {isPlaying ? (
                      <FaPause size={15} />
                    ) : (
                      <FaPlay size={15} className="ml-0.5" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pagination dots (centered under carousel area — y: 624 in Figma) */}
        <div
          className="mt-[clamp(24px,4.5dvh,64px)] flex items-center justify-center gap-[9px]"
          role="tablist"
          aria-label="Modèles best-sellers"
        >
          {DESKTOP_BESTSELLERS.map((item, idx) => {
            const active = idx === desktopIndex;
            return (
              <button
                key={item.slug}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={item.title}
                onClick={() => selectTemplate(idx)}
                className={
                  active
                    ? "h-[7px] w-[25px] rounded-full bg-[#332B29] transition-all"
                    : "size-[9px] rounded-full bg-[#C4A69C]/70 transition-colors hover:bg-[#A97C72]"
                }
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default BestsellersSection;
