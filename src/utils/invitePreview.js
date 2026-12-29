import { getOrderFormSchema } from "../data/digital/orderFormSchema";
import { getDigitalInviteTemplateSample } from "../templates/digitalInviteTemplates";
import { buildInvite } from "./inviteFromOrder";

/**
 * KAN-9: the couple's own invitation before paying.
 *
 * The preview is built exactly like the published invitation (inviteFromOrder.js),
 * so what they see is what they get. Required fields still empty show the
 * template's demo text instead, followed by DEMO_MARK (invisible) so the preview
 * page can fade it without knowing anything about the template.
 */
export const DEMO_MARK = "\u2063";

// Dates, times, links and photos are parsed by the templates: they can't carry a mark
const MARKABLE_TYPES = ["text", "textarea", "address"];

function demoValue(sample, key) {
  if (key === "partner1" || key === "partner2") {
    const names = String(sample.coupleNames || "").split("&");
    return (key === "partner1" ? names[0] : names[1])?.trim() || undefined;
  }
  const value = sample[key] ?? sample.texts?.[key] ?? sample.media?.[key];
  return typeof value === "string" && value.trim() ? value : undefined;
}

/**
 * values: the order form values, filled or not.
 * Returns the invite to render and the share of fields filled in (analytics).
 */
export function buildPreviewInvite(templateId, values = {}, locale = "fr") {
  const schema = getOrderFormSchema(templateId);
  const sample = getDigitalInviteTemplateSample(templateId);
  const data = {};
  let filled = 0;

  schema.forEach((field) => {
    const value = typeof values[field.key] === "string" ? values[field.key].trim() : "";
    if (value) {
      data[field.key] = value;
      filled += 1;
      return;
    }
    // Optional fields stay empty: the preview shows what will be published
    if (!field.required) return;
    const demo = demoValue(sample, field.key);
    if (demo === undefined) return;
    data[field.key] = MARKABLE_TYPES.includes(field.type) ? `${demo}${DEMO_MARK}` : demo;
  });

  // buildInvite writes "A & B": a missing name falls back to the template's own
  ["partner1", "partner2"].forEach((key) => {
    if (!data[key]) data[key] = DEMO_MARK;
  });

  return {
    invite: { ...buildInvite({ templateId, data, locale }), status: "preview" },
    filledRatio: schema.length ? Math.round((filled / schema.length) * 100) / 100 : 1,
    complete: schema.every((f) => !f.required || String(values[f.key] || "").trim()),
  };
}

/* ---- Talking to the preview frame (same origin only) ---- */

/** Not linked anywhere and shows nothing on its own: the data only comes from the parent page. */
export const PREVIEW_FRAME_PATH = "/apercu-invitation";
export const PREVIEW_MSG = {
  ready: "lw-preview:ready",
  data: "lw-preview:data",
  replay: "lw-preview:replay",
};
