export const DIGITAL_PACKS = {
  essentiel: {
    id: "essentiel",
    label: "Essentiel",
    badge: "INSTANTANÉE",
    desc: "Instantanée · 6 sections · 1 langue",
    price: 99,
    flowType: "self_serve",
    isActive: true,
  },
  signature: {
    id: "signature",
    label: "Signature",
    badge: "LE PLUS CHOISI",
    desc: "2 langues · Retouchée par graphiste · Save The Date",
    price: 175,
    flowType: "designer_review",
    isActive: true,
  },
  "sur-mesure": {
    id: "sur-mesure",
    label: "Sur Mesure",
    badge: "EXPÉRIENCE VIP",
    desc: "Création unique · Designer dédié · 3 langues · Monogramme",
    price: 275,
    flowType: "consultation",
    isActive: true,
  },
};

export const DIGITAL_EXTRAS = [
  {
    id: "video-std",
    label: "Vidéo Save The Date",
    desc: "Format vertical prêt pour WhatsApp & Stories",
    price: 25,
    icon: "play",
  },
  {
    id: "express",
    label: "Livraison express 24h",
    desc: "Priorité atelier : votre invitation prête en moins de 24h",
    price: 35,
    icon: "clock",
  },
  {
    id: "domain",
    label: "Domaine personnalisé",
    desc: "Lien unique ex. dorra-et-houssem.com",
    price: 50,
    icon: "globe",
  },
  {
    id: "guest-list",
    label: "Guest list / Gift manager",
    desc: "Suivi des invités, RSVP et vitrine cadeaux",
    price: 50,
    icon: "gift",
  },
  {
    id: "monogram",
    label: "Monogramme personnalisé",
    desc: "Initiales sur mesure dessinées par notre designer",
    price: 50,
    icon: "monogram",
  },
];

export const DIGITAL_SECTIONS = [
  { id: "menu", label: "Section Menu", price: 25 },
  { id: "timeline", label: "Section Agenda", price: 25 },
  { id: "gallery", label: "Section Galerie", price: 30 },
  { id: "rsvp", label: "Section RSVP+", price: 20 },
];

/**
 * Extras offered in the order form. Express delivery is left out of self-serve
 * packs: those invitations are online in minutes anyway.
 */
export function getOrderFormExtras(pack) {
  return DIGITAL_EXTRAS.filter((e) => e.id !== "express" || pack.flowType !== "self_serve");
}

export function resolveDigitalPack(packId) {
  return DIGITAL_PACKS[packId] || DIGITAL_PACKS.essentiel;
}

export function resolveDigitalExtra(extraId) {
  return DIGITAL_EXTRAS.find((e) => e.id === extraId) || null;
}

export function resolveDigitalSection(sectionId) {
  return DIGITAL_SECTIONS.find((s) => s.id === sectionId) || null;
}

/** Normalise state (array, id unique legacy, ou vide) → ids uniques connus */
export function normalizeAddonIds(raw, catalog) {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const known = new Set(catalog.map((item) => item.id));
  const out = [];
  list.forEach((id) => {
    if (known.has(id) && !out.includes(id)) out.push(id);
  });
  return out;
}

export function resolveDigitalExtras(ids) {
  return normalizeAddonIds(ids, DIGITAL_EXTRAS)
    .map((id) => resolveDigitalExtra(id))
    .filter(Boolean);
}

export function resolveDigitalSections(ids) {
  return normalizeAddonIds(ids, DIGITAL_SECTIONS)
    .map((id) => resolveDigitalSection(id))
    .filter(Boolean);
}

export function toggleAddonId(ids, id) {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}
