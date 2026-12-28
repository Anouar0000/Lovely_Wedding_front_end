/** Checkout state kept on the device, so it survives the trip to the payment page. */
export const CHECKOUT_PATH = "/commande/paiement";
export const confirmationPath = (orderId) => `/commande/confirmation/${orderId}`;

const CHECKOUT_KEY = "lw-checkout";

/** { slug, planId, extraIds, contact?, consent?, orderId?, fingerprint? } */
export function readCheckout() {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(CHECKOUT_KEY));
    return saved?.slug && Array.isArray(saved.extraIds) ? saved : null;
  } catch {
    return null;
  }
}

/** Merges with what is already saved. */
export function saveCheckout(changes) {
  try {
    window.sessionStorage.setItem(
      CHECKOUT_KEY,
      JSON.stringify({ ...readCheckout(), ...changes })
    );
  } catch {
    /* storage blocked: checkout still works until the page is left */
  }
}

export function clearCheckout() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Runs once per order on this device (analytics, draft clean-up), even after a reload. */
export function oncePerOrder(orderId, step, run) {
  const key = `lw-order-${step}-${orderId}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    /* storage blocked: may run again after a reload */
  }
  run();
}

function randomId() {
  if (window.crypto.randomUUID) return window.crypto.randomUUID();
  // http:// on a local network: randomUUID is missing there
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] % 16) + 64;
  bytes[8] = (bytes[8] % 64) + 128;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = (h * 33 + text.charCodeAt(i)) % 4294967296;
  return `${text.length}-${h.toString(36)}`;
}

/**
 * Same order content → same ID, so paying again never creates a second order.
 * Any change → new ID: an order never changes once it has been sent.
 */
export function orderIdFor(content) {
  const fingerprint = hash(JSON.stringify(content));
  const saved = readCheckout();
  if (saved?.orderId && saved.fingerprint === fingerprint) return saved.orderId;
  const orderId = randomId();
  saveCheckout({ orderId, fingerprint });
  return orderId;
}

/* ---- Contact details ---- */

const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

/** "20 123 456", "00216…" or "+33 6…" → "+…"; null when invalid. */
export function normalizePhone(raw) {
  const compact = raw.replace(/[\s.()-]/g, "").replace(/^00/, "+");
  if (/^\d{8}$/.test(compact)) return `+216${compact}`; // Tunisian number
  if (compact.startsWith("+216")) return /^\+216\d{8}$/.test(compact) ? compact : null;
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact : null;
}

/** Returns null or the key of the message to show. */
export function validateContactField(name, value) {
  const text = value.trim();
  if (!text) return "error.required";
  if (name === "email" && !EMAIL.test(text)) return "error.email_invalid";
  if (name === "phone" && !normalizePhone(text)) return "error.phone_invalid";
  return null;
}
