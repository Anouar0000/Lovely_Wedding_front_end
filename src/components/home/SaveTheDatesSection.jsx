import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useHorizontalWheelScroll from "../../hooks/useHorizontalWheelScroll";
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
    image: a.screenRoaring20s,
    to: "/digital-invitation/roaring-20s",
    badge: { text: "Exclusive", variant: "light" },
    categories: ["Classique", "Minimaliste"],
  },
  {
    id: "std-outeya",
    title: "Outeya",
    desc: "Calligraphie arabe, henné & dorures",
    price: "49$",
    image: a.heroCoverSidi,
    to: "/digital-invitation/sidi-bousaid",
    badge: null,
    categories: ["Méditerranéen", "Classique"],
  },
  {
    id: "std-jasmin",
    title: "Jasmin",
    desc: "Éléments aquarelles qui font sentir le jasmin",
    price: "49$",
    image: a.heroCoverSakura,
    to: "/digital-invitation/sakura-koi",
    badge: { text: "Nouveau", variant: "accent" },
    categories: ["Floral"],
  },
  {
    id: "std-club-capri",
    title: "Club Capri",
    desc: "Vivre le côté French - Riviera",
    price: "49$",
    image: a.heroCoverCapri,
    to: "/digital-invitation/club-capri",
    badge: null,
    categories: ["Méditerranéen", "Minimaliste"],
  },
];

function DesktopStdPhone({ src, title }) {
  return (
    <div className="relative aspect-[139.52/298.96] w-[46.66%] rounded-[22px] border-[1.5px] border-[#33302C] bg-[#151311] p-[4px] shadow-[2px_4px_8px_rgba(0,0,0,0.45)] transition-transform duration-500 ease-out group-hover:scale-[1.03]">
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

/** Save The Dates — mobile scroll · desktop Figma Y:4979-5893 */
function SaveTheDatesSection() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const scrollerRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState("Tous");

  const THUMB_W = 93;
  const TRACK_W = 396;
  const [thumbLeft, setThumbLeft] = useState(0);

  const mobileItems = [
    {
      title: "Sidi Bou Said",
      image: a.std1,
      to: "/digital-invitation/sidi-bousaid",
      price: "À partir de 99 DT",
    },
    {
      title: "La Dolce Vita",
      image: a.std2,
      to: "/digital-invitation/dolce-vita",
      isNew: true,
      price: "À partir de 99 DT",
    },
  ];

  const updateProgress = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) {
      setThumbLeft(0);
      return;
    }
    const travel = TRACK_W - THUMB_W;
    setThumbLeft((el.scrollLeft / max) * travel);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    updateProgress();
    el.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      el.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [updateProgress]);

  useHorizontalWheelScroll(scrollerRef);

  const filteredDesktop =
    activeCategory === "Tous"
      ? DESKTOP_STD_CARDS
      : DESKTOP_STD_CARDS.filter((c) => c.categories.includes(activeCategory));

  return (
    <section
      id="save-the-dates"
      className="scroll-mt-24 bg-white px-0 pt-10 pb-[92px] lg:px-8 lg:py-24"
    >
      {/* ── MOBILE (< lg) — conservé intact ── */}
      <div className="mx-auto w-full max-w-[428px] lg:hidden">
        <div className="mx-auto flex w-[399px] max-w-[calc(100%-16px)] flex-col items-center gap-2.5 text-center">
          <h2 className="font-lora text-[30px] font-medium leading-[34px] text-lw-text">
            Save The Dates
          </h2>
          <p className="font-glacial text-[18px] font-normal leading-6 text-lw-muted">
            Une vidéo élégante pour
            <br />
            annoncer votre grand jour.
          </p>
        </div>

        <div
          ref={scrollerRef}
          className="mt-8 flex gap-[30px] overflow-x-auto hide-scrollbar px-4 pb-1"
        >
          {mobileItems.map((item) => (
            <article key={item.title} className="lw-product-card w-[280px] shrink-0 p-1">
              <button
                type="button"
                className="w-full text-left"
                onClick={() => navigate(item.to)}
              >
                <div className="relative h-[310px] w-[280px] shrink-0 overflow-hidden rounded-[5px]">
                  <img
                    src={item.image}
                    alt={item.title}
                    width={280}
                    height={310}
                    className="h-full w-full object-cover"
                  />
                  {item.isNew ? (
                    <span className="absolute right-0 top-0 flex h-[30px] w-[70px] items-center justify-center rounded-bl-[5px] bg-lw-sage font-glacial text-[11px] font-bold uppercase text-white">
                      NEW
                    </span>
                  ) : null}
                </div>
                <div className="mt-[10px] flex flex-col">
                  <h3 className="font-lora text-[18px] font-normal leading-[34px] tracking-[-1px] text-lw-text">
                    {item.title}
                  </h3>
                  <p className="mt-[2px] font-glacial text-[14px] font-normal leading-[18px] tracking-normal text-lw-muted">
                    Includes music, animations
                    <br />
                    &amp; guestbook
                  </p>
                  <p className="mt-[2px] font-glacial text-[14px] font-bold leading-5 text-lw-text">
                    {item.price}
                  </p>
                </div>
              </button>
            </article>
          ))}
        </div>

        <div
          className="relative mx-auto mt-[32px] h-px w-[396px] max-w-[calc(100%-32px)] bg-[#C4BBB3]"
          aria-hidden
        >
          <div
            className="absolute top-1/2 h-0.5 w-[93px] -translate-y-1/2 rounded-full bg-[#4B4242] transition-[left] duration-150 ease-out"
            style={{ left: `${thumbLeft}px` }}
          />
        </div>
      </div>

      {/* ── DESKTOP (lg+) — Figma Y:4979-5893 "LA COLLECTION / Save the Dates" ── */}
      <div className="mx-auto hidden w-full max-w-[1297px] lg:block">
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
                    className="lw-product-card-media relative flex aspect-[299/409] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#F7F2EC]"
                  >
                    <DesktopStdPhone src={c.image} title={c.title} />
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
