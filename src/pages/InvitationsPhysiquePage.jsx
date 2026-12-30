import React, { useEffect, useMemo, useState } from "react";
import { FiSliders } from "react-icons/fi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import CatalogFilterSheet from "../components/catalog/CatalogFilterSheet";
import {
  PHYSICAL_CATALOG_PRODUCTS,
  PhysicalCatalogCard,
} from "../components/physical/PhysicalCatalogCard";
import { homeDigitalAssets as da } from "../components/home/homeDigitalAssets";
import { homePhysicalAssets as pa } from "../components/home/homePhysicalAssets";
import { useFavorites } from "../context/FavoritesContext";
import {
  CATALOG_TYPES,
  catalogProductToCanvasModel,
  listActiveCatalogProducts,
} from "../services/catalogProducts";

const FIGMA = "/assets/home-physical/figma";

const CATEGORIES = ["Tous", "Rustique", "Outeya", "Cire"];
const SHEET_FILTERS = CATEGORIES.slice(1);

function mapCatalogProduct(p) {
  const canvas = catalogProductToCanvasModel(p);
  const unitPrice = Number(p.unitPrice) || Number(canvas?.unitPrice) || 1.5;
  const formattedPrice = `${String(unitPrice).replace(".", ",")} DT`;
  return {
    id: p.id,
    name: p.name,
    img: p.imageUrl || canvas?.modelImage || `${FIGMA}/catalog-4.png`,
    price: p.priceLabel || formattedPrice,
    priceLabel: p.priceLabel || formattedPrice,
    unitPrice,
    category: p.category || "Rustique",
    desc: p.description || p.subtitle || "Impression soignée · papier premium",
    badge: p.badge || null,
    canvasModel: canvas,
  };
}

/**
 * Collection Physique (`/invitations-physique`) — alignée sur le Design System Digital (`InvitationsDigitalPage`).
 */
function InvitationsPhysiquePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isFavorite, toggleFavorite } = useFavorites();

  const initialCategory =
    typeof location.state?.filter === "string" && SHEET_FILTERS.includes(location.state.filter)
      ? location.state.filter
      : "Tous";

  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [filterOpen, setFilterOpen] = useState(false);
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    if (
      typeof location.state?.filter === "string" &&
      SHEET_FILTERS.includes(location.state.filter)
    ) {
      setActiveCategory(location.state.filter);
    }
  }, [location.state?.filter]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const items = await listActiveCatalogProducts(CATALOG_TYPES.PHYSICAL);
        if (active) setCatalog(items.length ? items.map(mapCatalogProduct) : null);
      } catch {
        if (active) setCatalog(null);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const source = catalog || PHYSICAL_CATALOG_PRODUCTS;

  const products = useMemo(() => {
    if (activeCategory === "Tous") return source;
    return source.filter((p) => p.category === activeCategory);
  }, [activeCategory, source]);

  const openProduct = (p) => {
    const canvas = p.canvasModel;
    const unitPrice = Number(p.unitPrice) || Number(canvas?.unitPrice) || 1.5;
    navigate(`/invitation-model/${encodeURIComponent(p.name)}`, {
      state: {
        model: canvas
          ? {
              ...canvas,
              image: canvas.modelImage || p.img,
              price: unitPrice,
              unitPrice,
            }
          : {
              name: p.name,
              price: unitPrice,
              unitPrice,
              image: p.img,
              templateId: "m1",
              modelImage: p.img,
            },
        productId: p.id,
        selectedCategory: p.category,
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white font-glacial text-lw-text">
      <SiteHeader />

      <main className="mx-auto w-full max-w-[428px] flex-1 px-4 pb-16 pt-6 md:max-w-3xl md:px-6 lg:max-w-none lg:px-12 lg:pb-24 lg:pt-10 xl:px-[160px]">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-[18px] text-[#4B4242]">
          <Link to="/imprimee" className="transition-colors hover:text-lw-primary">
            Accueil
          </Link>
          <span aria-hidden>›</span>
          {activeCategory !== "Tous" ? (
            <>
              <button
                type="button"
                onClick={() => setActiveCategory("Tous")}
                className="transition-colors hover:text-lw-primary"
              >
                Invitations Physique
              </button>
              <span aria-hidden>›</span>
              <span className="font-bold text-[#4B4242]">{activeCategory}</span>
            </>
          ) : (
            <span className="font-bold text-[#4B4242]">Invitations Physique</span>
          )}
        </nav>

        {/* Editorial Header — left aligned matching InvitationsDigitalPage */}
        <header className="mt-5 text-left lg:mt-6">
          <h1 className="font-lora text-[34px] font-medium leading-[42px] text-[#332B29] lg:text-[48px] lg:leading-[58px]">
            Invitations Physique
          </h1>
          <p className="mt-2 font-glacial text-[16px] font-normal leading-6 text-[#78716C] lg:mt-2.5 lg:text-[18px] lg:leading-[26px]">
            Des faire-part sur papier d&apos;exception, imprimés et façonnés avec soin dans notre
            atelier.
          </p>
        </header>

        {/* Left-aligned Category Filter Pills */}
        <div
          className="mt-6 flex gap-2.5 overflow-x-auto hide-scrollbar pb-1 lg:mt-6 lg:flex-wrap lg:gap-3"
          role="tablist"
          aria-label="Filtrer les invitations physiques par style"
        >
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`inline-flex h-[36px] shrink-0 items-center justify-center rounded-full px-5 font-glacial text-[14px] transition-colors duration-200 lg:px-6 lg:text-[15px] ${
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

        {/* Count + Filter Row */}
        <div className="mt-7 flex items-center justify-between lg:mt-9">
          <p className="font-lora text-[18px] font-normal leading-6 text-[#332B29] lg:text-[22px] lg:leading-7">
            {`${products.length} ${products.length > 1 ? "invitations trouvées" : "invitation trouvée"}`}
          </p>
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="inline-flex items-center gap-2 font-glacial text-[15px] font-normal leading-6 text-[#332B29] transition-colors hover:text-lw-primary lg:text-[16px]"
            aria-label="Filtrer"
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
          >
            <FiSliders className="size-[16px]" aria-hidden />
            Filtrer
          </button>
        </div>

        {/* Product Grid: mobile 2 · tablet 3 · desktop 4 */}
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:mt-7 lg:grid-cols-4 lg:gap-x-[29px] lg:gap-y-[52px]">
          {products.map((p) => (
            <PhysicalCatalogCard
              key={p.id}
              product={p}
              liked={isFavorite(p.id)}
              onToggleFavorite={(product) =>
                toggleFavorite({
                  id: product.id,
                  title: product.name,
                  to: `/invitation-model/${encodeURIComponent(product.name)}`,
                  image: product.img,
                  productType: "print",
                })
              }
              onOpen={openProduct}
            />
          ))}
        </div>

        {products.length === 0 ? (
          <p className="mt-10 pb-10 text-center font-glacial text-[16px] text-[#78716C]">
            Aucun modèle dans cette catégorie.
          </p>
        ) : null}

        {/* 3-Column Bento Sur-Mesure Strip matching InvitationsDigitalPage */}
        <section
          aria-label="Création sur mesure"
          className="mt-14 grid grid-cols-1 gap-5 lg:mt-20 lg:grid-cols-3 lg:gap-[29px]"
        >
          <div className="hidden overflow-hidden rounded-[20px] bg-[#F7F2EC] lg:block lg:aspect-[354/460]">
            <img
              src={da.stdCard4}
              alt="Enveloppe dentelle Roses Lace"
              className="h-full w-full object-cover"
              draggable={false}
            />
          </div>

          <div className="hidden overflow-hidden rounded-[20px] bg-[#F7F2EC] lg:block lg:aspect-[354/460]">
            <img
              src={pa.invV2_3}
              alt="Invitations avec ruban satin ivoire"
              className="h-full w-full object-cover"
              draggable={false}
            />
          </div>

          <div className="flex flex-col justify-between rounded-[20px] bg-[#F7F2EC] p-7 lg:aspect-[354/460] lg:p-8 xl:p-10">
            <div>
              <p className="font-glacial text-[12px] font-bold uppercase tracking-[0.1em] text-[#B48A5A]">
                ✦ CRÉATION SUR MESURE
              </p>
              <h2 className="mt-3 font-lora text-[26px] font-medium leading-[1.2] text-[#332B29] lg:text-[28px] xl:text-[34px]">
                Vous ne trouvez pas le modèle de vos rêves ?
              </h2>
              <p className="mt-4 font-glacial text-[15px] font-normal leading-[23px] text-[#78716C] lg:text-[16px] lg:leading-[24px] xl:text-[17px]">
                Imaginez un faire-part imprimé 100 % unique avec nos designers, papier et finitions
                pensés rien que pour votre mariage.
              </p>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => navigate("/imprimee#collection")}
                className="inline-flex h-[50px] items-center justify-center gap-2.5 rounded-full bg-lw-primary px-7 font-glacial text-[16px] font-bold text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347]"
              >
                Demander un sur-mesure
                <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <DigitalHomeFooter />

      <CatalogFilterSheet
        open={filterOpen}
        options={SHEET_FILTERS}
        value={activeCategory === "Tous" ? null : activeCategory}
        onApply={(next) => setActiveCategory(next || "Tous")}
        onClose={() => setFilterOpen(false)}
      />
    </div>
  );
}

export default InvitationsPhysiquePage;
