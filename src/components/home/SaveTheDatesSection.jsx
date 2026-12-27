import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { useFavorites } from "../../context/FavoritesContext";
import FavoritesHeartIcon from "../icons/FavoritesHeartIcon";
import { homeDigitalAssets as a } from "./homeDigitalAssets";

const STD_CATEGORIES = ["Tous", "Méditerranéen", "Classique", "Floral", "Minimaliste"];

const DESKTOP_STD_CARDS = [
  {
    id: "std-roaring-20s",
    title: "Roaring 20’s",
    desc: "Vibe des années 20 et fête Gatsby",
    price: "49$",
    image: a.stdCard1,
    to: "/digital-invitation/roaring-20s",
    badge: null,
    categories: ["Classique", "Minimaliste"],
  },
  {
    id: "std-outeya",
    title: "Outeya",
    desc: "Calligraphie arabe, henné & dorures",
    price: "49$",
    image: a.stdCard2,
    to: "/digital-invitation/sidi-bousaid",
    badge: null,
    categories: ["Méditerranéen", "Classique"],
  },
  {
    id: "std-jasmin",
    title: "Jasmin",
    desc: "Éléments aquarelles qui font sentir le jasmin",
    price: "49$",
    image: a.stdCard3,
    to: "/digital-invitation/sakura-koi",
    badge: null,
    categories: ["Floral"],
  },
  {
    id: "std-club-capri",
    title: "Club Capri",
    desc: "Vivre le côté French - Riviera",
    price: "49$",
    image: a.stdCard4,
    to: "/digital-invitation/club-capri",
    badge: null,
    categories: ["Méditerranéen", "Minimaliste"],
  },
];

/** Save The Dates — mobile 2×2 + filtres (Figma 2239:775..823) · desktop Y:4979-5893 */
function SaveTheDatesSection() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [activeCategory, setActiveCategory] = useState("Tous");

  const filteredDesktop =
    activeCategory === "Tous"
      ? DESKTOP_STD_CARDS
      : DESKTOP_STD_CARDS.filter((c) => c.categories.includes(activeCategory));

  return (
    <section
      id="save-the-dates"
      className="scroll-mt-24 bg-white px-4 py-5 lg:px-12 lg:py-24 xl:px-[160px]"
    >
      {/* ── MOBILE (< lg) — Figma 2239:775..823 ── */}
      <div className="mx-auto w-full max-w-[428px] lg:hidden">
        <div className="mx-auto flex max-w-[320px] flex-col items-center text-center">
          <span className="font-glacial text-[16px] font-normal uppercase leading-7 tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="font-lora text-[26px] font-medium leading-[34px] text-[#383131]">
            Save the Date
          </h2>
          <p className="mt-1.5 font-glacial text-[14px] font-normal leading-[18px] text-[#332B29]">
            Une vidéo élégante pour annoncer
            <br />
            votre grand jour.
          </p>
        </div>

        <div className="mt-5 overflow-x-auto hide-scrollbar pb-1">
          <div
            className="mx-auto flex w-max items-center gap-1.5 px-1"
            role="tablist"
            aria-label="Filtrer les Save the Dates par thème"
          >
            {STD_CATEGORIES.map((category) => {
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
                    className="absolute right-2.5 top-2.5 z-30 flex h-[28px] w-[28px] items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(75,66,66,0.08)] transition-transform active:scale-90"
                  >
                    <FavoritesHeartIcon width={13} height={12} filled={liked} />
                  </button>

                  <button
                    type="button"
                    className="w-full min-w-0 text-left"
                    onClick={() => navigate(c.to)}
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
                      <span className="shrink-0 font-glacial text-[15px] font-bold leading-6 text-[#332B29]">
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
            onClick={() => navigate("/invitations-digital")}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-full bg-lw-primary px-6 font-glacial text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(168,125,115,0.28)] transition-colors hover:bg-lw-primaryHover"
          >
            <span>Découvrir la collection</span>
            <FiArrowRight aria-hidden className="size-[18px] shrink-0" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* ── DESKTOP (lg+) — Figma Y:4979-5893 "LA COLLECTION / Save the Dates" ── */}
      <div className="mx-auto hidden w-full lg:block">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="font-glacial text-[24px] font-normal leading-[36px] tracking-[0.04em] text-lw-primary">
            LA COLLECTION
          </span>
          <h2 className="mt-1 font-lora text-[48px] font-medium leading-[58px] text-[#4B4242]">
            Save the Dates
          </h2>
          <p className="mt-3 font-glacial text-[22px] font-normal leading-[30px] text-[#78716C]">
            Une vidéo élégante pour annoncer votre grand jour.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          role="tablist"
          aria-label="Filtrer les Save the Dates par thème"
        >
          {STD_CATEGORIES.map((category) => {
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

        {/* 4 Card Grid */}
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
                        to: c.to,
                        image: c.image,
                        productType: "digital",
                      });
                    }}
                    className="absolute right-5 top-5 z-30 flex h-[40px] w-[40px] items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(75,66,66,0.08)] transition-transform duration-200 hover:scale-105 active:scale-95"
                  >
                    <FavoritesHeartIcon width={18} height={16} filled={liked} />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(c.to)}
                    className="lw-product-card-media relative block aspect-[299/409] w-full overflow-hidden rounded-[20px]"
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
                    onClick={() => navigate(c.to)}
                    className="text-left font-lora text-[24px] font-normal leading-[32px] text-[#332B29] transition-colors group-hover:text-lw-primary"
                  >
                    {c.title}
                  </button>
                  <span className="shrink-0 font-lora text-[22px] font-normal leading-[28px] text-[#332B29]">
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
            onClick={() => navigate("/invitations-digital")}
            className="inline-flex h-[56px] w-[285px] items-center justify-center gap-2 rounded-full bg-lw-primary px-6 font-glacial text-[18px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(161,9,43,0.45)] transition hover:bg-lw-primaryHover"
          >
            Voir toute la collection →
          </button>
        </div>
      </div>
    </section>
  );
}

export default SaveTheDatesSection;
