/** UI strings by key. `{name}` placeholders are filled in by translate(). */
export const STRINGS = {
  fr: {
    "gallery.plan_banner":
      "Vous avez choisi l'Essentiel. Il ne reste qu'à trouver le modèle qui vous ressemble.",
    "preview.cta.order": "Commander cette invitation",
    "preview.plan_reminder": "Essentiel · {price} DT · En ligne en quelques minutes",
    "order.title": "Personnalisez votre invitation",
    "order.summary.template": "Modèle",
    "order.back_to_preview": "Revenir au modèle",
  },
  en: {
    "gallery.plan_banner": "You've chosen Essentiel. Pick the template you love.",
    "preview.cta.order": "Order this invitation",
    "preview.plan_reminder": "Essentiel · {price} DT · Online in minutes",
    "order.title": "Make it yours",
    "order.summary.template": "Template",
    "order.back_to_preview": "Back to the template",
  },
};

export const DEFAULT_LANGUAGE = "fr";

/** Languages without strings yet (e.g. Arabic) fall back to French. */
export function translate(lang, key, values = {}) {
  const text = STRINGS[lang]?.[key] ?? STRINGS[DEFAULT_LANGUAGE][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    values[name] === undefined ? match : String(values[name])
  );
}
