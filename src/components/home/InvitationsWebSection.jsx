import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFavorites } from "../../context/FavoritesContext";
import FavoritesHeartIcon from "../icons/FavoritesHeartIcon";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

/** Invitations Web mobile (grille 2×2 historique) */
const mobileCards = [
  {
    id: "sidi-bousaid",
    title: "Sidi Bou Said",
    image: a.heroCoverSidi,
    to: "/invitations-digital/sidi-bousaid",
  },
  {
    id: "sakura-koi",
    title: "Sakura Koi",
    image: a.heroCoverSakura,
    to: "/invitations-digital/sakura-koi",
  },
  {
    id: "bridgerton",
    title: "Bridgerton",
    image: a.heroCoverBridgerton,
    to: "/invitations-digital/bridgerton",
  },
  {
    id: "majestic-white",
    title: "Majestic White",
    image: a.heroCoverMajestic,
    to: "/invitations-digital/majestic-white",
  },
];

const DESKTOP_CATEGORIES = [
  "Tous",
  "Méditerranéen",
  "Classique",
  "Floral",
  "Minimaliste",
];

/** Catalogue desktop Figma 2045:35 — 8 invitations web réelles avec filtres & aperçu */
const desktopCards = [
  {
    id: "sidi-bousaid",
    title: "Sidi Bou Said",
    desc: "Côte méditerranéenne · FR / EN",
    price: "49$",
    image: a.heroCoverSidi,
    to: "/invitations-digital/sidi-bousaid",
    badge: { text: "Best-seller", variant: "light" },
    categories: ["Méditerranéen"],
  },
  {
    id: "celestial",
    title: "Celestial",
    desc: "Thème Astral sombre",
    price: "49$",
    image: a.heroCoverCelestial,
    to: "/invitations-digital/celestial",
    badge: { text: "Nouveau", variant: "accent" },
    categories: ["Minimaliste"],
  },
  {
    id: "bridgerton",
    title: "Bridgerton",
    desc: "Authentique et merveilleux comme la série Bridgerton",
    price: "49$",
    image: a.heroCoverBridgerton,
    to: "/invitations-digital/bridgerton",
    badge: null,
    categories: ["Classique", "Floral"],
  },
  {
    id: "majestic-white",
    title: "Majestic White",
    desc: "Une invitation blanc écrémé délicate",
    price: "49$",
    image: a.heroCoverMajestic,
    to: "/invitations-digital/majestic-white",
    badge: { text: "Best-seller", variant: "light" },
    categories: ["Classique", "Minimaliste"],
  },
  {
    id: "roaring-20s",
    title: "Roaring 20’s",
    desc: "Vibe des années 20 et fête Gatsby",
    price: "49$",
    image: a.screenRoaring20s,
    to: "/invitations-digital/roaring-20s",
    badge: { text: "Exclusive", variant: "light" },
    categories: ["Classique", "Minimaliste"],
  },
  {
    id: "sakura-koi",
    title: "Sakura Koi",
    desc: "Fleurs de cerisier & poésie japonaise",
    price: "49$",
    image: a.heroCoverSakura,
    to: "/invitations-digital/sakura-koi",
    badge: null,
    categories: ["Floral"],
  },
  {
    id: "brezza-marina",
    title: "Brezza Marina",
    desc: "Céramique sicilienne & brise d'été",
    price: "49$",
    image: a.heroCoverBrezza,
    to: "/invitations-digital/brezza-marina",
    badge: { text: "Best-seller", variant: "accent" },
    categories: ["Méditerranéen", "Classique"],
  },
  {
    id: "club-capri",
    title: "Club Capri",
    desc: "Vivre le côté French - Riviera",
    price: "49$",
    image: a.heroCoverCapri,
    to: "/invitations-digital/club-capri",
    badge: null,
    categories: ["Méditerranéen", "Minimaliste"],
  },
];

/** Figma phone mobile — noir fin 78×168 */
function MobilePhonePreview({ src, title }) {
  return (
    <div className="relative mx-auto h-[168px] w-[78px] overflow-hidden rounded-[14px] border-[1.5px] border-[#131313] bg-[#131313] shadow-[0_10px_24px_-12px_rgba(75,66,66,0.4)]">
      <div className="absolute inset-[1.5px] overflow-hidden rounded-[12px] bg-[#F7F2EC]">
        <img
          src={src}
          alt={title}
          className="h-full w-full object-cover object-center"
          draggable={false}
        />
      </div>
      <span
        className="pointer-events-none absolute left-1/2 top-[4px] z-10 h-[6px] w-[22px] -translate-x-1/2 rounded-full bg-[#131313]"
        aria-hidden
      />
    </div>
  );
}

/** Cadre téléphone desktop Figma 2045:35 (139.5×299 ratio, contour #33302C, notch #151311) */
function DesktopPhonePreview({ src, title }) {
  return (
    <div className="relative aspect-[139.52/298.96] w-[46.66%] rounded-[22px] border-[1.5px] border-[#33302C] bg-[#151311] p-[4px] shadow-[2px_4px_8px_rgba(0,0,0,0.5)] transition-transform duration-500 ease-out group-hover:scale-[1.03]">
      <div className="h-full w-full overflow-hidden rounded-[18px] bg-[#F7F2EC]">
        <img
          src={src}
          alt={title}
          className="h-full w-full object-cover object-top"
          draggable={false}
        />
      </div>
      <span
        className="pointer-events-none absolute left-1/2 top-[8px] z-10 h-[8px] w-[25%] -translate-x-1/2 rounded-full bg-[#151311]"
        aria-hidden
      />
    </div>
  );
}

const LETTER_V2_PARTS = [
  { src: a.letterV2Part0, left: "73.73%", top: "56.91%", width: "41.89%", height: "51.65%" },
  { src: a.letterV2Part1, left: "26.37%", top: "43.26%", width: "41.89%", height: "51.65%" },
  { src: a.letterV2Part2, left: "46.71%", top: "70.47%", width: "67.21%", height: "40.89%" },
  { src: a.letterV2Part3, left: "54.39%", top: "31.44%", width: "67.21%", height: "45.20%" },
  {
    src: a.letterV2Part4,
    left: "72.13%",
    top: "55.97%",
    width: "33.41%",
    height: "45.52%",
    multiply: true,
  },
  {
    src: a.letterV2Part5,
    left: "27.42%",
    top: "45.02%",
    width: "32.29%",
    height: "45.52%",
    multiply: true,
  },
  { src: a.letterV2Part6, left: "50.49%", top: "52.65%", width: "16.56%", height: "17.22%" },
];

/** Tracé pointillé gris + enveloppe Figma 1989:1714 exacte (Group 56 = letter-v2-part0..6) */
export function DottedLineBurgundy() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -top-[42px] left-0 z-0 hidden select-none overflow-hidden lg:block lg:w-[270px] xl:w-[326px]"
      style={{ aspectRatio: "326 / 792" }}
    >
      {/* Canvas Figma complet 554×792 décalé de -229px à gauche pour correspondre au crop 326×792 */}
      <div className="absolute top-0 h-full" style={{ left: "-70.25%", width: "170.03%" }}>
        {/* Calque 2 + Group 56 (816.619×168.61) pivotés ensemble à -61deg */}
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: "147.32%",
            height: "21.3%",
            transform: "translate(-50%, -50%) rotate(-61deg)",
          }}
        >
          <img
            src={a.dottedCurveV2}
            alt=""
            draggable={false}
            className="block h-full w-full max-w-none"
          />

          {/* Enveloppe Figma Group 56 (1983:1713) avec ses 7 calques SVG exacts */}
          <div
            className="absolute drop-shadow-[0_6px_12px_rgba(51,43,41,0.22)]"
            style={{ left: "78.97%", top: "45.24%", width: "10.03%", height: "43.98%" }}
          >
            {LETTER_V2_PARTS.map((part, idx) => (
              <img
                key={idx}
                src={part.src}
                alt=""
                draggable={false}
                className={`absolute max-w-none ${part.multiply ? "mix-blend-multiply" : ""}`}
                style={{
                  left: part.left,
                  top: part.top,
                  width: part.width,
                  height: part.height,
                  transform: "translate(-50%, -50%) rotate(-15deg)",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function InvitationsWebSection() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [activeCategory, setActiveCategory] = useState("Tous");

  const filteredDesktopCards =
    activeCategory === "Tous"
      ? desktopCards
      : desktopCards.filter((c) => c.categories.includes(activeCategory));

  return (
    <section className="relative overflow-x-clip bg-white px-0 py-8 lg:px-12 lg:py-24 xl:px-[160px]">
      {/* Tracé pointillé + enveloppe Figma 1989:1714 (desktop uniquement) */}
      <DottedLineBurgundy />

      {/* ── MOBILE (< lg) — conservé intact ── */}
      <div className="mx-auto w-full max-w-[428px] lg:hidden">
        <div className="mx-auto flex w-[399px] max-w-[calc(100%-16px)] flex-col items-center gap-3 text-center">
          <h2 className="font-lora text-[26px] font-medium leading-[30px] text-lw-text">
            Invitations Web
          </h2>
          <p className="font-glacial text-[16px] font-normal leading-6 text-lw-muted">
            Un site personnalisé pour partager
            <br />
            tous les détails de votre mariage.
          </p>
        </div>

        <div className="mt-[35px] grid grid-cols-2 gap-x-4 gap-y-10 px-4">
          {mobileCards.map((c) => {
            const liked = isFavorite(c.id);
            return (
              <article key={c.id} className="lw-product-card group flex w-full min-w-0 flex-col">
                <div className="relative w-full min-w-0">
                  <button
                    type="button"
                    aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                    aria-pressed={liked}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite({
                        id: c.id,
                        title: c.title,
                        to: c.to,
                        image: c.image,
                        productType: "digital",
                      });
                    }}
                    className="absolute right-2 top-2 z-30 flex h-8 w-8 items-center justify-center text-[#E23D48] transition-transform active:scale-90"
                  >
                    <FavoritesHeartIcon filled={liked} />
                  </button>
                  <button type="button" className="w-full min-w-0 text-left" onClick={() => navigate(c.to)}>
                    <div className="lw-product-card-media relative flex aspect-[189/224] w-full items-center justify-center overflow-hidden rounded-[5px] bg-[#fffaed]">
                      <MobilePhonePreview src={c.image} title={c.title} />
                    </div>
                    <h3 className="mt-4 break-words lw-h3 leading-6">{c.title}</h3>
                    <p className="mt-1 break-words font-glacial text-[14px] font-normal leading-[18px] tracking-normal text-lw-muted">
                      Includes music, animations
                      <br />& guestbook
                    </p>
                    <p className="mt-2 font-glacial text-[14px] font-bold leading-5 text-lw-text">
                      À partir de 99 DT
                    </p>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-[42px] flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/invitations-digital")}
            className="inline-flex h-12 items-center gap-1.5 font-glacial text-[14px] font-bold leading-[24px] text-lw-primary underline-offset-4 hover:underline"
          >
            Découvrir toute la collection
            <span aria-hidden className="text-[14px] font-bold leading-[24px]">
              →
            </span>
          </button>
        </div>
      </div>

      {/* ── DESKTOP (lg+) — Figma 2045:35 "LA COLLECTION / Invitations Web" ── */}
      <div className="relative z-20 mx-auto hidden w-full lg:block">
        {/* Header */}
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="font-glacial text-[24px] font-normal leading-[36px] tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="mt-1 font-lora text-[48px] font-medium leading-[58px] text-[#4B4242]">
            Invitations Web
          </h2>
          <p className="mt-3 font-glacial text-[22px] font-normal leading-[30px] text-[#78716C]">
            Un site personnalisé pour partager tous les détails de votre mariage.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          role="tablist"
          aria-label="Filtrer les invitations web par thème"
        >
          {DESKTOP_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`inline-flex h-[36px] items-center justify-center rounded-full px-6 font-glacial text-[15px] transition-colors duration-200 ${
                  active
                    ? "bg-lw-primary font-bold text-white"
                    : "bg-[#F7F2EC] font-normal text-[#332B29] hover:bg-[#EFE6DB]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* 4×2 Card Grid */}
        <div className="relative z-10 mt-14 grid grid-cols-4 gap-x-[29px] gap-y-[56px]">
          {filteredDesktopCards.map((c) => {
            const liked = isFavorite(c.id);
            return (
              <article key={c.id} className="group flex min-w-0 flex-col">
                <div className="relative w-full">
                  {/* Top-left Pill Badge */}
                  {c.badge ? (
                    <span
                      className={`pointer-events-none absolute left-5 top-5 z-20 inline-flex h-[26px] items-center justify-center rounded-full px-3.5 font-glacial text-[13px] font-bold leading-none ${
                        c.badge.variant === "accent"
                          ? "bg-lw-primary text-white"
                          : "bg-white text-lw-primary"
                      }`}
                    >
                      {c.badge.text}
                    </span>
                  ) : null}

                  {/* Top-right White Circular Favorite Button (40×40) */}
                  <button
                    type="button"
                    aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                    aria-pressed={liked}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite({
                        id: c.id,
                        title: c.title,
                        to: c.to,
                        image: c.image,
                        productType: "digital",
                      });
                    }}
                    className="absolute right-5 top-5 z-30 flex h-[40px] w-[40px] items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(75,66,66,0.08)] transition-transform duration-200 hover:scale-105 active:scale-95"
                  >
                    <FavoritesHeartIcon width={18} height={16} filled={liked} />
                  </button>

                  {/* Clickable Card Area */}
                  <button
                    type="button"
                    onClick={() => navigate(c.to)}
                    className="w-full text-left"
                  >
                    {/* Cream Rounded Tile (299×409 aspect ratio) */}
                    <div className="relative flex aspect-[299/409] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#F7F2EC] transition-shadow duration-300 group-hover:shadow-[0_5px_30px_rgba(62,53,49,0.22)]">
                      <DesktopPhonePreview src={c.image} title={c.title} />

                      {/* Interactive Hover Overlay */}
                      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-2 font-glacial text-[20px] font-bold text-white">
                          <span aria-hidden className="text-[16px]">
                            ▶
                          </span>
                          Aperçu interactif
                        </span>
                      </div>
                    </div>

                    {/* Title & Price Row */}
                    <div className="mt-6 flex items-baseline justify-between gap-2">
                      <h3 className="font-lora text-[26px] font-normal leading-[32px] tracking-[-0.01em] text-[#4B4242] xl:text-[28px] xl:leading-[34px]">
                        {c.title}
                      </h3>
                      <span className="shrink-0 font-glacial text-[20px] font-bold leading-[24px] text-[#4B4242] xl:text-[22px]">
                        {c.price}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="mt-2 font-glacial text-[17px] font-normal leading-[24px] text-[#78716C] xl:text-[18px]">
                      {c.desc}
                    </p>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Shared Features Strip */}
        <div className="mt-14 flex justify-center">
          <div className="inline-flex h-[34px] items-center justify-center rounded-full bg-[#F7F2EC] px-7 font-glacial text-[12px] text-[#6E625C]">
            ✓ Musique sur mesure &nbsp;·&nbsp; ✓ Animations fluides &nbsp;·&nbsp; ✓ RSVP &amp; Livre d&apos;or inclus
          </div>
        </div>

        {/* Bottom Outline CTA */}
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/invitations-digital")}
            className="inline-flex h-[64px] w-[296px] items-center justify-center gap-3 rounded-full border-[1.5px] border-lw-primary bg-white font-glacial text-[20px] font-bold text-lw-primary transition-colors duration-200 hover:bg-lw-primary hover:text-white xl:h-[68px]"
          >
            Voir tous les designs
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export default InvitationsWebSection;
