import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaWhatsapp } from "react-icons/fa";
import { LuArrowUpRight, LuChevronDown, LuHeart, LuUser, LuX } from "react-icons/lu";
import { useFavorites } from "../../context/FavoritesContext";
import { homeDigitalAssets as a } from "../home/homeDigitalAssets";
import LanguageSwitch from "./LanguageSwitch";
import { useNavLinks } from "./navHooks";
import { SITE_NAV_CTA, SITE_NAV_ITEMS } from "./siteNavItems";

/** Rows slide in one after another when the drawer opens */
const stagger = (open, index) => ({
  style: { transitionDelay: open ? `${80 + index * 40}ms` : "0ms" },
  className: `transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
    open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
  }`,
});

/**
 * Mobile menu — same items and order as the desktop bar (siteNavItems.js).
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {() => void} onAccount — login / espace client / dashboard
 */
function SiteMobileDrawer({ open, onClose, onAccount }) {
  const navigate = useNavigate();
  const { count: favCount } = useFavorites();
  const { follow, hrefFor } = useNavLinks();
  const [expanded, setExpanded] = useState(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) setExpanded(null);
  }, [open]);

  const pick = (link) => {
    onClose();
    follow(link);
  };

  const go = (path) => {
    onClose();
    navigate(path);
  };

  const rowClass =
    "flex w-full items-center justify-between py-4 text-left font-glacial text-[20px] leading-7 text-lw-ink transition-colors hover:text-lw-primary";

  return (
    <div
      id="site-mobile-menu"
      className={`fixed inset-0 z-[70] bg-white transition-[opacity,visibility] duration-300 lg:hidden ${
        open ? "pointer-events-auto visible opacity-100" : "pointer-events-none invisible opacity-0"
      }`}
      aria-hidden={!open}
    >
      <div role="dialog" aria-modal="true" aria-label="Menu" className="flex h-full w-full flex-col">
        {/* Top bar: close · bird */}
        <div className="relative mx-[19px] flex h-16 shrink-0 items-center">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="relative z-10 inline-flex size-6 items-center justify-center text-lw-ink"
            aria-label="Fermer le menu"
          >
            <LuX size={24} strokeWidth={1.5} aria-hidden />
          </button>
          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
            <img
              src={a.menuOiseau}
              alt=""
              width={74.25}
              height={41}
              className="h-[41px] w-[74.25px] object-contain"
              draggable={false}
            />
          </div>
        </div>

        <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-[19px] pb-6">
          <ul className="divide-y divide-[#E8E0D8]">
            {SITE_NAV_ITEMS.map((item, index) => {
              const s = stagger(open, index);
              if (!item.children) {
                return (
                  <li key={item.id} style={s.style} className={s.className}>
                    <a
                      href={hrefFor(item)}
                      onClick={(e) => {
                        e.preventDefault();
                        pick(item);
                      }}
                      className={rowClass}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              }
              const isOpen = expanded === item.id;
              const panelId = `site-mobile-${item.id}`;
              return (
                <li key={item.id} style={s.style} className={s.className}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setExpanded(isOpen ? null : item.id)}
                    className={rowClass}
                  >
                    {item.label}
                    <LuChevronDown
                      className={`size-5 text-[#78716C] transition-transform duration-300 motion-reduce:transition-none ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden
                    />
                  </button>
                  <div
                    id={panelId}
                    className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
                      isOpen ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <ul className="overflow-hidden">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <a
                            href={hrefFor(child)}
                            target={child.external ? "_blank" : undefined}
                            rel={child.external ? "noopener noreferrer" : undefined}
                            onClick={(e) => {
                              if (!child.external) e.preventDefault();
                              pick(child);
                            }}
                            className="flex items-center gap-3 py-2.5 pl-4 font-glacial text-[17px] leading-6 text-[#4B4242] transition-colors hover:text-lw-primary"
                          >
                            {child.id === "whatsapp" ? (
                              <FaWhatsapp className="size-[18px] shrink-0 text-[#25A366]" aria-hidden />
                            ) : null}
                            <span className="flex flex-col">
                              {child.label}
                              {child.description ? (
                                <span className="text-[13px] leading-[18px] text-[#78716C]">
                                  {child.description}
                                </span>
                              ) : null}
                            </span>
                            {child.external ? (
                              <LuArrowUpRight className="size-4 shrink-0 text-[#78716C]" aria-hidden />
                            ) : null}
                          </a>
                        </li>
                      ))}
                      <li aria-hidden className="h-3" />
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom: favourites · account · language · CTA */}
        {(() => {
          const s = stagger(open, SITE_NAV_ITEMS.length);
          return (
            <div
              style={s.style}
              className={`${s.className} shrink-0 border-t border-[#E8E0D8] bg-[#F7F2EC] px-[19px] pb-[max(20px,env(safe-area-inset-bottom))] pt-4`}
            >
              <div className="flex items-center gap-6 font-glacial text-[16px] text-lw-ink">
                <button
                  type="button"
                  onClick={() => go("/favoris")}
                  className="inline-flex items-center gap-2 transition-colors hover:text-lw-primary"
                >
                  <LuHeart className="size-5" strokeWidth={1.5} aria-hidden />
                  {favCount > 0 ? `Favoris (${favCount})` : "Favoris"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAccount();
                  }}
                  className="inline-flex items-center gap-2 transition-colors hover:text-lw-primary"
                >
                  <LuUser className="size-5" strokeWidth={1.5} aria-hidden />
                  Espace client
                </button>
                <LanguageSwitch className="ml-auto" />
              </div>
              <button
                type="button"
                onClick={() => go(SITE_NAV_CTA.to)}
                className="mt-4 flex h-[52px] w-full items-center justify-center rounded-full bg-lw-primary font-glacial text-[17px] font-bold text-white shadow-[0_8px_10px_rgba(168,125,115,0.28)] transition-colors hover:bg-lw-primaryHover"
              >
                {SITE_NAV_CTA.label}
              </button>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export default SiteMobileDrawer;
