/** Checks a self-serve order sent by the browser. Nothing from the client is trusted. */
const SCHEMAS = require("./orderFormSchema.json");

const MAX_IMAGE_CHARS = 700000; // same limit as compressImageToDataUrl
const IMAGE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const ORDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function fail(code, reason) {
  return Object.assign(new Error(reason), { code, reason });
}

const invalid = (reason) => fail("invalid-argument", reason);
const text = (value) => (typeof value === "string" ? value.trim() : "");

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isHttpUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// Essentiel is published automatically: everything the template needs is required.
// Signature and Sur Mesure are finished by a designer: only the couple and the date.
const PLANS = { essentiel: "self_serve", signature: "designer", "sur-mesure": "designer" };
const DESIGNER_REQUIRED = ["partner1", "partner2", "eventDate"];
const MAX_EXTRA_CEREMONIES = 6;

/** Known fields only, with the same rules as the form. */
function cleanInvitationData(templateId, raw, nowMs, selfServe = true) {
  const schema = Object.hasOwn(SCHEMAS, templateId) ? SCHEMAS[templateId] : null;
  if (!schema) throw invalid("unknown_template");

  const data = {};
  for (const { key, type, required: schemaRequired, maxLength } of schema) {
    const required = selfServe ? schemaRequired : DESIGNER_REQUIRED.includes(key);
    const value = text(raw?.[key]);
    if (!value) {
      if (required) throw invalid(`missing:${key}`);
      continue;
    }
    const valid =
      type === "image"
        ? value.length <= MAX_IMAGE_CHARS && IMAGE.test(value)
        : (!maxLength || value.length <= maxLength) &&
          (type !== "date" || isDate(value)) &&
          (type !== "time" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) &&
          (type !== "url" || isHttpUrl(value));
    if (!valid) throw invalid(`invalid:${key}`);
    data[key] = value;
  }

  // One day of margin: "today" depends on the couple's time zone
  if (data.eventDate < new Date(nowMs - DAY_MS).toISOString().slice(0, 10)) {
    throw invalid("invalid:eventDate");
  }
  if (data.rsvpDeadline && data.rsvpDeadline >= data.eventDate) {
    throw invalid("invalid:rsvpDeadline");
  }
  return data;
}

function cleanCustomer(raw) {
  const customer = {
    fullName: text(raw?.fullName),
    email: text(raw?.email).toLowerCase(),
    phone: text(raw?.phone),
  };
  if (!customer.fullName || customer.fullName.length > 120) throw invalid("invalid:fullName");
  if (customer.email.length > 200 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(customer.email)) {
    throw invalid("invalid:email");
  }
  if (!/^\+\d{8,15}$/.test(customer.phone)) throw invalid("invalid:phone");
  return customer;
}

/** Step 2 details the templates don't display, kept for the team (short texts only). */
function cleanDetails(raw) {
  const short = (value, max) => {
    const value2 = text(value);
    if (value2.length > max) throw invalid("invalid:details");
    return value2;
  };
  const details = {
    partner1LastName: short(raw?.partner1LastName, 40),
    partner2LastName: short(raw?.partner2LastName, 40),
    ceremonyType: short(raw?.ceremonyType, 60),
    eventTime: short(raw?.eventTime, 20),
    venue: short(raw?.venue, 80),
    whatsapp: short(raw?.whatsapp, 30),
  };
  const ceremonies = Array.isArray(raw?.extraCeremonies) ? raw.extraCeremonies : [];
  if (ceremonies.length > MAX_EXTRA_CEREMONIES) throw invalid("invalid:details");
  details.extraCeremonies = ceremonies
    .map((c) => ({
      type: short(c?.type, 60),
      date: short(c?.date, 40),
      time: short(c?.time, 20),
      venue: short(c?.venue, 80),
    }))
    .filter((c) => c.type || c.date || c.time || c.venue);
  return details;
}

function cleanOrder(raw, nowMs) {
  if (!ORDER_ID.test(raw?.orderId)) throw invalid("invalid:orderId");
  if (!Object.hasOwn(PLANS, raw.planId)) throw invalid("invalid:planId");
  if (raw.consent !== true) throw invalid("consent_required");
  const selfServe = PLANS[raw.planId] === "self_serve";

  const extraIds = Array.isArray(raw.extraIds) ? [...new Set(raw.extraIds.map(String))] : [];
  // Not offered with a pack that is online in minutes (getOrderFormExtras)
  if (selfServe && extraIds.includes("express")) throw invalid("invalid:extraIds");

  return {
    orderId: raw.orderId,
    templateId: raw.templateId,
    planId: raw.planId,
    extraIds,
    expectedTotal: Number(raw.expectedTotal),
    invitationData: cleanInvitationData(raw.templateId, raw.invitationData, nowMs, selfServe),
    details: cleanDetails(raw.details),
    selfServe,
    customer: cleanCustomer(raw.customer),
    locale: raw.locale === "en" ? "en" : "fr",
    entryPoint: raw.entryPoint === "pricing" ? "pricing" : "gallery",
  };
}

module.exports = { cleanOrder, fail, PLANS };
