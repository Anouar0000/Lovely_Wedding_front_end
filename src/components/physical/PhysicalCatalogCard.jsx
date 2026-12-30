import React from "react";
import FavoritesHeartIcon from "../icons/FavoritesHeartIcon";

const FIGMA = "/assets/home-physical/figma";

/**
 * Catalogue Physique unifié — utilisé sur /invitations-physique et recommandations produit.
 * Aligné visuellement avec DigitalCatalogCard (carte #F7F2EC 299×409, badges & favori blanc).
 */
export const PHYSICAL_CATALOG_PRODUCTS = [
  {
    id: "versailles",
    name: "Versailles",
    img: `${FIGMA}/catalog-4.png`,
    price: "1,5 DT",
    priceLabel: "1,5 DT",
    unitPrice: 1.5,
    category: "Rustique",
    desc: "Papier texturé ivoire · ruban & finitions artisanales",
    badge: { text: "Best-seller", variant: "light" },
  },
  {
    id: "sacre-coeur",
    name: "Sacré cœur",
    img: `${FIGMA}/catalog-1.png`,
    price: "1,5 DT",
    priceLabel: "1,5 DT",
    unitPrice: 1.5,
    category: "Outeya",
    desc: "Calligraphie dorée · découpe élégante & enveloppe",
    badge: { text: "Nouveau", variant: "accent" },
  },
  {
    id: "aime",
    name: "Aimé",
    img: `${FIGMA}/catalog-5.png`,
    price: "1,5 DT",
    priceLabel: "1,5 DT",
    unitPrice: 1.5,
    category: "Cire",
    desc: "Sceau de cire cacheté main · papier coton 300g",
    badge: null,
  },
  {
    id: "passeport-rose",
    name: "Passeport Rosé",
    img: `${FIGMA}/catalog-2.png`,
    price: "1,5 DT",
    priceLabel: "1,5 DT",
    unitPrice: 1.5,
    category: "Rustique",
    desc: "Format passeport original · teintes poudrées",
    badge: { text: "Best-seller", variant: "light" },
  },
  {
    id: "rustique-3",
    name: "Rustique 3",
    img: `${FIGMA}/catalog-6.png`,
    price: "1,5 DT",
    priceLabel: "1,5 DT",
    unitPrice: 1.5,
    category: "Rustique",
    desc: "Esprit champêtre & dentelle · impression haute qualité",
    badge: null,
  },
  {
    id: "arabesque-1",
    name: "Arabesque 1",
    img: `${FIGMA}/catalog-3.png`,
    price: "1,5 DT",
    priceLabel: "1,5 DT",
    unitPrice: 1.5,
    category: "Outeya",
    desc: "Motifs orientaux fins · dorure & enveloppe assortie",
    badge: { text: "Exclusive", variant: "light" },
  },
];

/**
 * Carte produit catalogue physique — alignée sur le Design System Digital Home / InvitationsDigitalPage.
 */
export function PhysicalCatalogCard({
  product,
  liked,
  onToggleFavorite,
  onOpen,
}) {
  const displayPrice =
    product.priceLabel ||
    product.price ||
    (product.unitPrice != null
      ? `${String(product.unitPrice).replace(".", ",")} DT`
      : "1,5 DT");

  return (
    <article className="group flex w-full min-w-0 max-w-full flex-col">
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
          <div className="relative aspect-[299/409] w-full overflow-hidden rounded-[14px] bg-[#F7F2EC] transition-shadow duration-300 group-hover:shadow-[0_5px_30px_rgba(62,53,49,0.22)] lg:rounded-[20px]">
            <img
              src={product.img}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              draggable={false}
            />

            <div className="pointer-events-none absolute inset-0 z-10 hidden items-center justify-center bg-black/50 opacity-0 transition-opacity duration-300 group-hover:opacity-100 lg:flex">
              <span className="inline-flex items-center gap-2 font-glacial text-[18px] font-bold text-white">
                Découvrir le modèle
                <span aria-hidden>→</span>
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2 lg:mt-5">
            <h2 className="truncate font-lora text-[18px] font-normal leading-6 tracking-[-0.01em] text-[#332B29] sm:text-[20px] lg:text-[24px] lg:leading-[30px] xl:text-[26px] xl:leading-[32px]">
              {product.name}
            </h2>
            <span className="shrink-0 font-glacial text-[14px] font-bold leading-5 text-[#332B29] lg:text-[18px] lg:leading-[24px] xl:text-[20px]">
              {displayPrice}
            </span>
          </div>

          <p className="mt-1 break-words font-glacial text-[13px] font-normal leading-[18px] text-[#78716C] sm:text-[14px] lg:mt-1.5 lg:text-[15px] lg:leading-[21px] xl:text-[16px]">
            {product.desc || "Impression soignée · papier premium"}
          </p>
        </button>
      </div>
    </article>
  );
}
