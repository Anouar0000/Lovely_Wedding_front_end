import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFavorites } from "../../../context/FavoritesContext";
import FavoritesHeartIcon from "../../icons/FavoritesHeartIcon";
import { homePhysicalAssets as a } from "../homePhysicalAssets";

const DRAGEES_CATEGORIES = ["Tous", "Pyramides", "Tulle & Perles", "Champêtre"];

const DESKTOP_DRAGEES = [
  {
    id: "dragee-pyramide-mauve",
    title: "Pyramide Mauve",
    desc: "Boîte florale & ruban satin parme",
    price: "À partir de 99 DT",
    image: a.drageeV2_1,
    badge: { text: "Best-seller", variant: "light" },
    categories: ["Pyramides"],
  },
  {
    id: "dragee-tulle-perles",
    title: "Tulle & Perles",
    desc: "Tulle perlé, cœur doré & étiquette prénom",
    price: "À partir de 99 DT",
    image: a.drageeV2_2,
    badge: { text: "Nouveau", variant: "accent" },
    categories: ["Tulle & Perles"],
  },
  {
    id: "dragee-pyramide-marine",
    title: "Pyramide Marine",
    desc: "Fleurs bleues, ruban marine & date dorée",
    price: "À partir de 99 DT",
    image: a.drageeV2_3,
    badge: null,
    categories: ["Pyramides"],
  },
  {
    id: "dragee-fleurs-sechees",
    title: "Fleurs Séchées",
    desc: "Tulle blanc, gypsophile & ruban satin",
    price: "À partir de 99 DT",
    image: a.drageeV2_4,
    badge: { text: "Best-seller", variant: "light" },
    categories: ["Tulle & Perles", "Champêtre"],
  },
];

/** Dragées — mobile 2×2 + filtres (aligné avec SaveTheDatesSection) · desktop Figma 1121:289 */
function PhysicalDrageesSection() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [activeCategory, setActiveCategory] = useState("Tous");

  const filteredDesktop =
    activeCategory === "Tous"
      ? DESKTOP_DRAGEES
      : DESKTOP_DRAGEES.filter((item) => item.categories.includes(activeCategory));

  return (
    <section
      id="dragees"
      className="scroll-mt-24 bg-white px-4 py-5 lg:px-12 lg:py-24 xl:px-[160px]"
    >
      {/* ── MOBILE (< lg) — aligné avec SaveTheDatesSection Digitale ── */}
      <div className="mx-auto w-full max-w-[428px] lg:hidden">
        <div className="mx-auto flex max-w-[320px] flex-col items-center text-center">
          <span className="font-glacial text-[16px] font-normal uppercase leading-7 tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="font-lora text-[26px] font-medium leading-[34px] text-[#383131]">
            Dragées
          </h2>
          <p className="mt-1.5 font-glacial text-[14px] font-normal leading-[18px] text-[#332B29]">
            Des créations personnalisées pour
            <br />
            accompagner votre grand jour.
          </p>
        </div>

        <div className="mt-5 overflow-x-auto hide-scrollbar pb-1">
          <div
            className="mx-auto flex w-max items-center gap-1.5 px-1"
            role="tablist"
            aria-label="Filtrer les dragées par thème"
          >
            {DRAGEES_CATEGORIES.map((category) => {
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
          {filteredDesktop.map((c) => {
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
                        title: c.title,
                        to: "/invitations-physique",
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
                    onClick={() => navigate("/invitations-physique")}
                  >
                    <div className="relative aspect-[190/258] w-full overflow-hidden rounded-[20px] bg-[#F7F2EC]">
                      <img
                        src={c.image}
                        alt={c.title}
                        className="h-full w-full object-cover"
                        draggable={false}
                      />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-1.5">
                      <h3 className="truncate font-lora text-[17px] font-normal leading-6 tracking-[-0.01em] text-[#332B29]">
                        {c.title}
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

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/invitations-physique")}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-full bg-lw-primary px-6 font-glacial text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(168,125,115,0.28)] transition-colors hover:bg-lw-primaryHover"
          >
            Découvrir la collection →
          </button>
        </div>
      </div>

      {/* ── DESKTOP (lg+) — Figma 1121:289 "LA COLLECTION / Dragées" ── */}
      <div className="mx-auto hidden w-full lg:block">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="font-glacial text-[24px] font-normal leading-[36px] tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="mt-1 font-lora text-[48px] font-medium leading-[58px] text-[#4B4242]">
            Dragées
          </h2>
          <p className="mt-3 font-glacial text-[22px] font-normal leading-[30px] text-[#78716C]">
            Des créations personnalisées pour accompagner votre grand jour.
          </p>
        </div>

        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          role="tablist"
          aria-label="Filtrer les dragées par thème"
        >
          {DRAGEES_CATEGORIES.map((category) => {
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

        <div className="mt-14 grid grid-cols-4 gap-x-[29px]">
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
                        title: c.title,
                        to: "/invitations-physique",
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
                    onClick={() => navigate("/invitations-physique")}
                    className="lw-product-card-media relative block aspect-[299/409] w-full overflow-hidden rounded-[20px] bg-[#F7F2EC]"
                  >
                    <img
                      src={c.image}
                      alt={c.title}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      draggable={false}
                    />
                  </button>
                </div>

                <div className="mt-5 flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate("/invitations-physique")}
                    className="text-left font-lora text-[24px] font-normal leading-[32px] text-[#332B29] transition-colors group-hover:text-lw-primary"
                  >
                    {c.title}
                  </button>
                  <span className="shrink-0 font-glacial text-[16px] font-bold leading-[24px] text-[#332B29]">
                    {c.price}
                  </span>
                </div>
                <p className="mt-1 font-glacial text-[16px] font-normal leading-[22px] text-[#78716C]">
                  {c.desc}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-14 flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/invitations-physique")}
            className="inline-flex h-[56px] min-w-[285px] items-center justify-center gap-[10px] rounded-full bg-lw-primary pl-6 pr-5 font-glacial text-[20px] font-bold leading-[24px] text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347]"
          >
            Découvrir la collection →
          </button>
        </div>
      </div>
    </section>
  );
}

export default PhysicalDrageesSection;
