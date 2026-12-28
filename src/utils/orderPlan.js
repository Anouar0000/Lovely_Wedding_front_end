import { DIGITAL_PACKS } from "../data/digital/orderAddons";

/** The `plan` URL param is the source of truth for the chosen pack (KAN-6). */
export const PLAN_PARAM = "plan";
export const DEFAULT_PLAN = "essentiel";

const ENTRY_POINT_KEY = "lw-entry-point";
const ENTRY_POINTS = ["pricing", "gallery"];

/** Unknown, missing or inactive plan → Essentiel. */
export function resolvePlanId(raw) {
  const plan = Object.values(DIGITAL_PACKS).find((p) => p.id === raw);
  return plan?.isActive ? plan.id : DEFAULT_PLAN;
}

/** Adds the plan to an internal path; leaves the path alone when there is none. */
export function withPlan(path, planId) {
  return planId ? `${path}?${PLAN_PARAM}=${encodeURIComponent(planId)}` : path;
}

export function orderFormPath(slug, planId) {
  return withPlan(`/invitations-digital/${slug}/commander`, planId);
}

export function saveEntryPoint(entryPoint) {
  try {
    window.sessionStorage.setItem(ENTRY_POINT_KEY, entryPoint);
  } catch {
    /* storage blocked: analytics falls back to "gallery" */
  }
}

/**
 * Entry point for analytics. Without a plan in the URL, the couple did not come
 * from the pricing page, so any older "pricing" value is replaced.
 */
export function resolveEntryPoint(hasPlanParam) {
  if (!hasPlanParam) {
    saveEntryPoint("gallery");
    return "gallery";
  }
  try {
    const saved = window.sessionStorage.getItem(ENTRY_POINT_KEY);
    return ENTRY_POINTS.includes(saved) ? saved : "gallery";
  } catch {
    return "gallery";
  }
}
