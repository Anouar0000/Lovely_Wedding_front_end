import { WHATSAPP_URL } from "../../config/siteContact";

/**
 * Single source of truth for the site navigation (desktop bar + mobile drawer).
 *
 * Each link is one of:
 *  - { to: "/path" }                          → route
 *  - { section: "id", home: "digitale" }      → section on the digital home ("/")
 *  - { section: "id", home: "current" }       → section on the home of the line
 *                                               being browsed (digital "/" or printed "/imprimee")
 *  - { href: "https://…", external: true }    → external link, new tab
 */

/** Turn on to show the "Extras" item (Dragées, Calligraphie) again. */
export const SHOW_EXTRAS = false;

const EXTRAS_ITEM = {
  id: "extras",
  label: "Extras",
  children: [
    { id: "dragees", label: "Dragées", section: "dragees", home: "imprimee" },
    { id: "calligraphie", label: "Calligraphie", to: "/imprimee" },
  ],
};

export const SITE_NAV_ITEMS = [
  {
    id: "invitations",
    label: "Invitations",
    matchPaths: ["/invitations-digital", "/invitations-physique", "/invitation-model"],
    matchSections: ["save-the-dates"],
    children: [
      {
        id: "digitales",
        label: "Invitations digitales",
        description: "À partir de 99 DT",
        to: "/invitations-digital",
      },
      {
        id: "imprimees",
        label: "Invitations imprimées",
        to: "/invitations-physique",
      },
      {
        id: "save-the-date",
        label: "Vidéos Save the Date",
        section: "save-the-dates",
        home: "digitale",
      },
    ],
  },
  { id: "tarifs", label: "Tarifs", section: "forfaits", home: "digitale" },
  { id: "avis", label: "Avis", section: "our-story", home: "current" },
  {
    id: "aide",
    label: "Aide",
    matchSections: ["faq", "livraison"],
    children: [
      { id: "faq", label: "FAQ", section: "faq", home: "current" },
      { id: "livraison", label: "Livraison", section: "livraison", home: "current" },
      {
        id: "whatsapp",
        label: "Nous contacter sur WhatsApp",
        href: WHATSAPP_URL,
        external: true,
      },
    ],
  },
  ...(SHOW_EXTRAS ? [EXTRAS_ITEM] : []),
];

/** Primary call to action, right of the bar / bottom of the drawer */
export const SITE_NAV_CTA = { label: "Créer mon invitation", to: "/invitations-digital" };

/** Section ids that light up a nav item while on screen (home pages only) */
export const TRACKED_SECTIONS = ["save-the-dates", "forfaits", "our-story", "faq", "livraison"];

/** Which product line is being browsed, from the URL */
export function getLineFromPath(pathname) {
  return /^\/(imprimee|invitations-physique|invitation-model)/.test(pathname)
    ? "imprimee"
    : "digitale";
}

export function homePathFor(line) {
  return line === "imprimee" ? "/imprimee" : "/";
}

/** True when this item (or one of its children) matches the current page / section */
export function isNavItemActive(item, pathname, activeSection) {
  if (item.to && pathname.startsWith(item.to)) return true;
  if (item.matchPaths?.some((p) => pathname.startsWith(p))) return true;
  if (activeSection) {
    if (item.section === activeSection) return true;
    if (item.matchSections?.includes(activeSection)) return true;
  }
  return false;
}
