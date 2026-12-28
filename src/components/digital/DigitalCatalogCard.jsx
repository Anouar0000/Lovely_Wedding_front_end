import React from "react";
import { homeDigitalAssets as a } from "../home/homeDigitalAssets";
import FavoritesHeartIcon from "../icons/FavoritesHeartIcon";

/**
 * Catalogue Digital unifié — utilisé sur /invitations-digital, /favorites et recommandations.
 * Aligné avec le Design System Digital Home (carte #F7F2EC 299×409, badges & aperçu interactif).
 */
export const DIGITAL_CATALOG_PRODUCTS = [
  {
    id: "sidi-bousaid",
    name: "Sidi Bou Said",
    img: a.heroCoverSidi,
    screen: a.heroCoverSidi,
    to: "/invitations-digital/sidi-bousaid",
    category: "Méditerranéen",
    categories: ["Méditerranéen"],
    desc: "Côte méditerranéenne · FR / EN",
    priceLabel: "99 DT",
    badge: { text: "Best-seller", variant: "light" },
  },
  {
    id: "celestial",
    name: "Celestial",
    img: a.heroCoverCelestial,
    screen: a.heroCoverCelestial,
    to: "/invitations-digital/celestial",
    category: "Minimaliste",
    categories: ["Minimaliste"],
    desc: "Thème Astral sombre & élégant",
    priceLabel: "99 DT",
    badge: { text: "Nouveau", variant: "accent" },
  },
  {
    id: "bridgerton",
    name: "Bridgerton",
    img: a.heroCoverBridgerton,
    screen: a.heroCoverBridgerton,
    to: "/invitations-digital/bridgerton",
    category: "Classique",
    categories: ["Classique", "Floral"],
    desc: "Authentique et merveilleux · style Régence",
    priceLabel: "99 DT",
    badge: null,
  },
  {
    id: "majestic-white",
    name: "Majestic White",
    img: a.heroCoverMajestic,
    screen: a.heroCoverMajestic,
    to: "/invitations-digital/majestic-white",
    category: "Classique",
    categories: ["Classique", "Minimaliste"],
    desc: "Une invitation blanc écrémé délicate",
    priceLabel: "99 DT",
    badge: { text: "Best-seller", variant: "light" },
  },
  {
    id: "roaring-20s",
    name: "Roaring 20's",
    img: a.screenRoaring20s,
    screen: a.screenRoaring20s,
    to: "/invitations-digital/roaring-20s",
    category: "Classique",
    categories: ["Classique", "Minimaliste"],
    desc: "Vibe des années 20 et fête Gatsby",
    priceLabel: "99 DT",
    badge: { text: "Exclusive", variant: "light" },
  },
  {
    id: "sakura-koi",
    name: "Sakura Koi",
    img: a.heroCoverSakura,
    screen: a.heroCoverSakura,
    to: "/invitations-digital/sakura-koi",
    category: "Floral",
    categories: ["Floral"],
    desc: "Fleurs de cerisier & poésie japonaise",
    priceLabel: "99 DT",
    badge: null,
  },
  {
    id: "brezza-marina",
    name: "Brezza Marina",
    img: a.heroCoverBrezza,
    screen: a.heroCoverBrezza,
    to: "/invitations-digital/brezza-marina",
    category: "Méditerranéen",
    categories: ["Méditerranéen", "Classique"],
    desc: "Céramique sicilienne & brise d'été",
    priceLabel: "99 DT",
    badge: { text: "Best-seller", variant: "accent" },
  },
  {
    id: "club-capri",
    name: "Club Capri",
    img: a.heroCoverCapri,
    screen: a.heroCoverCapri,
    to: "/invitations-digital/club-capri",
    category: "Méditerranéen",
    categories: ["Méditerranéen", "Minimaliste"],
    desc: "Vivre le côté French Riviera",
    priceLabel: "99 DT",
    badge: null,
  },
  {
    id: "dolce-vita",
    name: "Dolce Vita",
    img: a.heroCoverDolce,
    screen: a.heroCoverDolce,
    to: "/invitations-digital/dolce-vita",
    category: "Méditerranéen",
    categories: ["Méditerranéen", "Floral"],
    desc: "Soleil italien, agrumes & élégance",
    priceLabel: "99 DT",
    badge: null,
  },
];

/** Cadre téléphone carte catalogue (ratio Figma 299×409, contour #33302C, notch #151311). */
export function CatalogPhoneMock({ src, alt }) {
  return (
    <div className="relative aspect-[139.52/298.96] w-[46.66%] rounded-[18px] border-[1.5px] border-[#33302C] bg-[#151311] p-[3px] shadow-[2px_4px_8px_rgba(0,0,0,0.42)] transition-transform duration-500 ease-out group-hover:scale-[1.03] lg:rounded-[22px] lg:p-[4px] lg:shadow-[2px_4px_8px_rgba(0,0,0,0.5)]">
      <div className="h-full w-full overflow-hidden rounded-[15px] bg-[#F7F2EC] lg:rounded-[18px]">
        <img
          src={src}
          alt={alt}
          className="pointer-events-none block h-full w-full object-cover object-top"
          draggable={false}
        />
      </div>
      <span
        className="pointer-events-none absolute left-1/2 top-[6px] z-10 h-[6px] w-[25%] -translate-x-1/2 rounded-full bg-[#151311] lg:top-[8px] lg:h-[8px]"
        aria-hidden
      />
    </div>
  );
}

/**
 * Carte produit catalogue digital — alignée avec InvitationsWebSection (Design System Digital Home).
 */
export function DigitalCatalogCard({
  product,
  liked,
  onToggleFavorite,
  onOpen,
  fixedTile = false,
}) {
  const previewSrc = product.screen || product.img;

  return (
    <article
      className={`group flex min-w-0 flex-col ${
        fixedTile ? "w-full max-w-[189px] lg:max-w-none" : "w-full max-w-full"
      }`}
    >
      <div className="relative w-full min-w-0">
        {product.badge ? (
          <span
            className={`pointer-events-none absolute left-3 top-3 z-20 inline-flex h-[22px] items-center justify-center rounded-full px-2.5 font-glacial text-[11px] font-bold leading-none lg:left-5 lg:top-5 lg:h-[26px] lg:px-3.5 lg:text-[13px] ${
              product.badge.variant === "accent"
                ? "bg-lw-primary text-white"
                : "bg-white text-lw-primary"
            }`}
          >
            {product.badge.text}
          </span>
        ) : null}

        <button
          type="button"
          aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={liked}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleFavorite?.(product);
          }}
          className="absolute right-3 top-3 z-30 flex h-[32px] w-[32px] items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(75,66,66,0.08)] transition-transform duration-200 hover:scale-105 active:scale-95 lg:right-5 lg:top-5 lg:h-[40px] lg:w-[40px]"
        >
          <FavoritesHeartIcon width={16} height={14} filled={liked} />
        </button>

        <button
          type="button"
          className="w-full min-w-0 text-left"
          onClick={() => onOpen?.(product)}
        >
          <div className="relative flex aspect-[299/409] w-full items-center justify-center overflow-hidden rounded-[14px] bg-[#F7F2EC] transition-shadow duration-300 group-hover:shadow-[0_5px_30px_rgba(62,53,49,0.22)] lg:rounded-[20px]">
            <CatalogPhoneMock src={previewSrc} alt={product.name} />

            <div className="pointer-events-none absolute inset-0 z-10 hidden items-center justify-center bg-black/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:flex">
              <span className="inline-flex items-center gap-2 font-glacial text-[20px] font-bold text-white">
                <span aria-hidden className="text-[16px]">
                  ▶
                </span>
                Aperçu interactif
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2 lg:mt-5">
            <h2 className="truncate font-lora text-[18px] font-normal leading-6 tracking-[-0.01em] text-[#332B29] sm:text-[20px] lg:text-[24px] lg:leading-[30px] xl:text-[26px] xl:leading-[32px]">
              {product.name}
            </h2>
            <span className="shrink-0 font-glacial text-[14px] font-bold leading-5 text-[#332B29] lg:text-[18px] lg:leading-[24px] xl:text-[20px]">
              {product.priceLabel}
            </span>
          </div>

          <p className="mt-1 break-words font-glacial text-[13px] font-normal leading-[18px] text-[#78716C] sm:text-[14px] lg:mt-1.5 lg:text-[15px] lg:leading-[21px] xl:text-[16px]">
            {product.desc || "Musique sur mesure, animations & livre d'or"}
          </p>
        </button>
      </div>
    </article>
  );
}
