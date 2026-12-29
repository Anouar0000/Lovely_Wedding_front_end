/**
 * Step 2 (extras page) ↔ order data.
 * The page keeps the design's own fields (bride, groom, date, time, venue…).
 * The ones a template displays go to invitation_data under the template's key;
 * the rest goes to `details`, for the designer.
 */
import { todayIso, validateField } from "./orderForm";

/** Design field → schema label it fills (keys differ per template, labels don't). */
const CORE = {
  brideName: "field.partner1",
  groomName: "field.partner2",
  eventDate: "field.eventDate",
  eventTime: "field.time",
  venueName: "field.venueName",
};
const CORE_LABELS = Object.values(CORE);

// Same as functions/validateOrder.js
const DESIGNER_REQUIRED = ["partner1", "partner2", "eventDate"];
const MAX_CEREMONIES = 6;

export const EMPTY_FORM = {
  brideName: "",
  groomName: "",
  brideLastName: "",
  groomLastName: "",
  eventDate: "",
  ceremonyType: "",
  eventTime: "",
  venueName: "",
  whatsapp: "",
  email: "",
  extraCeremonies: [],
  extra: {},
};

export { MAX_CEREMONIES };

/** { brideName: schemaField | undefined, … } */
export function coreFields(schema) {
  const out = {};
  Object.entries(CORE).forEach(([name, labelKey]) => {
    out[name] = schema.find((f) => f.labelKey === labelKey);
  });
  return out;
}

/** Fields the design doesn't have: asked in a second block, Essentiel only. */
export function templateFields(schema) {
  return schema.filter((f) => !CORE_LABELS.includes(f.labelKey));
}

/** Schema rules for this plan: Signature / Sur Mesure only need the couple and the date. */
export function rulesFor(schema, selfServe) {
  return selfServe
    ? schema
    : schema.map((f) => ({ ...f, required: DESIGNER_REQUIRED.includes(f.key) }));
}

/** Values keyed by schema key, as the templates (and the preview) read them. */
export function toTemplateValues(schema, form, selfServe) {
  const values = {};
  const core = coreFields(schema);
  Object.entries(core).forEach(([name, field]) => {
    if (field) values[field.key] = form[name] || "";
  });
  if (selfServe) {
    templateFields(schema).forEach((f) => {
      if (form.extra?.[f.key]) values[f.key] = form.extra[f.key];
    });
  }
  return values;
}

/** { invitationData, details } as startEssentielCheckout expects them. */
export function toOrder(schema, form, selfServe) {
  const values = toTemplateValues(schema, form, selfServe);
  const invitationData = {};
  rulesFor(schema, selfServe).forEach((f) => {
    const value = (values[f.key] || "").trim();
    // A designer reads a long venue from `details`; the template box would be too small
    if (!value || (f.maxLength && value.length > f.maxLength)) return;
    invitationData[f.key] = value;
  });
  const core = coreFields(schema);
  const keepAll = !selfServe;
  const details = {
    partner1LastName: form.brideLastName.trim(),
    partner2LastName: form.groomLastName.trim(),
    ceremonyType: form.ceremonyType.trim(),
    eventTime: keepAll || !core.eventTime ? form.eventTime.trim() : "",
    venue: keepAll || !core.venueName ? form.venueName.trim() : "",
    whatsapp: form.whatsapp.trim(),
    extraCeremonies: form.extraCeremonies
      .slice(0, MAX_CEREMONIES)
      .map(({ type, date, time, venue }) => ({
        type: type.trim(),
        date: date.trim(),
        time: time.trim(),
        venue: venue.trim(),
      }))
      .filter((c) => c.type || c.date || c.time || c.venue),
  };
  return { invitationData, details };
}

/** Errors keyed by input name: a design field name, or `x:<schema key>`. */
export function validateExtrasForm(schema, form, selfServe, today = todayIso()) {
  const values = toTemplateValues(schema, form, selfServe);
  const rules = rulesFor(schema, selfServe);
  const core = coreFields(schema);
  const errors = {};
  const nameOf = (field) =>
    Object.keys(core).find((name) => core[name]?.key === field.key) || `x:${field.key}`;
  rules.forEach((field) => {
    if (!selfServe && !DESIGNER_REQUIRED.includes(field.key)) return;
    const error = validateField(field, values, today);
    if (error) errors[nameOf(field)] = error;
  });
  return errors;
}

/* ---- Draft kept on the device (same key as the KAN-7 form, cleared once paid) ---- */

const draftKey = (slug) => `order_draft_${slug}`;
const STRING_KEYS = Object.keys(EMPTY_FORM).filter((k) => typeof EMPTY_FORM[k] === "string");

export function readExtrasDraft(slug) {
  try {
    const raw = JSON.parse(window.localStorage.getItem(draftKey(slug)));
    if (!raw?.form) return null;
    const form = { ...EMPTY_FORM, extra: {} };
    STRING_KEYS.forEach((k) => {
      if (typeof raw.form[k] === "string") form[k] = raw.form[k];
    });
    Object.entries(raw.form.extra || {}).forEach(([k, v]) => {
      if (typeof v === "string") form.extra[k] = v;
    });
    form.extraCeremonies = (Array.isArray(raw.form.extraCeremonies) ? raw.form.extraCeremonies : [])
      .slice(0, MAX_CEREMONIES)
      .map((c, i) => ({
        id: i + 1,
        date: String(c?.date || ""),
        type: String(c?.type || ""),
        time: String(c?.time || ""),
        venue: String(c?.venue || ""),
      }));
    return {
      form,
      packId: typeof raw.packId === "string" ? raw.packId : null,
      extraIds: Array.isArray(raw.extraIds) ? raw.extraIds.map(String) : null,
    };
  } catch {
    return null;
  }
}

export function saveExtrasDraft(slug, { form, packId, extraIds }) {
  const write = (f) =>
    window.localStorage.setItem(draftKey(slug), JSON.stringify({ form: f, packId, extraIds }));
  try {
    write(form);
  } catch {
    // Storage full: photos are the heavy part, keep the texts at least
    try {
      const texts = Object.entries(form.extra).filter(([, v]) => !v.startsWith("data:"));
      write({ ...form, extra: Object.fromEntries(texts) });
    } catch {
      /* storage blocked: the form still works, without a draft */
    }
  }
}
