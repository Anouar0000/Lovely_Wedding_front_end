import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiPrinter, FiSmartphone } from "react-icons/fi";
import { LuGlobe, LuMenu, LuSearch, LuShoppingBag, LuUser } from "react-icons/lu";
import { useAuth } from "../auth/AuthProvider";
import { useCart } from "../../context/CartContext";
import { useFavorites } from "../../context/FavoritesContext";
import FavoritesHeartIcon from "../icons/FavoritesHeartIcon";
import LovelyMobileDrawer from "./LovelyMobileDrawer";

/** Figma Lucide: 24px, stroke 1.5 */
const iconProps = { size: 24, strokeWidth: 1.5, "aria-hidden": true };

/**
 * @param {"digitale" | "imprimee" | "none"} mode
 * @param {"digitale" | "imprimee"} [context] — quand mode=none (catalogue), home / collection / drawer
 * @param {boolean} [catalogMobile] — header mobile Figma : menu seul (pas search)
 * @param {boolean} [desktopFigmaHero] — barre blanche + switcher Figma 2036:33 sur desktop
 */
function DigitalHomeHeader({
  mode = "digitale",
  context,
  catalogMobile = false,
  desktopFigmaHero = false,
}) {
  const navigate = useNavigate();
  const { user, loading, isAdmin } = useAuth();
  const { itemCount } = useCart();
  const { count: favCount } = useFavorites();
  const [menuOpen, setMenuOpen] = useState(false);
  const showToggle = mode === "digitale" || mode === "imprimee";
  const isCatalog = mode === "none";
  const line = context || (mode === "imprimee" ? "imprimee" : "digitale");
  const homePath = line === "imprimee" ? "/imprimee" : "/";
  const collectionPath =
    line === "imprimee" ? "/invitations-physique" : "/invitations-digital";

  const goUser = () => {
    if (loading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    navigate(isAdmin ? "/dashboard" : "/espace-client");
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(`/#${id}`);
    }
  };

  if (desktopFigmaHero) {
    return (
      <>
        <header className="sticky top-0 z-50 shrink-0 border-b-0 bg-[#F7F2EC] text-lw-text lg:bg-white lg:shadow-[0_5px_45px_rgba(62,53,49,0.08)]">
          <div className="relative mx-auto flex w-full max-w-[1440px] items-center justify-between px-[19px] pt-[23px] lg:h-[clamp(66px,8.5dvh,86px)] lg:px-12 lg:py-0 xl:px-[77px]">
            {/* Mobile menu button + Desktop Logo left */}
            <div className="flex h-[31px] w-[60px] shrink-0 items-center lg:h-auto lg:w-auto">
              <button
                type="button"
                className="inline-flex size-6 items-center justify-center lg:hidden"
                aria-label="Ouvrir le menu"
                aria-expanded={menuOpen}
                aria-controls="lovely-mobile-menu"
                onClick={() => setMenuOpen(true)}
              >
                <LuMenu {...iconProps} />
              </button>
              <button
                type="button"
                onClick={() => navigate(homePath)}
                className="hidden items-center lg:inline-flex"
              >
                <span className="whitespace-nowrap font-antic text-[28px] font-normal leading-none tracking-normal text-black xl:text-[30px]">
                  Lovely Invitations
                </span>
              </button>
            </div>

            {/* Mobile Logo centered + Desktop Nav centered */}
            <button
              type="button"
              onClick={() => navigate(homePath)}
              className="flex h-[31px] min-w-0 items-center justify-center lg:hidden"
            >
              <span className="lw-logo whitespace-nowrap text-[26px] leading-none tracking-normal">
                Lovely Invitations
              </span>
            </button>

            <nav
              aria-label="Navigation principale"
              className="hidden items-center gap-8 font-glacial text-[18px] font-normal leading-[24px] text-[#4B4242] lg:flex xl:gap-11 xl:text-[20px]"
            >
              <button
                type="button"
                onClick={() => navigate(collectionPath)}
                className="hover:text-lw-accent"
              >
                Invitations
              </button>
              <a
                href="/#save-the-dates"
                className="hover:text-lw-accent"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("save-the-dates");
                }}
              >
                Save The Date
              </a>
              <a
                href="/#faq"
                className="hover:text-lw-accent"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("faq");
                }}
              >
                FAQ
              </a>
            </nav>

            {/* Right icons: Globe (desktop), User, ShoppingBag */}
            <div className="flex h-[31px] w-[60px] shrink-0 items-center justify-end gap-3 lg:h-auto lg:w-auto lg:gap-[18px]">
              <button
                type="button"
                className="hidden size-[30px] items-center justify-center text-[#131313] hover:text-lw-accent lg:inline-flex"
                aria-label="Langue"
                onClick={() => scrollToSection("faq")}
              >
                <LuGlobe size={26} strokeWidth={1.5} aria-hidden />
              </button>
              <button
                type="button"
                className="inline-flex size-6 items-center justify-center text-[#131313] hover:text-lw-accent lg:size-[30px]"
                aria-label="Compte"
                onClick={goUser}
              >
                <LuUser size={25} strokeWidth={1.5} aria-hidden />
              </button>
              <button
                type="button"
                className="relative inline-flex size-6 items-center justify-center text-[#131313] hover:text-lw-accent lg:size-[30px]"
                aria-label="Panier"
                onClick={() => navigate("/cart")}
              >
                <LuShoppingBag size={25} strokeWidth={1.5} aria-hidden />
                {itemCount > 0 ? (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-lw-text px-1 text-[10px] text-white">
                    {itemCount}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </header>

        {showToggle ? (
          <div className="relative z-20 flex justify-center bg-[#F7F2EC] px-4 pb-3 pt-6 lg:pointer-events-none lg:bg-transparent lg:pb-0 lg:pt-[clamp(16px,3.8dvh,48px)]">
            <div
              className="inline-flex h-12 w-[244px] items-center gap-1 rounded-full bg-white p-1 lg:pointer-events-auto lg:h-[clamp(50px,6.5dvh,62px)] lg:w-[315px] lg:p-[6px]"
              role="tablist"
              aria-label="Type d'invitation"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "digitale"}
                className={
                  mode === "digitale"
                    ? "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#C4A69C] px-3 font-glacial text-[14px] font-semibold leading-none text-white shadow-[0_4px_12px_rgba(196,166,156,0.45)] lg:h-full lg:font-urbanist lg:text-[17px] lg:shadow-[0_4px_10px_rgba(51,43,41,0.18)]"
                    : "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-transparent px-3 font-glacial text-[14px] font-medium leading-none text-[#C4A69C] lg:h-full lg:font-urbanist lg:text-[18px]"
                }
                onClick={() => {
                  if (mode !== "digitale") navigate("/");
                }}
              >
                <FiSmartphone className="size-[16px] shrink-0 lg:size-[22px]" aria-hidden />
                Digitale
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "imprimee"}
                className={
                  mode === "imprimee"
                    ? "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#C4A69C] px-3 font-glacial text-[14px] font-semibold leading-none text-white shadow-[0_4px_12px_rgba(196,166,156,0.45)] lg:h-full lg:font-urbanist lg:text-[17px] lg:shadow-[0_4px_10px_rgba(51,43,41,0.18)]"
                    : "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-transparent px-3 font-glacial text-[14px] font-medium leading-none text-[#C4A69C] lg:h-full lg:font-urbanist lg:text-[18px]"
                }
                onClick={() => {
                  if (mode !== "imprimee") navigate("/imprimee");
                }}
              >
                <FiPrinter className="size-[16px] shrink-0 lg:size-[22px]" aria-hidden />
                Imprimée
              </button>
            </div>
          </div>
        ) : null}

        <div id="lovely-mobile-menu">
          <LovelyMobileDrawer
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            mode={line}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <header
        className={`sticky top-0 z-50 shrink-0 text-lw-text ${
          isCatalog
            ? "border-b border-[#E8E0D8] bg-white"
            : "border-b border-transparent bg-[#F7F2EC] lg:border-lw-line/60"
        }`}
      >
        {/* Catalogue Figma : barre h=86 · Accueil : logo Y:23
            Mobile = flux flex d’origine · Desktop = logo abs. centré (aligné au toggle) */}
        <div
          className={`relative mx-auto flex w-full max-w-6xl items-center justify-between px-[19px] lg:px-8 ${
            isCatalog ? "h-[86px] lg:h-auto lg:py-4" : "pt-[23px] lg:pb-4 lg:pt-4"
          }`}
        >
          <div className="relative z-10 flex h-[31px] w-[60px] shrink-0 items-center gap-3 lg:h-auto lg:min-w-[180px] lg:w-auto lg:gap-6">
            <button
              type="button"
              className="inline-flex size-6 items-center justify-center lg:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={menuOpen}
              aria-controls="lovely-mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <LuMenu {...iconProps} />
            </button>
            {/* Accueil : search desktop only · Catalogue : pas de search */}
            {!catalogMobile ? (
              <button
                type="button"
                className="hidden size-6 items-center justify-center lg:inline-flex"
                aria-label="Voir la collection"
                onClick={() => navigate(collectionPath)}
              >
                <LuSearch {...iconProps} />
              </button>
            ) : null}
            <nav className="hidden items-center gap-6 font-glacial text-[14px] text-lw-text lg:flex">
              <button
                type="button"
                onClick={() => navigate(collectionPath)}
                className="hover:text-lw-accent"
              >
                Collection
              </button>
              <a
                href="/#faq"
                className="hover:text-lw-accent"
                onClick={(e) => {
                  e.preventDefault();
                  if (document.getElementById("faq")) {
                    document.getElementById("faq").scrollIntoView({ behavior: "smooth" });
                  } else {
                    navigate("/#faq");
                  }
                }}
              >
                FAQ
              </a>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => navigate(homePath)}
            className="flex h-[31px] min-w-0 items-center justify-center lg:absolute lg:left-1/2 lg:top-1/2 lg:z-0 lg:-translate-x-1/2 lg:-translate-y-1/2"
          >
            <span className="lw-logo whitespace-nowrap text-[26px] leading-none tracking-normal lg:text-[28px]">
              Lovely Invitations
            </span>
          </button>

          <div className="relative z-10 flex h-[31px] w-[60px] shrink-0 items-center justify-end gap-3 lg:min-w-[180px] lg:w-auto lg:gap-4">
            <button
              type="button"
              className="relative hidden size-6 items-center justify-center lg:inline-flex"
              aria-label="Favoris"
              onClick={() => navigate("/favoris")}
            >
              <FavoritesHeartIcon filled={favCount > 0} />
              {favCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-lw-text px-1 text-[10px] text-white">
                  {favCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              className="inline-flex size-6 items-center justify-center"
              aria-label="Compte"
              onClick={goUser}
            >
              <LuUser {...iconProps} />
            </button>
            <button
              type="button"
              className="relative inline-flex size-6 items-center justify-center"
              aria-label="Panier"
              onClick={() => navigate("/cart")}
            >
              <LuShoppingBag {...iconProps} />
              {itemCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-lw-text px-1 text-[10px] text-white">
                  {itemCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {showToggle ? (
          <div className="flex justify-center px-4 pb-3 pt-6 lg:pb-7 lg:pt-4">
            {/* Figma Switcher: 244×48 */}
            <div
              className="inline-flex h-12 w-[244px] items-center gap-1 rounded-full bg-white p-1 lg:w-[280px]"
              role="tablist"
              aria-label="Type d'invitation"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "digitale"}
                className={
                  mode === "digitale"
                    ? "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#C4A69C] px-3 font-glacial text-[14px] font-semibold leading-none text-white shadow-[0_4px_12px_rgba(196,166,156,0.45)]"
                    : "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-transparent px-3 font-glacial text-[14px] font-medium leading-none text-[#C4A69C]"
                }
                onClick={() => {
                  if (mode !== "digitale") navigate("/");
                }}
              >
                <FiSmartphone className="size-[16px] shrink-0" aria-hidden />
                Digitale
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "imprimee"}
                className={
                  mode === "imprimee"
                    ? "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#C4A69C] px-3 font-glacial text-[14px] font-semibold leading-none text-white shadow-[0_4px_12px_rgba(196,166,156,0.45)]"
                    : "flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-transparent px-3 font-glacial text-[14px] font-medium leading-none text-[#C4A69C]"
                }
                onClick={() => {
                  if (mode !== "imprimee") navigate("/imprimee");
                }}
              >
                <FiPrinter className="size-[16px] shrink-0" aria-hidden />
                Imprimée
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <div id="lovely-mobile-menu">
        <LovelyMobileDrawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          mode={line}
        />
      </div>
    </>
  );
}

export default DigitalHomeHeader;
