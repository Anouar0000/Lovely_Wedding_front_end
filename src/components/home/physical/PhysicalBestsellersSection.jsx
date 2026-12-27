import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFavorites } from "../../../context/FavoritesContext";
import FavoritesHeartIcon from "../../icons/FavoritesHeartIcon";
import { DottedLineBurgundy } from "../InvitationsWebSection";
import { homePhysicalAssets as a } from "../homePhysicalAssets";

const DESKTOP_CATEGORIES = ["Tous", "Classique", "Cire", "Rustique", "Outeya"];

const desktopProducts = [
  {
    id: "vellum-botanique",
    name: "Vellum Botanique",
    modelName: "Aimé",
    desc: "Calque givré & sceau nacré · FR / EN",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_1,
    category: "Cire",
    badge: { text: "Best-seller", variant: "light" },
    categories: ["Cire", "Classique"],
  },
  {
    id: "sauge-ficelle",
    name: "Sauge & Cordelette",
    modelName: "Rustique 3",
    desc: "Feuillage naturel & étiquette arabe",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_2,
    category: "Rustique",
    badge: { text: "Nouveau", variant: "accent" },
    categories: ["Rustique"],
  },
  {
    id: "ruban-ivoire",
    name: "Ruban Ivoire",
    modelName: "Versailles",
    desc: "Papier texturé & ruban satin ivoire",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_3,
    category: "Classique",
    badge: null,
    categories: ["Classique"],
  },
  {
    id: "sceau-floral",
    name: "Sceau Floral Doré",
    modelName: "Sacré cœur",
    desc: "Pochette calque & cachet bronze gravé",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_4,
    category: "Cire",
    badge: { text: "Best-seller", variant: "light" },
    categories: ["Cire"],
  },
  {
    id: "kholoud-dore",
    name: "Kholoud",
    modelName: "Arabesque 1",
    desc: "Calligraphie arabe & pompon argenté",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_5,
    category: "Outeya",
    badge: { text: "Exclusive", variant: "light" },
    categories: ["Outeya"],
  },
  {
    id: "perle-monogramme",
    name: "Perle Monogramme",
    modelName: "Aimé",
    desc: "Enveloppe ivoire calligraphiée & perle",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_6,
    category: "Classique",
    badge: null,
    categories: ["Classique"],
  },
  {
    id: "olivier-satin",
    name: "Olivier & Satin",
    modelName: "Versailles",
    desc: "Duo vert sauge & ruban satin blanc",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_7,
    category: "Rustique",
    badge: { text: "Best-seller", variant: "accent" },
    categories: ["Rustique", "Classique"],
  },
  {
    id: "arabesque-orient",
    name: "Arabesque Or",
    modelName: "Arabesque 1",
    desc: "Motifs traditionnels & pompon doré",
    price: "1,5 DT / u",
    unitPrice: 1.5,
    image: a.invV2_8,
    category: "Outeya",
    badge: null,
    categories: ["Outeya"],
  },
];

const openPhysicalProduct = (navigate, p) => {
  const targetName = p.modelName || p.name;
  navigate(`/invitation-model/${encodeURIComponent(targetName)}`, {
    state: {
      model: {
        name: targetName,
        price: Number(p.unitPrice) || 1.5,
        unitPrice: Number(p.unitPrice) || 1.5,
        image: p.image || p.img,
        modelImage: p.image || p.img,
        templateId: targetName,
      },
      productId: p.id,
      selectedCategory: p.category,
    },
  });
};

/** Invitations imprimées — mobile grille 2×2 · desktop Figma 1121:289 grille 4×2 + filtres */
function PhysicalBestsellersSection() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [activeCategory, setActiveCategory] = useState("Tous");

  const filteredDesktop =
    activeCategory === "Tous"
      ? desktopProducts
      : desktopProducts.filter((p) => p.categories.includes(activeCategory));

  return (
    <section className="relative overflow-hidden bg-white px-0 pb-6 pt-5 lg:overflow-x-clip lg:overflow-y-visible lg:px-12 lg:py-24 xl:px-[160px]">
      <DottedLineBurgundy showOnMobile />

      {/* ── MOBILE (< lg) — aligné avec InvitationsWebSection Digitale ── */}
      <div className="relative z-20 mx-auto w-full max-w-[428px] px-4 lg:hidden">
        <div className="mx-auto flex max-w-[320px] flex-col items-center text-center">
          <span className="font-glacial text-[16px] font-normal uppercase leading-7 tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="font-lora text-[26px] font-medium leading-[34px] text-[#383131]">
            Invitations imprimées
          </h2>
          <p className="mt-1.5 font-glacial text-[14px] font-normal leading-[18px] text-[#332B29]">
            Des créations personnalisées sur papier
            <br />
            d&apos;exception pour annoncer votre mariage.
          </p>
        </div>

        {/* Category Filter Pills (w-max + mx-auto so "Tous" is never clipped) */}
        <div className="mt-5 overflow-x-auto hide-scrollbar pb-1">
          <div
            className="mx-auto flex w-max items-center gap-1.5 px-1"
            role="tablist"
            aria-label="Filtrer les invitations imprimées par style"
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
                  className={`inline-flex h-[24px] shrink-0 items-center justify-center rounded-full px-3 font-glacial text-[11px] transition-colors ${
                    active
                      ? "bg-lw-primary font-bold text-white"
                      : "bg-[#F7F2EC] font-normal text-[#332B29]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-7">
          {filteredDesktop.slice(0, 4).map((c) => {
            const liked = isFavorite(c.id);
            return (
              <article key={c.id} className="group flex min-w-0 flex-col">
                <div className="relative w-full min-w-0">
                  {c.badge ? (
                    <span
                      className={`pointer-events-none absolute left-2.5 top-2.5 z-20 inline-flex h-[18px] items-center justify-center rounded-full px-2 font-glacial text-[9px] font-bold leading-none ${
                        c.badge.variant === "accent"
                          ? "bg-lw-primary text-white"
                          : "bg-white text-lw-primary"
                      }`}
                    >
                      {c.badge.text}
                    </span>
                  ) : null}

                  <button
                    type="button"
                    aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                    aria-pressed={liked}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite({
                        id: c.id,
                        title: c.name,
                        to: `/invitation-model/${encodeURIComponent(c.modelName)}`,
                        image: c.image,
                        productType: "print",
                      });
                    }}
                    className="absolute right-2.5 top-2.5 z-30 flex h-[28px] w-[28px] items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(75,66,66,0.08)] transition-transform active:scale-90"
                  >
                    <FavoritesHeartIcon width={13} height={12} filled={liked} />
                  </button>

                  <button
                    type="button"
                    className="w-full min-w-0 text-left"
                    onClick={() => openPhysicalProduct(navigate, c)}
                  >
                    <div className="relative aspect-[190/258] w-full overflow-hidden rounded-[20px] bg-[#F7F2EC]">
                      <img
                        src={c.image}
                        alt={c.name}
                        className="h-full w-full object-cover object-center"
                        draggable={false}
                      />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-1.5">
                      <h3 className="truncate font-lora text-[17px] font-normal leading-6 tracking-[-0.01em] text-[#332B29]">
                        {c.name}
                      </h3>
                      <span className="shrink-0 font-glacial text-[13px] font-bold leading-6 text-[#332B29]">
                        {c.price}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 font-glacial text-[12px] font-normal leading-[16px] text-[#78716C]">
                      {c.desc}
                    </p>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Shared Features Strip */}
        <div className="mt-6 flex justify-center">
          <div className="rounded-[20px] bg-[#F7F2EC] px-5 py-2 text-center font-glacial text-[12px] leading-[18px] text-[#332B29]">
            ✓ Papiers texturés premium · ✓ Cachets de cire &amp; rubans ·
            <br />✓ Maquette sur mesure incluse
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/invitations-physique")}
            className="inline-flex h-[42px] w-[218px] items-center justify-between rounded-full border-[1.5px] border-lw-primary bg-white px-6 font-glacial text-[14px] font-bold leading-none text-lw-primary transition-colors hover:bg-lw-primary hover:text-white"
          >
            <span>Voir tous les designs</span>
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>

      {/* ── DESKTOP (lg+) — Figma 1121:289 "LA COLLECTION / Invitations imprimées" ── */}
      <div className="relative z-20 mx-auto hidden w-full lg:block">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="font-glacial text-[24px] font-normal leading-[36px] tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="mt-1 font-lora text-[48px] font-medium leading-[58px] text-[#4B4242]">
            Invitations imprimées
          </h2>
          <p className="mt-3 font-glacial text-[22px] font-normal leading-[30px] text-[#78716C]">
            Des créations personnalisées sur papier d&apos;exception pour annoncer votre mariage.
          </p>
        </div>

        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          role="tablist"
          aria-label="Filtrer les invitations imprimées par style"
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

        <div className="relative z-10 mt-14 grid grid-cols-4 gap-x-[29px] gap-y-[56px]">
          {filteredDesktop.map((c) => {
            const liked = isFavorite(c.id);
            return (
              <article key={c.id} className="group flex min-w-0 flex-col">
                <div className="relative w-full">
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

                  <button
                    type="button"
                    aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                    aria-pressed={liked}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite({
                        id: c.id,
                        title: c.name,
                        to: `/invitation-model/${encodeURIComponent(c.modelName)}`,
                        image: c.image,
                        productType: "print",
                      });
                    }}
                    className="absolute right-5 top-5 z-30 flex h-[40px] w-[40px] items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(75,66,66,0.08)] transition-transform duration-200 hover:scale-105 active:scale-95"
                  >
                    <FavoritesHeartIcon width={18} height={16} filled={liked} />
                  </button>

                  <button
                    type="button"
                    onClick={() => openPhysicalProduct(navigate, c)}
                    className="w-full text-left"
                  >
                    <div className="relative aspect-[299/409] w-full overflow-hidden rounded-[20px] bg-[#F7F2EC] transition-shadow duration-300 group-hover:shadow-[0_5px_30px_rgba(62,53,49,0.22)]">
                      <img
                        src={c.image}
                        alt={c.name}
                        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        draggable={false}
                      />
                      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/55 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <span className="inline-flex items-center gap-2 font-glacial text-[20px] font-bold text-white">
                          Personnaliser →
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex items-baseline justify-between gap-2">
                      <h3 className="font-lora text-[24px] font-normal leading-[30px] tracking-[-0.01em] text-[#4B4242] xl:text-[26px] xl:leading-[32px]">
                        {c.name}
                      </h3>
                      <span className="shrink-0 font-glacial text-[18px] font-bold leading-[24px] text-[#4B4242] xl:text-[20px]">
                        {c.price}
                      </span>
                    </div>

                    <p className="mt-2 font-glacial text-[16px] font-normal leading-[22px] text-[#78716C] xl:text-[18px] xl:leading-[24px]">
                      {c.desc}
                    </p>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-14 flex justify-center">
          <div className="inline-flex h-[34px] items-center justify-center rounded-full bg-[#F7F2EC] px-7 font-glacial text-[12px] text-[#6E625C]">
            ✓ Papiers texturés premium &nbsp;·&nbsp; ✓ Cachets de cire &amp; rubans &nbsp;·&nbsp; ✓ Maquette sur mesure incluse
          </div>
        </div>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/invitations-physique")}
            className="inline-flex h-[56px] min-w-[285px] items-center justify-center gap-3 rounded-full border-[1.5px] border-lw-primary bg-white px-6 font-glacial text-[20px] font-bold text-lw-primary transition-colors duration-200 hover:bg-lw-primary hover:text-white"
          >
            Voir tous les designs
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </section>
  );
}

export default PhysicalBestsellersSection;
