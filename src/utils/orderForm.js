/** Today as YYYY-MM-DD in the visitor's time zone (same format as date inputs). */
export function todayIso(now = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isHttpUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Returns null, or { key, values } describing the string to show. */
export function validateField(field, values, today = todayIso()) {
  const value = (values[field.key] || "").trim();
  if (!value) return field.required ? { key: "error.required" } : null;
  if (field.maxLength && value.length > field.maxLength) {
    return { key: "error.max_length", values: { max: field.maxLength } };
  }
  if (field.type === "url" && !isHttpUrl(value)) return { key: "error.url_invalid" };
  if (field.key === "eventDate" && value < today) return { key: "error.date_past" };
  if (field.key === "rsvpDeadline" && values.eventDate && value >= values.eventDate) {
    return { key: "error.rsvp_after_wedding" };
  }
  return null;
}

/** { [fieldKey]: error } for invalid fields only. */
export function validateForm(schema, values, today) {
  const errors = {};
  schema.forEach((field) => {
    const error = validateField(field, values, today);
    if (error) errors[field.key] = error;
  });
  return errors;
}

/** invitation_data: filled-in values only, trimmed, keyed by placeholder key. */
export function toInvitationData(schema, values) {
  const data = {};
  schema.forEach(({ key }) => {
    const value = (values[key] || "").trim();
    if (value) data[key] = value;
  });
  return data;
}

/* ---- Draft kept on the device ---- */

const draftKey = (slug) => `order_draft_${slug}`;

export function readOrderDraft(slug, schema, knownExtraIds) {
  try {
    const raw = JSON.parse(window.localStorage.getItem(draftKey(slug)));
    if (!raw) return null;
    const values = {};
    schema.forEach(({ key }) => {
      const value = raw.values?.[key];
      if (typeof value === "string" && value) values[key] = value;
    });
    const savedExtras = Array.isArray(raw.extraIds) ? raw.extraIds : [];
    const extraIds = knownExtraIds.filter((id) => savedExtras.includes(id));
    return Object.keys(values).length || extraIds.length ? { values, extraIds } : null;
  } catch {
    return null;
  }
}

export function saveOrderDraft(slug, schema, values, extraIds) {
  const write = (v) =>
    window.localStorage.setItem(draftKey(slug), JSON.stringify({ values: v, extraIds }));
  try {
    write(values);
  } catch {
    // Storage full: photos are the heavy part, keep the texts at least
    try {
      const texts = { ...values };
      schema.filter((f) => f.type === "image").forEach((f) => delete texts[f.key]);
      write(texts);
    } catch {
      /* storage blocked: the form still works, without a draft */
    }
  }
}

/** To call once the payment has succeeded (KAN-8). */
export function clearOrderDraft(slug) {
  try {
    window.localStorage.removeItem(draftKey(slug));
  } catch {
    /* nothing to clear */
  }
}
