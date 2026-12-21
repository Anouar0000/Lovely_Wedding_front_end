import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FiClock,
  FiCreditCard,
  FiExternalLink,
  FiPlay,
  FiRefreshCw,
  FiVolume2,
  FiVolumeX,
} from "react-icons/fi";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import { PacksComparisonTable } from "../components/home/PacksSection";
import {
  DIGITAL_CATALOG_PRODUCTS,
  DigitalCatalogCard,
} from "../components/digital/DigitalCatalogCard";
import FavoritesHeartIcon from "../components/icons/FavoritesHeartIcon";
import { homeDigitalAssets as a } from "../components/home/homeDigitalAssets";
import { INVITATION_VIDEOS } from "../assets/videos/inviteVideos";
import { useFavorites } from "../context/FavoritesContext";
import WriteReviewModal from "../components/catalog/WriteReviewModal";
import { isFirebaseConfigured } from "../lib/firebase";
import {
  createProductReview,
  DEFAULT_PRODUCT_REVIEWS,
  ensureDefaultProductReviews,
  listProductReviews,
} from "../services/productReviews";

const PACKS = [
  {
    id: "essentiel",
    label: "Essentiel",
    priceNum: 99,
    priceLabel: "99 DT",
    desc: "Instantanée · Modèle existant · 1 langue",
    pill: null,
  },
  {
    id: "signature",
    label: "Signature",
    priceNum: 175,
    priceLabel: "175 DT",
    desc: "Retouchée par graphiste · 2 langues · Save The Date",
    pill: { text: "Le plus choisi", type: "crimson" },
  },
  {
    id: "sur-mesure",
    label: "Sur Mesure",
    priceNum: 275,
    priceLabel: "275 DT",
    desc: "Création unique · Designer dédié · 3 langues · Monogramme",
    pill: { text: "✦ VIP", type: "gold" },
  },
];

const TRUST_HIGHLIGHTS = [
  {
    icon: FiClock,
    title: "Prêt en 24-48h",
    sub: "Livraison rapide par WhatsApp",
  },
  {
    icon: FiRefreshCw,
    title: "Modifications 30j",
    sub: "Ajustements illimités",
  },
  {
    icon: FiCreditCard,
    title: "Paiement unique",
    sub: "Aucun abonnement",
  },
];

/** Catalogue digital — slug → produit (Figma Product overview 2282:440) */
export const DIGITAL_PRODUCTS = {
  "sidi-bousaid": {
    name: "Sidi Bou Said",
    slug: "sidi-bousaid",
    video: INVITATION_VIDEOS["sidi-bousaid"],
    cover: a.heroCoverSidi,
    invi: a.cardSidi,
    heroGallery: [a.gallerySidi1, a.gallerySidi2, a.gallerySidi3],
    demoTo: "/digital-invitation/sidi-bousaid",
    desc: "Inspirée par les ruelles blanches et bleues de Sidi Bou Said, cette invitation mêle élégance méditerranéenne, musique et RSVP en direct.",
    category: "Méditerranéen",
  },
  "sakura-koi": {
    name: "Sakura Koi",
    slug: "sakura-koi",
    video: INVITATION_VIDEOS["sakura-koi"],
    cover: a.heroCoverSakura,
    invi: a.cardSakura,
    heroGallery: [a.gallerySakura1, a.gallerySakura2, a.gallerySakura3],
    demoTo: "/digital-invitation/sakura-koi",
    desc: "Inspirée des jardins japonais en fleurs, cette invitation associe pétales délicats, poésie et animations fluides.",
    category: "Floral",
  },
  celestial: {
    name: "Celestial",
    slug: "celestial",
    video: INVITATION_VIDEOS["celestial"],
    cover: a.heroCoverCelestial,
    invi: a.screenCelestial,
    heroGallery: [a.galleryCelestial1, a.galleryCelestial2, a.galleryCelestial3],
    demoTo: "/digital-invitation/celestial",
    desc: "Une invitation digitale cosmique et mystique inspirée de la lune, du soleil et des constellations dorées.",
    category: "Minimaliste",
  },
  "brezza-marina": {
    name: "Brezza Marina",
    slug: "brezza-marina",
    video: INVITATION_VIDEOS["brezza-marina"],
    cover: a.heroCoverBrezza,
    invi: a.screenBrezza,
    heroGallery: [a.galleryBrezza1, a.galleryBrezza2, a.galleryBrezza3],
    demoTo: "/digital-invitation/brezza-marina",
    desc: "Une invitation digitale côtière et lumineuse inspirée de la céramique sicilienne et de la brise méditerranéenne.",
    category: "Méditerranéen",
  },
  "club-capri": {
    name: "Club Capri",
    slug: "club-capri",
    video: INVITATION_VIDEOS["club-capri"],
    cover: a.heroCoverCapri,
    invi: a.cardCapri,
    heroGallery: [a.galleryCapri1, a.galleryCapri2, a.galleryCapri3],
    demoTo: "/digital-invitation/club-capri",
    desc: "Ambiance French Riviera, cartes postales solaires et lecteur cassette rétro pour une annonce estivale unique.",
    category: "Méditerranéen",
  },
  "dolce-vita": {
    name: "Dolce Vita",
    slug: "dolce-vita",
    video: INVITATION_VIDEOS["dolce-vita"],
    cover: a.heroCoverDolce,
    invi: a.cardDolce,
    heroGallery: [a.galleryDolce1, a.galleryDolce2, a.galleryDolce3],
    demoTo: "/digital-invitation/dolce-vita",
    desc: "Soleil italien, agrumes aquarelles et gastronomie raffinée pour célébrer votre mariage à l'italienne.",
    category: "Méditerranéen",
  },
  bridgerton: {
    name: "Bridgerton",
    slug: "bridgerton",
    video: INVITATION_VIDEOS["bridgerton"],
    cover: a.heroCoverBridgerton,
    invi: a.themeBridgeton,
    heroGallery: [a.galleryBridgerton1, a.galleryBridgerton2, a.galleryBridgerton3],
    demoTo: "/digital-invitation/bridgerton",
    desc: "Esthétique Régence romantique, papiers déchirés dorés, dentelles et enveloppe nacrée digne d'un bal royal.",
    category: "Classique",
  },
  "majestic-white": {
    name: "Majestic White",
    slug: "majestic-white",
    video: INVITATION_VIDEOS["majestic-white"],
    cover: a.heroCoverMajestic,
    invi: a.themeMajesticWhite,
    heroGallery: [a.galleryMajestic1, a.galleryMajestic2, a.galleryMajestic3],
    demoTo: "/digital-invitation/majestic-white",
    desc: "Blancheur sculptée, perles délicates, ruban satin et sceau floral pour un mariage intemporel et raffiné.",
    category: "Classique",
  },
  "roaring-20s": {
    name: "Roaring 20's",
    slug: "roaring-20s",
    cover: a.heroCoverRoaring20s,
    heroGallery: [a.galleryRoaring20s1, a.galleryRoaring20s2, a.galleryRoaring20s3],
    demoTo: "/digital-invitation/roaring-20s",
    desc: "Art Déco doré, vinyle rétro et faste années 20 pour une réception Gatsby inoubliable.",
    category: "Minimaliste",
  },
};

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

/** Product overview digital — Figma 2282:440 (aligné Design System Digital Home) */
function DigitalProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const product = DIGITAL_PRODUCTS[slug] || DIGITAL_PRODUCTS["sidi-bousaid"];

  const [packId, setPackId] = useState("signature");
  const [openAcc, setOpenAcc] = useState(-1);
  const [heroSlide, setHeroSlide] = useState(0);
  const [reviews, setReviews] = useState(DEFAULT_PRODUCT_REVIEWS);
  const [reviewOpen, setReviewOpen] = useState(false);

  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isVideoFading, setIsVideoFading] = useState(false);
  const [showLiveInvite, setShowLiveInvite] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [phoneScreenSize, setPhoneScreenSize] = useState({ w: 0, h: 0 });
  const videoRef = useRef(null);
  const phoneScreenRef = useRef(null);
  const reviewsRef = useRef(null);

  const productVideo = product.video || INVITATION_VIDEOS[product.slug];
  const liked = isFavorite(product.slug);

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

  const selectedPack = useMemo(
    () => PACKS.find((p) => p.id === packId) || PACKS[1],
    [packId]
  );

  const recommendations = useMemo(
    () => DIGITAL_CATALOG_PRODUCTS.filter((p) => p.id !== product.slug).slice(0, 4),
    [product.slug]
  );

  const phoneSrc = product.invi || product.cover;

  const heroSlides = useMemo(() => {
    const gallery = product.heroGallery || [];
    const s0 = product.cover || gallery[0] || phoneSrc;
    const s1 = gallery[0] || phoneSrc;
    const s2 = gallery[1] || phoneSrc;
    const s3 = gallery[2] || phoneSrc;
    const s4 = phoneSrc;
    return [
      { label: "01", src: s0, play: true },
      { label: "02", src: s1, play: false },
      { label: "03", src: s2, play: false },
      { label: "04", src: s3, play: false },
      { label: "05", src: s4, play: false },
    ];
  }, [product.cover, product.heroGallery, phoneSrc]);

  const activeSlide = heroSlides[heroSlide] || heroSlides[0];

  useEffect(() => {
    setHeroSlide(0);
    setIsPlayingVideo(false);
    setIsVideoFading(false);
    setShowLiveInvite(false);
  }, [product.slug]);

  // Measure the inner phone screen so the 430px live preview iframe scales edge-to-edge without right-side whitespace
  useEffect(() => {
    const el = phoneScreenRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      const innerW =
        rect.width -
        parseFloat(cs.borderLeftWidth || "0") -
        parseFloat(cs.borderRightWidth || "0");
      const innerH =
        rect.height -
        parseFloat(cs.borderTopWidth || "0") -
        parseFloat(cs.borderBottomWidth || "0");
      if (innerW > 0 && innerH > 0) {
        setPhoneScreenSize((prev) =>
          Math.abs(prev.w - innerW) < 0.25 && Math.abs(prev.h - innerH) < 0.25
            ? prev
            : { w: innerW, h: innerH }
        );
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [heroSlide]);

  const handleIframeLoad = (e) => {
    try {
      const doc = e.currentTarget?.contentDocument;
      if (!doc) return;
      doc.documentElement?.classList.add("hide-scrollbar");
      doc.body?.classList.add("hide-scrollbar");
      doc.getElementById("root")?.classList.add("hide-scrollbar");
      if (!doc.getElementById("lw-hide-iframe-scrollbar")) {
        const style = doc.createElement("style");
        style.id = "lw-hide-iframe-scrollbar";
        style.textContent = `
          html, body, #root, * {
            scrollbar-width: none !important;
            -ms-overflow-style: none !important;
          }
          html::-webkit-scrollbar, body::-webkit-scrollbar, #root::-webkit-scrollbar, *::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
          }
          html, body {
            overflow-x: hidden !important;
          }
        `;
        doc.head?.appendChild(style);
      }
      doc.defaultView?.dispatchEvent(new Event("resize"));
    } catch {
      /* ignore cross-origin */
    }
  };

  const iframeScale = phoneScreenSize.w > 0 ? (phoneScreenSize.w + 0.5) / 430 : 0.515;
  const iframeHeight =
    phoneScreenSize.h > 0 ? Math.ceil((phoneScreenSize.h + 1) / iframeScale) : 920;

  const handleSelectSlide = (i) => {
    setHeroSlide(i);
    if (i !== 0) {
      setIsPlayingVideo(false);
      setIsVideoFading(false);
      setShowLiveInvite(false);
    }
  };

  const handleVideoEnded = () => {
    if (isVideoFading) return;
    setIsVideoFading(true);
    setTimeout(() => {
      setIsPlayingVideo(false);
      setIsVideoFading(false);
      setShowLiveInvite(true);
      if (videoRef.current) {
        videoRef.current.pause();
      }
    }, 1000);
  };

  const handleReplayVideo = (e) => {
    if (e) e.stopPropagation();
    setShowLiveInvite(false);
    setIsVideoFading(false);
    setIsVideoMuted(false);
    setIsPlayingVideo(true);
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleToggleVideo = () => {
    if (!activeSlide.play) return;
    if (isPlayingVideo) {
      handleVideoEnded();
    } else if (productVideo) {
      setIsVideoMuted(false);
      setIsPlayingVideo(true);
    } else {
      setShowLiveInvite(true);
    }
  };

  useEffect(() => {
    if (isPlayingVideo && videoRef.current) {
      videoRef.current.muted = isVideoMuted;
      const playPromise = videoRef.current.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          if (!videoRef.current) return;
          videoRef.current.muted = true;
          setIsVideoMuted(true);
          videoRef.current.play().catch(() => {});
        });
      }
    }
  }, [isPlayingVideo]); // eslint-disable-line react-hooks/exhaustive-deps -- only auto-play when toggling play on

  const handleOrder = (overridePackId) => {
    const chosenId = typeof overridePackId === "string" ? overridePackId : selectedPack.id;
    navigate(`/invitations-digital/${product.slug}/extras`, {
      state: { pack: chosenId, fromOverview: true },
    });
  };

  const handlePlayDemo = () => {
    navigate(product.demoTo, { state: { pack: selectedPack.id, fromOverview: true } });
  };

  const accordions = useMemo(
    () => [
      {
        title: `Ce qui est inclus dans ${product.name}`,
        body: "Enveloppe animée personnalisée, musique au choix, galerie photos, programme du jour, plan Google Maps, RSVP en direct et livre d'or intégré dans votre Espace Client.",
      },
      {
        title: "Comment se passe la personnalisation ?",
        body: "Choisissez votre formule puis personnalisez vos prénoms, date, lieu, textes et langues (FR / AR / EN). Notre équipe prépare et valide le rendu avec vous sur WhatsApp.",
      },
      {
        title: "Délais de livraison & modifications",
        body: "Votre lien d'invitation est livré sous 24h à 48h après réception de vos éléments, avec 30 jours de modifications illimitées incluses.",
      },
    ],
    [product.name]
  );

  return (
    <>
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-white pb-[max(96px,calc(72px+env(safe-area-inset-bottom,0px)))] font-glacial text-lw-text lg:pb-0">
        <SiteHeader />

        {/* Top Cream Product Overview Section (Figma 2282:440) */}
        <section className="bg-[#F7F2EC] px-4 pb-12 pt-5 md:px-6 lg:px-12 lg:pb-20 lg:pt-8 xl:px-[160px]">
          <div className="mx-auto w-full max-w-[428px] md:max-w-3xl lg:max-w-none">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-[18px] text-[#8A7E78]">
              <Link to="/" className="transition-colors hover:text-lw-primary">
                Accueil
              </Link>
              <span aria-hidden>›</span>
              <Link to="/invitations-digital" className="transition-colors hover:text-lw-primary">
                Invitations Digitales
              </Link>
              <span aria-hidden>›</span>
              <span className="font-bold text-[#3A2E2A]">{product.name}</span>
            </nav>

            {/* 2-Column Overview Grid */}
            <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,554px)_minmax(0,1fr)] lg:items-start lg:gap-12 xl:gap-16">
              {/* Left Gallery Column: 01..05 vertical thumbs + cream stage */}
              <div>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-4">
                  {/* Vertical 01..05 Thumbnails (desktop left strip) */}
                  <div
                    className="order-2 flex justify-center gap-2 lg:order-1 lg:w-[52px] lg:shrink-0 lg:flex-col lg:gap-3"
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
                          aria-label={`Vue ${slide.label}`}
                          onClick={() => handleSelectSlide(i)}
                          className={`flex h-[44px] w-[48px] items-center justify-center rounded-[10px] font-glacial text-[13px] transition-all lg:h-[58px] lg:w-full ${
                            active
                              ? "border-[1.5px] border-lw-primary bg-white font-bold text-[#332B29] shadow-sm"
                              : "border border-[#E4D9CE] bg-white/80 font-normal text-[#78716C] hover:border-[#C4A69C] hover:text-[#332B29]"
                          }`}
                        >
                          {slide.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Main Cream Stage */}
                  <div className="order-1 relative flex aspect-[478/600] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#EFE7DE] lg:order-2 lg:flex-1">
                    {/* Top-left Musique incluse pill */}
                    <div className="absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 font-glacial text-[12px] font-bold text-[#332B29] shadow-sm lg:left-5 lg:top-5">
                      <span className="size-2 rounded-full bg-lw-primary" aria-hidden />
                      <span>Musique incluse</span>
                    </div>

                    {/* Top-right Favorite button */}
                    <button
                      type="button"
                      aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                      aria-pressed={liked}
                      onClick={() =>
                        toggleFavorite({
                          id: product.slug,
                          title: product.name,
                          to: `/invitations-digital/${product.slug}`,
                          image: product.cover,
                          productType: "digital",
                        })
                      }
                      className="absolute right-4 top-4 z-20 flex h-[38px] w-[38px] items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 hover:scale-105 active:scale-95 lg:right-5 lg:top-5"
                    >
                      <FavoritesHeartIcon width={16} height={14} filled={liked} />
                    </button>

                    {/* Replay button when live invite is showing */}
                    {activeSlide.play && showLiveInvite ? (
                      <button
                        type="button"
                        onClick={handleReplayVideo}
                        className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full bg-white/95 px-3.5 py-1.5 font-glacial text-[12px] font-bold text-[#332B29] shadow-sm transition-colors hover:bg-white"
                      >
                        Rejouer la vidéo
                      </button>
                    ) : null}

                    {/* Centered iPhone Mockup */}
                    <div
                      onClick={!isPlayingVideo && !showLiveInvite ? handleToggleVideo : undefined}
                      className={`relative z-10 flex h-[78%] aspect-[215/444] items-center justify-center select-none ${
                        activeSlide.play && !showLiveInvite ? "cursor-pointer" : ""
                      }`}
                      role="region"
                      aria-label={product.name}
                    >
                      <div
                        ref={phoneScreenRef}
                        className="relative h-full w-full overflow-hidden rounded-[28px] border-[4px] border-[#1A1817] bg-[#1A1817] shadow-[0_24px_48px_-14px_rgba(51,43,41,0.38)] lg:rounded-[34px] lg:border-[5px]"
                      >
                        {/* 1. Interactive Live Invitation iframe */}
                        {activeSlide.play ? (
                          <div
                            className={`absolute inset-0 h-full w-full overflow-hidden rounded-[23px] bg-[#1A1817] lg:rounded-[28px] ${
                              showLiveInvite ? "z-10 pointer-events-auto" : "z-0 pointer-events-none"
                            }`}
                          >
                            <iframe
                              src={`${product.demoTo}?skipIntro=1&hideScrollbar=1`}
                              title={`${product.name} démo`}
                              onLoad={handleIframeLoad}
                              className="block max-w-none origin-top-left border-0"
                              style={{
                                width: "430px",
                                height: `${iframeHeight}px`,
                                maxWidth: "none",
                                transform: `scale(${iframeScale})`,
                                transformOrigin: "top left",
                              }}
                            />
                          </div>
                        ) : null}

                        {/* 2. Video Player Layer */}
                        {activeSlide.play && productVideo && (isPlayingVideo || isVideoFading) ? (
                          <div
                            onClick={isPlayingVideo && !isVideoFading ? handleVideoEnded : undefined}
                            style={{ transitionDuration: "1000ms" }}
                            className={`absolute inset-0 z-10 h-full w-full cursor-pointer overflow-hidden rounded-[23px] bg-transparent transition-opacity ease-in-out lg:rounded-[28px] ${
                              isVideoFading
                                ? "opacity-0 pointer-events-none"
                                : "opacity-100 pointer-events-auto"
                            }`}
                          >
                            <video
                              ref={videoRef}
                              src={productVideo}
                              poster={`${activeSlide.src}?v=g4`}
                              autoPlay
                              playsInline
                              muted={isVideoMuted}
                              onEnded={handleVideoEnded}
                              className="h-full w-full object-cover object-top"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsVideoMuted((prev) => {
                                  const next = !prev;
                                  if (videoRef.current) videoRef.current.muted = next;
                                  return next;
                                });
                              }}
                              className="absolute right-2.5 top-7 z-30 flex size-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
                              aria-label={isVideoMuted ? "Activer le son" : "Couper le son"}
                            >
                              {isVideoMuted ? <FiVolumeX size={13} /> : <FiVolume2 size={13} />}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleVideoEnded();
                              }}
                              className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-3.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-black/95"
                            >
                              Voir la page ›
                            </button>
                          </div>
                        ) : null}

                        {/* 3. Static Slide Image */}
                        {!isPlayingVideo && !isVideoFading && !showLiveInvite ? (
                          <div className="absolute inset-0 z-10 h-full w-full overflow-hidden rounded-[23px] bg-[#F7F2EC] lg:rounded-[28px]">
                            <img
                              src={`${activeSlide.src}?v=g4`}
                              alt={product.name}
                              className="h-full w-full object-cover object-top"
                              draggable={false}
                            />
                            {activeSlide.play ? (
                              <span className="absolute inset-0 flex items-center justify-center bg-black/10">
                                <span className="flex size-12 items-center justify-center rounded-full bg-white/95 text-[#332B29] shadow-md transition-transform hover:scale-105 lg:size-14">
                                  <FiPlay className="ml-0.5 size-5 fill-current lg:size-6" aria-hidden />
                                </span>
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Dynamic Island notch */}
                        <span
                          className="pointer-events-none absolute left-1/2 top-[7px] z-30 h-[9px] w-[42px] -translate-x-1/2 rounded-full bg-[#1A1817] lg:top-[9px] lg:h-[10px] lg:w-[48px]"
                          aria-hidden
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Fullscreen Interactive Demo link */}
                <div className="mt-3 flex justify-center lg:pl-[68px]">
                  <button
                    type="button"
                    onClick={handlePlayDemo}
                    className="inline-flex items-center gap-1.5 font-glacial text-[13px] font-medium text-[#6E625C] underline underline-offset-4 transition-colors hover:text-lw-primary"
                  >
                    <FiExternalLink size={13} aria-hidden />
                    <span>Tester la démo interactive plein écran</span>
                  </button>
                </div>
              </div>

              {/* Right Details Column */}
              <div className="mt-8 lg:mt-0">
                <h1 className="font-lora text-[34px] font-medium leading-tight text-[#3A2E2A] lg:text-[42px]">
                  {product.name}
                </h1>

                <div className="mt-2 flex items-center gap-2.5">
                  <span className="font-lora text-[16px] font-normal text-[#3A2E2A]">4.7</span>
                  <GoldStarsRow />
                  <button
                    type="button"
                    onClick={() =>
                      reviewsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                    className="font-glacial text-[13px] font-medium text-lw-primary underline underline-offset-2 transition-opacity hover:opacity-80"
                  >
                    {reviews.length} Avis
                  </button>
                </div>

                <p className="mt-3.5 max-w-[510px] font-glacial text-[15px] font-normal leading-[22px] text-[#6E625C]">
                  {product.desc}
                </p>

                {/* Formula Selector */}
                <div className="mt-7">
                  <p className="font-glacial text-[11px] font-bold uppercase tracking-[0.06em] text-[#3A2E2A]">
                    CHOISISSEZ VOTRE FORMULE
                  </p>

                  <div className="mt-3 flex flex-col gap-3">
                    {PACKS.map((pack) => {
                      const active = pack.id === packId;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() => setPackId(pack.id)}
                          className={`relative flex w-full items-center justify-between gap-4 rounded-[12px] px-4 py-3.5 text-left transition-all duration-200 ${
                            active
                              ? "border-[1.5px] border-lw-primary bg-white shadow-[0_8px_22px_-12px_rgba(161,9,43,0.28)]"
                              : "border border-[#E4D9CE] bg-white/85 hover:border-[#C4A69C] hover:bg-white"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex size-[18px] shrink-0 items-center justify-center rounded-full border ${
                                active ? "border-lw-primary" : "border-[#C4A69C]"
                              }`}
                              aria-hidden
                            >
                              {active ? (
                                <span className="size-[9px] rounded-full bg-lw-primary" />
                              ) : null}
                            </span>
                            <span className="min-w-0">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="font-lora text-[17px] font-medium leading-tight text-[#3A2E2A]">
                                  {pack.label}
                                </span>
                                {pack.pill ? (
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-glacial text-[10px] font-bold leading-none ${
                                      pack.pill.type === "crimson"
                                        ? "bg-lw-primary text-white"
                                        : "bg-[#F5EFE6] text-[#A8824C]"
                                    }`}
                                  >
                                    {pack.pill.text}
                                  </span>
                                ) : null}
                              </span>
                              <span className="mt-1 block font-glacial text-[13px] leading-[18px] text-[#78716C]">
                                {pack.desc}
                              </span>
                            </span>
                          </span>

                          <span className="shrink-0 font-lora text-[18px] font-medium text-[#3A2E2A]">
                            {pack.priceLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary CTA */}
                <button
                  type="button"
                  onClick={() => handleOrder()}
                  className="mt-6 hidden h-[52px] w-full items-center justify-center rounded-full bg-lw-primary px-6 font-glacial text-[14px] font-bold uppercase tracking-[0.06em] text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347] lg:inline-flex"
                >
                  {`CHOISIR CE MODÈLE · ${selectedPack.priceNum} DT`}
                </button>

                {/* 3 Trust Highlights */}
                <div className="mt-6 grid grid-cols-3 gap-3 border-b border-[#E4D9CE] pb-6 text-center">
                  {TRUST_HIGHLIGHTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex flex-col items-center">
                        <span className="flex size-7 items-center justify-center rounded-full bg-[#EFE6DC] text-lw-primary">
                          <Icon size={14} aria-hidden />
                        </span>
                        <p className="mt-2 font-glacial text-[12px] font-bold leading-tight text-[#3A2E2A]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 font-glacial text-[11px] leading-tight text-[#78716C]">
                          {item.sub}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Accordions */}
                <div>
                  {accordions.map((item, i) => {
                    const open = openAcc === i;
                    return (
                      <div key={item.title} className="border-b border-[#E4D9CE]">
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-4 py-4 text-left font-glacial text-[15px] font-medium leading-6 text-[#3A2E2A] transition-colors hover:text-lw-primary"
                          aria-expanded={open}
                          onClick={() => setOpenAcc(open ? -1 : i)}
                        >
                          <span>{item.title}</span>
                          <span
                            className="flex size-5 shrink-0 items-center justify-center text-[20px] font-normal leading-none text-lw-primary"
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

        {/* Middle White Section: Interactive Plan Comparison Table (Figma 2282:440) */}
        <section className="hidden bg-white px-4 py-16 lg:block lg:px-12 lg:py-20 xl:px-[160px]">
          <div className="mx-auto w-full">
            <div className="mx-auto mb-4 flex max-w-2xl flex-col items-center text-center">
              <h2 className="font-lora text-[34px] font-medium leading-tight text-[#332B29] lg:text-[42px]">
                Comparez nos formules
              </h2>
              <p className="mt-2 font-glacial text-[18px] text-[#78716C]">
                Choisissez l&apos;accompagnement idéal pour {product.name}.
              </p>
            </div>
            <PacksComparisonTable
              onChoose={(chosenPlanId) => {
                setPackId(chosenPlanId);
                handleOrder(chosenPlanId);
              }}
              className="mt-12"
            />
          </div>
        </section>

        {/* Reviews Band */}
        <section
          ref={reviewsRef}
          id="avis"
          className="scroll-mt-24 bg-[#F7F2EC]/60 px-4 py-12 md:px-6 lg:bg-white lg:px-12 lg:py-16 xl:px-[160px]"
        >
          <div className="mx-auto w-full max-w-[428px] md:max-w-3xl lg:max-w-none">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-glacial text-[13px] font-bold uppercase tracking-[0.1em] text-lw-primary">
                  TÉMOIGNAGES
                </p>
                <h2 className="mt-1 font-lora text-[26px] font-medium text-[#332B29] lg:text-[34px]">
                  Avis de nos mariés
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="inline-flex h-[46px] items-center justify-center rounded-full border-[1.5px] border-lw-primary bg-white px-6 font-glacial text-[14px] font-bold text-lw-primary transition-colors hover:bg-lw-primary hover:text-white"
              >
                Écrire un avis
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {reviews.map((r, i) => (
                <article
                  key={`${r.name}-${i}-${r.date}`}
                  className="flex flex-col justify-between rounded-[20px] border border-[#EAE0D5] bg-[#F7F2EC] p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-lora text-[18px] font-medium text-[#332B29]">{r.name}</p>
                      <div
                        className="mt-1 flex shrink-0 gap-0.5 text-[12px] leading-none text-[#D4A43C]"
                        aria-label={`${r.rating || 5} étoiles`}
                      >
                        {Array.from({ length: 5 }).map((_, j) => (
                          <span key={j} className={j < (r.rating || 5) ? "" : "text-[#E4D9CE]"}>
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-0.5 font-glacial text-[13px] text-[#78716C]">{r.meta}</p>
                    <p className="mt-3 font-glacial text-[15px] leading-[22px] text-[#3E3531]">
                      &ldquo;{r.text}&rdquo;
                    </p>
                  </div>
                  <p className="mt-4 font-glacial text-[12px] text-[#9E8B84]">{r.date}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Other Recommendations */}
        <section className="bg-white px-4 pb-14 pt-12 md:px-6 lg:px-12 lg:pb-24 lg:pt-16 xl:px-[160px]">
          <div className="mx-auto w-full max-w-[428px] md:max-w-3xl lg:max-w-none">
            <h2 className="text-center font-lora text-[26px] font-medium leading-9 text-[#332B29] lg:text-[36px]">
              Autres créations qui pourraient vous plaire
            </h2>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:mt-12 lg:grid-cols-4 lg:gap-x-[29px] lg:gap-y-12">
              {recommendations.map((p) => (
                <DigitalCatalogCard
                  key={p.id}
                  product={p}
                  liked={isFavorite(p.id)}
                  onToggleFavorite={(item) =>
                    toggleFavorite({
                      id: item.id,
                      title: item.name,
                      to: item.to,
                      image: item.img,
                      productType: "digital",
                    })
                  }
                  onOpen={(item) => navigate(item.to)}
                />
              ))}
            </div>
          </div>
        </section>

        <DigitalHomeFooter />
      </div>

      {/* Sticky mobile CTA bar (hidden on desktop since CTA sits cleanly in right column) */}
      {!reviewOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#EAE0D5] bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom,0px))] shadow-[0_-4px_24px_rgba(75,66,66,0.12)] lg:hidden">
          <div className="mx-auto flex w-full max-w-[428px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-lora text-[18px] font-medium leading-tight text-[#332B29]">
                {selectedPack.label}
              </p>
              <p className="font-glacial text-[16px] font-bold leading-5 text-lw-primary">
                {selectedPack.priceLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOrder()}
              className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-lw-primary px-5 font-glacial text-[14px] font-bold text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347]"
            >
              Passer la commande
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>
      ) : null}

      <WriteReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        productName={product.name}
        onSubmit={async (review) => {
          const optimistic = { ...review, id: `local-${Date.now()}` };
          setReviews((prev) => [optimistic, ...prev]);
          if (!isFirebaseConfigured) return;
          try {
            const saved = await createProductReview({
              ...review,
              productSlug: product.slug,
              productType: "digital",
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

export default DigitalProductDetailPage;
