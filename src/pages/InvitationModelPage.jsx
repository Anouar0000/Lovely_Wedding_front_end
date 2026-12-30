import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  FiCheck,
  FiChevronDown,
  FiClock,
  FiLayers,
  FiShield,
  FiX,
} from "react-icons/fi";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import ReviewsSection from "../components/home/ReviewsSection";
import WriteReviewModal from "../components/catalog/WriteReviewModal";
import FavoritesHeartIcon from "../components/icons/FavoritesHeartIcon";
import {
  PHYSICAL_CATALOG_PRODUCTS,
  PhysicalCatalogCard,
} from "../components/physical/PhysicalCatalogCard";
import {
  PERSONALIZE_CARD_BACK,
  PERSONALIZE_CARD_FRONT,
} from "../components/home/homePhysicalAssets";
import { useFavorites } from "../context/FavoritesContext";
import { isFirebaseConfigured } from "../lib/firebase";
import {
  createProductReview,
  DEFAULT_PRODUCT_REVIEWS,
  ensureDefaultProductReviews,
  listProductReviews,
} from "../services/productReviews";

const FIGMA = "/assets/home-physical/figma";

const UNIT_PRICE = 1.5;

const QUANTITY_OPTIONS = [100, 120, 150, 170, 200, 220, 250, 270];

const FORMAT_OPTIONS = [
  "Page plié (15 x 21 cm)",
  "Page plié (9,5 x 21 cm)",
  "Page simple (10 x 15 cm)",
  "Carré (14 x 14 cm)",
];

const MOTIF_OPTIONS = ["Bagues Or", "Bagues Doré", "Fleurs Blanches", "Motif Classique"];

const TRUST_HIGHLIGHTS = [
  {
    icon: FiClock,
    title: "Impression 7–14j",
    subLines: ["Façonnage artisanal", "en atelier"],
  },
  {
    icon: FiLayers,
    title: "Papier premium",
    subLines: ["300g texturé", "& enveloppes"],
  },
  {
    icon: FiShield,
    title: "Aperçu validé",
    subLines: ["Contrôle qualité", "avant impression"],
  },
];

const CATALOG_BY_NAME = Object.fromEntries(
  PHYSICAL_CATALOG_PRODUCTS.map((p) => [
    p.name,
    {
      id: p.id,
      img: p.img,
      category: p.category,
      unitPrice: p.unitPrice,
      desc: p.desc,
    },
  ]).concat([
    [
      "Passeport rosé",
      {
        id: "passeport-rose",
        img: `${FIGMA}/catalog-2.png`,
        category: "Rustique",
        unitPrice: 1.5,
        desc: "Format passeport original · teintes poudrées",
      },
    ],
  ])
);

function GoldStarsRow() {
  return (
    <span className="inline-flex items-center gap-0.5 text-[#D4A43C]" aria-hidden>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 16 16" className="h-[14px] w-[14px] fill-current">
          <path d="M8 1.2l2.06 4.18 4.61.67-3.34 3.25.79 4.6L8 11.73l-4.12 2.17.79-4.6L1.33 6.05l4.61-.67L8 1.2z" />
        </svg>
      ))}
    </span>
  );
}

function formatDt(value) {
  if (value == null) return "";
  const formatted = value % 1 === 0 ? String(value) : value.toFixed(1).replace(".", ",");
  return `${formatted} DT`;
}

/** Product overview physique — aligné sur DigitalProductDetailPage (Figma Product overview 2282:440) */
function InvitationModelPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { modelName: routeName } = useParams();
  const { isFavorite, toggleFavorite } = useFavorites();

  const resolvedName = location.state?.model?.name || decodeURIComponent(routeName || "");
  const catalogHit = CATALOG_BY_NAME[resolvedName];

  const model = useMemo(
    () =>
      location.state?.model ||
      (resolvedName
        ? {
            name: resolvedName,
            price: Number(catalogHit?.unitPrice) || UNIT_PRICE,
            image: catalogHit?.img || `${FIGMA}/catalog-4.png`,
            templateId: resolvedName,
          }
        : null),
    [location.state?.model, resolvedName, catalogHit]
  );

  const selectedCategory =
    location.state?.selectedCategory || catalogHit?.category || "Rustique";
  const catalogProductId =
    location.state?.productId || catalogHit?.id || model?.slug || resolvedName;

  const [qty, setQty] = useState(100);
  const [format, setFormat] = useState(FORMAT_OPTIONS[0]);
  const [motif, setMotif] = useState(MOTIF_OPTIONS[0]);
  const [popup, setPopup] = useState(null);
  const [openAcc, setOpenAcc] = useState(-1);
  const [heroSlide, setHeroSlide] = useState(0);
  const [reviews, setReviews] = useState(DEFAULT_PRODUCT_REVIEWS);
  const [reviewOpen, setReviewOpen] = useState(false);

  const popupRef = useRef(null);
  const reviewsRef = useRef(null);

  useEffect(() => {
    setHeroSlide(0);
  }, [resolvedName]);

  useEffect(() => {
    let active = true;
    const loadReviews = async () => {
      if (!isFirebaseConfigured) {
        if (active) setReviews(DEFAULT_PRODUCT_REVIEWS);
        return;
      }
      try {
        const items = await ensureDefaultProductReviews();
        if (active) setReviews(items.length ? items : await listProductReviews());
      } catch {
        if (active) setReviews(DEFAULT_PRODUCT_REVIEWS);
      }
    };
    loadReviews();
    return () => {
      active = false;
    };
  }, []);

  const unitPrice = Number(model?.price) || UNIT_PRICE;
  const imageSrc = useMemo(() => {
    if (!model) return `${FIGMA}/catalog-4.png`;
    return model.image || catalogHit?.img || `${FIGMA}/catalog-4.png`;
  }, [model, catalogHit]);

  const heroSlides = useMemo(
    () => [
      { label: "Modèle", src: imageSrc, isFullPhoto: true },
      { label: "Recto", src: model?.modelImage || PERSONALIZE_CARD_FRONT, isFullPhoto: false },
      { label: "Verso", src: model?.modelImagep2 || PERSONALIZE_CARD_BACK, isFullPhoto: false },
    ],
    [imageSrc, model?.modelImage, model?.modelImagep2]
  );

  const activeSlide = heroSlides[heroSlide] || heroSlides[0];
  const total = qty ? qty * unitPrice : null;
  const isFormValid = Boolean(qty && format && motif);
  const liked = isFavorite(catalogProductId);

  const description =
    model?.description ||
    catalogHit?.desc ||
    "Un faire-part de mariage imprimé sur papier texturé haute qualité, façonné avec soin dans notre atelier avec enveloppes assorties.";

  const recommendations = useMemo(
    () => PHYSICAL_CATALOG_PRODUCTS.filter((p) => p.name !== model?.name).slice(0, 4),
    [model?.name]
  );

  const accordions = useMemo(
    () => [
      {
        title: `Ce qui est inclus dans ${model?.name || "ce modèle"}`,
        body: "Invitation imprimée sur papier premium 300g, enveloppe assortie, mise en page personnalisée par notre atelier et finitions selon le motif choisi.",
      },
      {
        title: "Comment se passe la personnalisation ?",
        body: "Choisissez votre quantité, format et motif, puis personnalisez directement vos textes dans notre studio avant validation finale avec notre équipe.",
      },
      {
        title: "Délais de livraison & contrôle qualité",
        body: "Impression et façonnage artisanal sous 7 à 14 jours ouvrés après validation de votre bon à tirer. Livraison partout en Tunisie.",
      },
    ],
    [model?.name]
  );

  const closePopup = () => setPopup(null);

  useEffect(() => {
    if (!popup) return undefined;
    const onDown = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) closePopup();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [popup]);

  const openProduct = (p) => {
    navigate(`/invitation-model/${encodeURIComponent(p.name)}`, {
      state: {
        model: {
          name: p.name,
          price: Number(p.unitPrice) || UNIT_PRICE,
          unitPrice: Number(p.unitPrice) || UNIT_PRICE,
          image: p.img,
          templateId: p.name,
        },
        productId: p.id,
        selectedCategory: p.category,
      },
    });
  };

  const handlePersonalize = () => {
    if (!isFormValid || !model) return;
    const productId = catalogProductId || model.templateId || model.name;
    if (!productId) return;
    navigate("/personalize", {
      state: {
        model: {
          ...model,
          price: unitPrice,
          unitPrice,
          templateId: model.templateId || "m1",
          image: PERSONALIZE_CARD_FRONT,
          modelImage: PERSONALIZE_CARD_FRONT,
          modelImagep2: PERSONALIZE_CARD_BACK,
        },
        productId,
        format,
        motif,
        selectedCategory,
        [`qt${qty}`]: qty,
      },
    });
  };

  if (!model) {
    return (
      <div className="flex min-h-screen flex-col bg-white font-glacial text-lw-text">
        <SiteHeader />
        <p className="flex-1 p-10 text-center text-lw-muted">Aucun modèle sélectionné.</p>
        <DigitalHomeFooter />
      </div>
    );
  }

  const configRows = [
    {
      key: "Quantité",
      label: "Quantité",
      value: `${qty} invitations`,
      sub: `${String(unitPrice).replace(".", ",")} DT / unité`,
      rightLabel: formatDt(total),
    },
    {
      key: "Format",
      label: "Format",
      value: format,
      sub: "Papier premium 300g & enveloppe assortie",
      rightLabel: "Modifier",
    },
    {
      key: "Motif",
      label: "Finition & Motif",
      value: motif,
      sub: "Détails façonnés en atelier",
      rightLabel: "Modifier",
    },
  ];

  return (
    <>
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-white pb-[max(96px,calc(72px+env(safe-area-inset-bottom,0px)))] font-glacial text-lw-text lg:pb-0">
        <SiteHeader />

        {/* Top Cream Product Overview Section — matching DigitalProductDetailPage */}
        <section className="bg-[#F7F2EC] px-4 pb-12 pt-5 md:px-6 lg:px-12 lg:pb-20 lg:pt-8 xl:px-[160px]">
          <div className="mx-auto w-full max-w-[428px] md:max-w-3xl lg:max-w-none">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-[18px] text-[#4B4242]">
              <Link to="/imprimee" className="transition-colors hover:text-lw-primary">
                Accueil
              </Link>
              <span aria-hidden>›</span>
              <Link to="/invitations-physique" className="transition-colors hover:text-lw-primary">
                Invitations Physique
              </Link>
              <span aria-hidden>›</span>
              <Link
                to="/invitations-physique"
                state={{ filter: selectedCategory }}
                className="transition-colors hover:text-lw-primary"
              >
                {selectedCategory}
              </Link>
              <span aria-hidden>›</span>
              <span className="font-bold text-[#4B4242]">{model.name}</span>
            </nav>

            {/* 2-Column Overview Grid (matching 526px gallery + details) */}
            <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,526px)_minmax(0,1fr)] lg:items-start lg:gap-12 xl:gap-[71px]">
              {/* Left Gallery Column: #EDE3DC stage + thumbnails */}
              <div>
                <div className="relative flex aspect-[526/673] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#EDE3DC]">
                  {/* Top-right Favorite button */}
                  <button
                    type="button"
                    aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                    aria-pressed={liked}
                    onClick={() =>
                      toggleFavorite({
                        id: catalogProductId,
                        title: model.name,
                        to: `/invitation-model/${encodeURIComponent(model.name)}`,
                        image: imageSrc,
                        productType: "print",
                      })
                    }
                    className="absolute right-4 top-4 z-20 flex h-[38px] w-[38px] items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 hover:scale-105 active:scale-95 lg:right-5 lg:top-5"
                  >
                    <FavoritesHeartIcon width={16} height={14} filled={liked} />
                  </button>

                  {activeSlide.isFullPhoto ? (
                    <img
                      src={activeSlide.src}
                      alt={model.name}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center p-8 lg:p-12">
                      <img
                        src={activeSlide.src}
                        alt={`${model.name} — ${activeSlide.label}`}
                        className="max-h-full max-w-full rounded-[6px] object-contain shadow-[0_24px_48px_-14px_rgba(51,43,41,0.32)]"
                        draggable={false}
                      />
                    </div>
                  )}
                </div>

                {/* Horizontal Thumbnail Strip Below Stage */}
                <div
                  className="mt-6 flex items-center justify-center gap-3"
                  role="tablist"
                  aria-label="Aperçus du modèle"
                >
                  {heroSlides.map((slide, i) => {
                    const active = heroSlide === i;
                    return (
                      <button
                        key={slide.label}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={slide.label}
                        onClick={() => setHeroSlide(i)}
                        className="group relative shrink-0 pb-2 focus-visible:outline-none"
                      >
                        <span
                          className={`block h-[74px] w-[54px] overflow-hidden rounded-[8px] bg-white transition-all sm:h-[88px] sm:w-[68px] sm:rounded-[10px] ${
                            active
                              ? "border-[1.5px] border-lw-primary shadow-[0_4px_14px_rgba(161,9,43,0.18)]"
                              : "border border-[#D8CEC4] opacity-85 group-hover:border-[#B5A8A0] group-hover:opacity-100"
                          }`}
                        >
                          <img
                            src={slide.src}
                            alt=""
                            draggable={false}
                            className="h-full w-full object-cover"
                          />
                        </span>
                        {active ? (
                          <span className="pointer-events-none absolute bottom-0 left-1/2 flex h-[17px] min-w-[48px] -translate-x-1/2 items-center justify-center whitespace-nowrap rounded-full bg-lw-primary px-2 font-glacial text-[11px] font-normal leading-none text-white sm:min-w-[56px] sm:px-2.5 sm:text-[12px]">
                            {slide.label}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Details Column */}
              <div className="mt-8 lg:mt-0">
                <h1 className="font-lora text-[34px] font-normal leading-tight text-[#3A2E2A] lg:text-[38px]">
                  {model.name}
                </h1>

                <div className="mt-2 flex items-center gap-2.5">
                  <span className="font-lora text-[20px] font-normal leading-none text-[#332B29]">
                    4.7
                  </span>
                  <GoldStarsRow />
                  <button
                    type="button"
                    onClick={() =>
                      reviewsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                    className="font-lora text-[18px] font-medium leading-none text-lw-primary underline underline-offset-2 transition-opacity hover:opacity-80"
                  >
                    {reviews.length} Avis
                  </button>
                </div>

                <p className="mt-4 max-w-[490px] font-glacial text-[16px] font-normal leading-[24px] text-[#78716C]">
                  {description}
                </p>

                {/* Configuration Selector Cards (Quantité · Format · Motif) */}
                <div className="mt-7">
                  <p className="font-glacial text-[16px] font-bold uppercase tracking-normal text-[#332B29]">
                    CONFIGURER VOTRE IMPRESSION
                  </p>

                  <div className="mt-3 flex flex-col gap-[11px]">
                    {configRows.map((row) => (
                      <button
                        key={row.key}
                        type="button"
                        onClick={() => setPopup(row.key)}
                        className="group flex min-h-[76px] w-full items-center justify-between gap-4 rounded-[20px] border border-[#B5A8A0] bg-white/60 px-5 py-3.5 text-left transition-all duration-200 hover:border-lw-primary hover:bg-white hover:shadow-[0_4px_18px_rgba(62,53,49,0.08)]"
                      >
                        <span className="min-w-0">
                          <span className="block font-glacial text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#8A7E78]">
                            {row.label}
                          </span>
                          <span className="mt-0.5 block truncate font-lora text-[17px] font-medium leading-tight text-[#3A2E2A]">
                            {row.value}
                          </span>
                          <span className="mt-0.5 block font-glacial text-[13px] leading-[18px] text-[#766B65]">
                            {row.sub}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          <span className="font-lora text-[16px] font-medium text-[#3A2E2A] group-hover:text-lw-primary">
                            {row.rightLabel}
                          </span>
                          <FiChevronDown
                            className="size-4 shrink-0 text-[#766B65] transition-colors group-hover:text-lw-primary"
                            aria-hidden
                          />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary Crimson Pill CTA (desktop) */}
                <button
                  type="button"
                  disabled={!isFormValid}
                  onClick={handlePersonalize}
                  className="mt-7 hidden h-[48px] w-full items-center justify-center rounded-full bg-lw-primary px-6 font-glacial text-[16px] font-bold text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_20px_rgba(168,125,115,0.28)] disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
                >
                  {`Personnaliser Ce Modèle - ${formatDt(total)}`}
                </button>

                {/* 3 Trust Highlights (white circle behind crimson icon, matching DigitalProductDetailPage) */}
                <div className="mt-7 grid grid-cols-3 gap-3 pb-6 text-center">
                  {TRUST_HIGHLIGHTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex flex-col items-center">
                        <span className="flex size-[34px] items-center justify-center rounded-full bg-white text-lw-primary shadow-[0_2px_8px_rgba(62,53,49,0.06)]">
                          <Icon size={17} strokeWidth={1.6} aria-hidden />
                        </span>
                        <p className="mt-2 font-glacial text-[13px] font-bold leading-tight text-[#3A2E2A]">
                          {item.title}
                        </p>
                        <p className="mt-1 font-glacial text-[13px] leading-[17px] tracking-[0.02em] text-[#766B65]">
                          {item.subLines[0]}
                          <br />
                          {item.subLines[1]}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Accordions (Lora 14px + crimson plus, matching DigitalProductDetailPage) */}
                <div className="mt-2 border-t border-[#D8CEC4]">
                  {accordions.map((item, i) => {
                    const open = openAcc === i;
                    return (
                      <div key={item.title} className="border-b border-[#D8CEC4]">
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-4 py-3.5 text-left font-lora text-[14px] font-normal leading-5 text-[#3A2E2A] transition-colors hover:text-lw-primary"
                          aria-expanded={open}
                          onClick={() => setOpenAcc(open ? -1 : i)}
                        >
                          <span>{item.title}</span>
                          <span
                            className="flex size-5 shrink-0 items-center justify-center font-glacial text-[19px] font-normal leading-none text-lw-primary"
                            aria-hidden
                          >
                            {open ? "−" : "+"}
                          </span>
                        </button>
                        {open ? (
                          <p className="pb-4 font-glacial text-[14px] leading-6 text-[#6E625C]">
                            {item.body}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Reviews Band — même design Témoignages / Lettres d'amour que la page d'accueil */}
        <ReviewsSection
          sectionRef={reviewsRef}
          sectionId="avis"
          customReviews={reviews}
          ctaLabel="Écrire un avis"
          onCtaClick={() => setReviewOpen(true)}
        />

        {/* Other Recommendations — 4-Column Grid matching DigitalProductDetailPage */}
        <section className="bg-white px-4 pb-14 pt-12 md:px-6 lg:px-12 lg:pb-24 lg:pt-16 xl:px-[160px]">
          <div className="mx-auto w-full max-w-[428px] md:max-w-3xl lg:max-w-none">
            <h2 className="text-center font-lora text-[26px] font-medium leading-9 text-[#332B29] lg:text-[36px]">
              Autres créations qui pourraient vous plaire
            </h2>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:mt-12 lg:grid-cols-4 lg:gap-x-[29px] lg:gap-y-12">
              {recommendations.map((p) => (
                <PhysicalCatalogCard
                  key={p.id}
                  product={p}
                  liked={isFavorite(p.id)}
                  onToggleFavorite={(item) =>
                    toggleFavorite({
                      id: item.id,
                      title: item.name,
                      to: `/invitation-model/${encodeURIComponent(item.name)}`,
                      image: item.img,
                      productType: "print",
                    })
                  }
                  onOpen={openProduct}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Option Selector Modal */}
        {popup ? (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#332B29]/45 backdrop-blur-[2px] sm:items-center sm:p-4"
            role="presentation"
            onClick={closePopup}
          >
            <div
              ref={popupRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="popup-title"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] w-full max-w-[440px] overflow-hidden rounded-t-[24px] bg-white shadow-[0_16px_48px_rgba(51,43,41,0.22)] sm:rounded-[24px]"
            >
              <div className="flex items-center justify-between border-b border-[#EAE0D5] px-6 py-4">
                <h2
                  id="popup-title"
                  className="font-lora text-[20px] font-medium leading-7 text-[#332B29]"
                >
                  {popup}
                </h2>
                <button
                  type="button"
                  onClick={closePopup}
                  aria-label="Fermer"
                  className="flex size-8 items-center justify-center rounded-full text-[#766B65] transition-colors hover:bg-[#F7F2EC] hover:text-[#332B29]"
                >
                  <FiX className="size-5" strokeWidth={1.6} />
                </button>
              </div>
              <div className="max-h-[65vh] space-y-2 overflow-y-auto px-5 py-4">
                {popup === "Quantité" &&
                  QUANTITY_OPTIONS.map((option) => {
                    const lineTotal = option * unitPrice;
                    const active = qty === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        className={`flex w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-left transition-all ${
                          active
                            ? "border-lw-primary bg-[#FCF6F7] text-[#332B29]"
                            : "border-[#E8DDD3] bg-white text-[#332B29] hover:border-[#C4A69C] hover:bg-[#FAF7F4]"
                        }`}
                        onClick={() => {
                          setQty(option);
                          closePopup();
                        }}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={`flex size-5 items-center justify-center rounded-full border ${
                              active
                                ? "border-lw-primary bg-lw-primary text-white"
                                : "border-[#C4B8B0] bg-white"
                            }`}
                          >
                            {active ? <FiCheck className="size-3" strokeWidth={2.5} /> : null}
                          </span>
                          <span className="font-glacial text-[15px] font-medium">
                            {option} invitations{" "}
                            <span className="text-[13px] font-normal text-[#766B65]">
                              ({String(unitPrice).replace(".", ",")} DT / u)
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 font-lora text-[16px] font-bold text-[#332B29]">
                          {formatDt(lineTotal)}
                        </span>
                      </button>
                    );
                  })}

                {popup === "Format" &&
                  FORMAT_OPTIONS.map((option) => {
                    const active = format === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        className={`flex w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-left transition-all ${
                          active
                            ? "border-lw-primary bg-[#FCF6F7] text-[#332B29]"
                            : "border-[#E8DDD3] bg-white text-[#332B29] hover:border-[#C4A69C] hover:bg-[#FAF7F4]"
                        }`}
                        onClick={() => {
                          setFormat(option);
                          closePopup();
                        }}
                      >
                        <span className="font-glacial text-[15px] font-medium">{option}</span>
                        {active ? (
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-lw-primary text-white">
                            <FiCheck className="size-3" strokeWidth={2.5} />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}

                {popup === "Motif" &&
                  MOTIF_OPTIONS.map((option) => {
                    const active = motif === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        className={`flex w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3.5 text-left transition-all ${
                          active
                            ? "border-lw-primary bg-[#FCF6F7] text-[#332B29]"
                            : "border-[#E8DDD3] bg-white text-[#332B29] hover:border-[#C4A69C] hover:bg-[#FAF7F4]"
                        }`}
                        onClick={() => {
                          setMotif(option);
                          closePopup();
                        }}
                      >
                        <span className="font-glacial text-[15px] font-medium">{option}</span>
                        {active ? (
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-lw-primary text-white">
                            <FiCheck className="size-3" strokeWidth={2.5} />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        ) : null}

        <DigitalHomeFooter />
      </div>

      {/* Sticky mobile CTA bar — matching DigitalProductDetailPage */}
      {!reviewOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#EAE0D5] bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom,0px))] shadow-[0_-4px_24px_rgba(75,66,66,0.12)] lg:hidden">
          <div className="mx-auto flex w-full max-w-[428px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-lora text-[18px] font-medium leading-tight text-[#332B29]">
                {model.name}
              </p>
              <p className="font-glacial text-[16px] font-bold leading-5 text-lw-primary">
                {formatDt(total)}
              </p>
            </div>
            <button
              type="button"
              disabled={!isFormValid}
              onClick={handlePersonalize}
              className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-lw-primary px-5 font-glacial text-[14px] font-bold text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Personnaliser
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>
      ) : null}

      <WriteReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        productName={model?.name || ""}
        onSubmit={async (review) => {
          const optimistic = { ...review, id: `local-${Date.now()}` };
          setReviews((prev) => [optimistic, ...prev]);
          if (!isFirebaseConfigured) return;
          try {
            const saved = await createProductReview({
              ...review,
              productSlug: catalogProductId || model?.name || "",
              productType: "physical",
            });
            setReviews((prev) =>
              prev.map((item) => (item.id === optimistic.id ? saved : item))
            );
          } catch {
            /* garde l’avis local si Firestore échoue */
          }
        }}
      />
    </>
  );
}

export default InvitationModelPage;
