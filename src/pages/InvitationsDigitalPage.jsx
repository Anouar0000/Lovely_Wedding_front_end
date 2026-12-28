import React, { useMemo, useState } from "react";
import { FiSliders } from "react-icons/fi";
import { useNavigate, useSearchParams } from "react-router-dom";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import CatalogFilterSheet from "../components/catalog/CatalogFilterSheet";
import {
  DIGITAL_CATALOG_PRODUCTS,
  DigitalCatalogCard,
} from "../components/digital/DigitalCatalogCard";
import { homeDigitalAssets as da } from "../components/home/homeDigitalAssets";
import { homePhysicalAssets as pa } from "../components/home/homePhysicalAssets";
import { useFavorites } from "../context/FavoritesContext";
import { isEssentielV2Enabled } from "../config/featureFlags";
import { useT } from "../i18n/useT";
import { PLAN_PARAM, resolvePlanId, withPlan } from "../utils/orderPlan";

const CATEGORIES = ["Tous", "Méditerranéen", "Classique", "Floral", "Minimaliste"];
const SHEET_FILTERS = CATEGORIES.slice(1);

/**
 * Collection Digital (`/invitations-digital`) — fidèle à Figma `collection digital` (2273:183)
 * Header gauche, pills crimson #A1092B, barre compteur + Filtrer (mobile & desktop),
 * grille 4 colonnes 299×409 et bandeau bento 3 colonnes « Création sur mesure ».
 */
function InvitationsDigitalPage() {
  const navigate = useNavigate();
  const t = useT();
  const [searchParams] = useSearchParams();
  // Only set when a pack was chosen before reaching the gallery
  const planId =
    isEssentielV2Enabled() && searchParams.has(PLAN_PARAM)
      ? resolvePlanId(searchParams.get(PLAN_PARAM))
      : null;
  const [activeCategory, setActiveCategory] = useState("Tous");
  const [filterOpen, setFilterOpen] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();

  const products = useMemo(() => {
    if (activeCategory === "Tous") return DIGITAL_CATALOG_PRODUCTS;
    return DIGITAL_CATALOG_PRODUCTS.filter((p) =>
      Array.isArray(p.categories)
        ? p.categories.includes(activeCategory)
        : p.category === activeCategory
    );
  }, [activeCategory]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white font-glacial text-lw-text">
      <SiteHeader />

      <main className="mx-auto w-full max-w-[428px] flex-1 px-4 pb-16 pt-8 md:max-w-3xl md:px-6 lg:max-w-none lg:px-12 lg:pb-24 lg:pt-12 xl:px-[160px]">
        {/* Editorial Header — left aligned matching Figma 2273:183 */}
        <header className="text-left">
          <h1 className="font-lora text-[34px] font-medium leading-[42px] text-[#332B29] lg:text-[48px] lg:leading-[58px]">
            Invitations Web
          </h1>
          <p className="mt-2 font-glacial text-[16px] font-normal leading-6 text-[#78716C] lg:mt-2.5 lg:text-[18px] lg:leading-[26px]">
            Un site personnalisé pour partager tous les détails de votre mariage.
          </p>
        </header>

        {planId === "essentiel" ? (
          <p className="mt-6 rounded-[12px] bg-[#F7F2EC] px-5 py-4 text-[16px] leading-6 text-[#4B4242]">
            {t("gallery.plan_banner")}
          </p>
        ) : null}

        {/* Left-aligned Category Filter Pills */}
        <div
          className="mt-6 flex gap-2.5 overflow-x-auto hide-scrollbar pb-1 lg:mt-6 lg:flex-wrap lg:gap-3"
          role="tablist"
          aria-label="Filtrer les invitations digitales par thème"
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

        {/* Count + Filter Row (visible on both mobile and desktop) */}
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
            <DigitalCatalogCard
              key={p.id}
              product={p}
              liked={isFavorite(p.id)}
              onToggleFavorite={(product) =>
                toggleFavorite({
                  id: product.id,
                  title: product.name,
                  to: product.to,
                  image: product.img,
                  productType: "digital",
                })
              }
              onOpen={(product) => navigate(withPlan(product.to, planId))}
            />
          ))}
        </div>

        {products.length === 0 ? (
          <p className="mt-10 pb-10 text-center font-glacial text-[16px] text-[#78716C]">
            Aucun modèle dans cette catégorie.
          </p>
        ) : null}

        {/* 3-Column Bento Sur-Mesure Strip matching Figma 2273:183 */}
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
                Imaginez une invitation 100 % unique avec nos designers pensées rien que pour votre
                mariage.
              </p>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => navigate("/#forfaits")}
                className="inline-flex h-[50px] items-center justify-center gap-2.5 rounded-full bg-lw-primary px-7 font-glacial text-[16px] font-bold text-white shadow-none transition-[background-color,box-shadow] duration-200 hover:bg-lw-primaryHover hover:shadow-[0_8px_10px_#a87d7347]"
              >
                Choisir sur-mesure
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

export default InvitationsDigitalPage;
