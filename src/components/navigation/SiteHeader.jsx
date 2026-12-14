import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaWhatsapp } from "react-icons/fa";
import { LuArrowUpRight, LuChevronDown, LuMenu, LuShoppingBag, LuUser } from "react-icons/lu";
import { useAuth } from "../auth/AuthProvider";
import { useCart } from "../../context/CartContext";
import { useFavorites } from "../../context/FavoritesContext";
import FavoritesHeartIcon from "../icons/FavoritesHeartIcon";
import LanguageSwitch from "./LanguageSwitch";
import SiteMobileDrawer from "./SiteMobileDrawer";
import { useActiveSection, useNavLinks, useSmartHeader } from "./navHooks";
import { SITE_NAV_CTA, SITE_NAV_ITEMS, isNavItemActive } from "./siteNavItems";

/** Text link with a red underline that grows from the centre */
const navLinkClass = (active) =>
  `relative inline-flex items-center gap-1 py-1 transition-colors duration-200 hover:text-lw-primary focus-visible:outline-none focus-visible:text-lw-primary after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:origin-center after:rounded-full after:bg-lw-primary after:transition-transform after:duration-300 after:ease-out motion-reduce:after:transition-none ${
    active
      ? "text-lw-primary after:scale-x-100"
      : "after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100"
  }`;

const iconButtonClass =
  "relative inline-flex items-center justify-center text-lw-ink transition-[color,transform] duration-200 hover:-translate-y-px hover:text-lw-primary motion-reduce:transition-none";

/** Cart / favourites counter that pops when the number goes up */
export function CountBadge({ count }) {
  const previous = useRef(count);
  const [pops, setPops] = useState(0);

  useEffect(() => {
    if (count > previous.current) setPops((n) => n + 1);
    previous.current = count;
  }, [count]);

  if (!count) return null;
  return (
    <span
      key={pops}
      className={`${
        pops ? "lw-badge-pop " : ""
      }absolute -right-1.5 -top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-lw-primary px-1 text-[10px] font-bold text-white`}
    >
      {count}
    </span>
  );
}

/** One row of a dropdown panel */
function DropdownLink({ link, hrefFor, onPick }) {
  const external = Boolean(link.external);
  return (
    <a
      role="menuitem"
      href={hrefFor(link)}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={(e) => {
        if (!external) e.preventDefault();
        onPick(link);
      }}
      className="group/link flex items-center gap-3 rounded-xl px-4 py-3 outline-none transition-colors duration-200 hover:bg-[#F7F2EC] focus-visible:bg-[#F7F2EC]"
    >
      {link.id === "whatsapp" ? (
        <FaWhatsapp className="size-[18px] shrink-0 text-[#25A366]" aria-hidden />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="whitespace-nowrap font-glacial text-[16px] leading-[22px] text-lw-ink transition-colors group-hover/link:text-lw-primary">
          {link.label}
        </span>
        {link.description ? (
          <span className="font-glacial text-[13px] leading-[18px] text-[#78716C]">
            {link.description}
          </span>
        ) : null}
      </span>
      {external ? (
        <LuArrowUpRight className="size-4 shrink-0 text-[#78716C]" aria-hidden />
      ) : null}
    </a>
  );
}

/**
 * Site-wide navigation (desktop bar + mobile top bar + drawer).
 * Figma: Lovely Wedding 14:6 — white bar 86px, shadow 0 5 45 #3E353114.
 *
 * Behaviour: fixed, turns to frosted glass and slimmer once scrolled,
 * hides while scrolling down and comes back on scroll up. A spacer keeps
 * the page content where it would be under an in-flow bar.
 */
function SiteHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, loading, isAdmin } = useAuth();
  const { itemCount } = useCart();
  const { count: favCount } = useFavorites();
  const { homePath, follow, hrefFor } = useNavLinks();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openId, setOpenId] = useState(null);
  const { scrolled, hidden, reveal } = useSmartHeader(menuOpen || Boolean(openId));
  const activeSection = useActiveSection(pathname === "/" || pathname === "/imprimee");
  const closeTimer = useRef(null);
  const navRef = useRef(null);
  const menuButtonRef = useRef(null);

  // ── Spacer: reserve the full (top of page) height of the fixed bar
  const headerRef = useRef(null);
  const scrolledRef = useRef(scrolled);
  scrolledRef.current = scrolled;
  const [spacerH, setSpacerH] = useState(0);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const measure = (force) => {
      if (force || !scrolledRef.current) setSpacerH(el.offsetHeight);
    };
    measure(true);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Dropdowns: close on route change, outside click and Escape
  useEffect(() => setOpenId(null), [pathname]);

  useEffect(() => {
    if (!openId) return undefined;
    const onPointer = (e) => {
      if (!navRef.current?.contains(e.target)) setOpenId(null);
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const trigger = navRef.current?.querySelector(`[data-menu-trigger="${openId}"]`);
      setOpenId(null);
      trigger?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const openMenu = (id) => {
    window.clearTimeout(closeTimer.current);
    setOpenId(id);
  };
  const closeMenuSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenId(null), 140);
  };

  const closeDrawer = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  const pick = (link) => {
    setOpenId(null);
    follow(link);
  };

  const goUser = () => {
    if (loading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    navigate(isAdmin ? "/dashboard" : "/espace-client");
  };

  const shellClass = `fixed inset-x-0 top-0 z-50 text-lw-ink transition-[transform,background-color,box-shadow] duration-300 ease-out motion-reduce:transition-none ${
    hidden ? "-translate-y-full" : "translate-y-0"
  } ${
    scrolled
      ? "bg-white/85 shadow-[0_8px_30px_rgba(62,53,49,0.10)] backdrop-blur-md backdrop-saturate-150"
      : "bg-white shadow-[0_5px_45px_rgba(62,53,49,0.08)]"
  }`;

  const logoScale = `transition-transform duration-300 ease-out motion-reduce:transition-none ${
    scrolled ? "scale-[0.9]" : "scale-100"
  }`;

  return (
    <>
      <header ref={headerRef} className={shellClass} onFocusCapture={reveal}>
        <div
          className={`relative mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-[19px] transition-[height] duration-300 ease-out motion-reduce:transition-none lg:px-8 xl:px-[77px] ${
            scrolled ? "h-[60px] lg:h-16" : "h-[64px] lg:h-[86px]"
          }`}
        >
          {/* ── Left: menu (mobile) · logo · nav (desktop) */}
          <div className="flex min-w-0 items-center gap-6 xl:gap-[34px]">
            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex size-6 items-center justify-center text-lw-ink lg:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={menuOpen}
              aria-controls="site-mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <LuMenu size={24} strokeWidth={1.5} aria-hidden />
            </button>

            <a
              href={homePath}
              onClick={(e) => {
                e.preventDefault();
                navigate(homePath);
              }}
              className="hidden shrink-0 lg:inline-flex"
            >
              <span
                className={`origin-left whitespace-nowrap font-antic text-[24px] font-normal leading-none text-black xl:text-[30px] ${logoScale}`}
              >
                Lovely Invitations
              </span>
            </a>

            <nav
              ref={navRef}
              aria-label="Navigation principale"
              className="hidden items-center gap-5 font-glacial text-[16px] leading-[24px] text-lw-ink lg:flex xl:gap-[30px] xl:text-[18px]"
            >
              {SITE_NAV_ITEMS.map((item) => {
                const active = isNavItemActive(item, pathname, activeSection);
                if (!item.children) {
                  return (
                    <a
                      key={item.id}
                      href={hrefFor(item)}
                      onClick={(e) => {
                        e.preventDefault();
                        pick(item);
                      }}
                      className={navLinkClass(active)}
                      aria-current={active ? "true" : undefined}
                    >
                      {item.label}
                    </a>
                  );
                }
                const open = openId === item.id;
                const panelId = `site-nav-${item.id}`;
                return (
                  <div
                    key={item.id}
                    className="relative"
                    onMouseEnter={() => openMenu(item.id)}
                    onMouseLeave={closeMenuSoon}
                  >
                    <button
                      type="button"
                      data-menu-trigger={item.id}
                      aria-haspopup="menu"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => (open ? setOpenId(null) : openMenu(item.id))}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          openMenu(item.id);
                          window.requestAnimationFrame(() =>
                            document.querySelector(`#${panelId} [role="menuitem"]`)?.focus()
                          );
                        }
                      }}
                      className={navLinkClass(active || open)}
                    >
                      {item.label}
                      <LuChevronDown
                        className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${
                          open ? "rotate-180" : ""
                        }`}
                        aria-hidden
                      />
                    </button>

                    {/* pt-3 = hover bridge between the label and the panel */}
                    <div
                      id={panelId}
                      className={`absolute left-1/2 top-full z-10 -translate-x-1/2 pt-3 transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
                        open
                          ? "visible translate-y-0 opacity-100"
                          : "invisible -translate-y-1 opacity-0"
                      }`}
                    >
                      <div
                        role="menu"
                        aria-label={item.label}
                        className="w-max min-w-[260px] rounded-2xl border border-[#E6DCD2]/70 bg-white p-2 shadow-[0_18px_45px_rgba(62,53,49,0.14)]"
                        onKeyDown={(e) => {
                          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                          e.preventDefault();
                          const links = [...e.currentTarget.querySelectorAll('[role="menuitem"]')];
                          const i = links.indexOf(document.activeElement);
                          const next = e.key === "ArrowDown" ? i + 1 : i - 1;
                          links[(next + links.length) % links.length]?.focus();
                        }}
                      >
                        {item.children.map((child) => (
                          <DropdownLink key={child.id} link={child} hrefFor={hrefFor} onPick={pick} />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* ── Centre (mobile only): logo */}
          <a
            href={homePath}
            onClick={(e) => {
              e.preventDefault();
              navigate(homePath);
            }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 lg:hidden"
          >
            <span className={`lw-logo block whitespace-nowrap text-[24px] leading-none ${logoScale}`}>
              Lovely Invitations
            </span>
          </a>

          {/* ── Right: language · favourites · account · cart · CTA */}
          <div className="flex shrink-0 items-center gap-3 xl:gap-4">
            <LanguageSwitch className="hidden lg:inline-flex" />
            <button
              type="button"
              className={`${iconButtonClass} hidden size-[25px] lg:inline-flex`}
              aria-label={favCount ? `Favoris (${favCount})` : "Favoris"}
              onClick={() => navigate("/favoris")}
            >
              <FavoritesHeartIcon filled={favCount > 0} />
              <CountBadge count={favCount} />
            </button>
            <button
              type="button"
              className={`${iconButtonClass} size-6 lg:size-[25px]`}
              aria-label="Compte"
              onClick={goUser}
            >
              <LuUser size={25} strokeWidth={1.5} aria-hidden />
            </button>
            <button
              type="button"
              className={`${iconButtonClass} size-6 lg:size-[25px]`}
              aria-label={itemCount ? `Panier (${itemCount})` : "Panier"}
              onClick={() => navigate("/cart")}
            >
              <LuShoppingBag size={25} strokeWidth={1.5} aria-hidden />
              <CountBadge count={itemCount} />
            </button>
            <a
              href={SITE_NAV_CTA.to}
              onClick={(e) => {
                e.preventDefault();
                navigate(SITE_NAV_CTA.to);
              }}
              className="ml-1 hidden h-11 items-center whitespace-nowrap rounded-full bg-lw-primary px-5 font-glacial text-[15px] font-bold leading-none text-white shadow-[0_8px_10px_rgba(168,125,115,0.28)] transition-[background-color,transform] duration-200 hover:-translate-y-px hover:bg-lw-primaryHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-primary motion-reduce:transition-none lg:inline-flex xl:h-12 xl:px-6 xl:text-[16px]"
            >
              {SITE_NAV_CTA.label}
            </a>
          </div>
        </div>
      </header>
      <div aria-hidden style={{ height: spacerH }} className="shrink-0" />

      <SiteMobileDrawer
        open={menuOpen}
        onClose={closeDrawer}
        onAccount={goUser}
      />
    </>
  );
}

export default SiteHeader;
