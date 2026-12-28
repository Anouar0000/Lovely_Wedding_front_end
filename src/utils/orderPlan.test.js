import { DIGITAL_PACKS } from "../data/digital/orderAddons";
import { STRINGS, translate } from "../i18n/strings";
import {
  orderFormPath,
  resolveEntryPoint,
  resolvePlanId,
  saveEntryPoint,
  withPlan,
} from "./orderPlan";

beforeEach(() => window.sessionStorage.clear());

test("keeps active plans and falls back to Essentiel otherwise", () => {
  expect(resolvePlanId("signature")).toBe("signature");
  [null, "", "gold", "constructor", "ESSENTIEL"].forEach((raw) =>
    expect(resolvePlanId(raw)).toBe("essentiel")
  );
});

test("an inactive plan falls back to Essentiel", () => {
  DIGITAL_PACKS.signature.isActive = false;
  try {
    expect(resolvePlanId("signature")).toBe("essentiel");
  } finally {
    DIGITAL_PACKS.signature.isActive = true;
  }
});

test("builds plan links", () => {
  expect(withPlan("/invitations-digital", null)).toBe("/invitations-digital");
  expect(orderFormPath("celestial", "essentiel")).toBe(
    "/invitations-digital/celestial/commander?plan=essentiel"
  );
});

test("entry point is pricing only while the plan is carried in the URL", () => {
  saveEntryPoint("pricing");
  expect(resolveEntryPoint(true)).toBe("pricing");
  expect(resolveEntryPoint(false)).toBe("gallery");
  expect(resolveEntryPoint(true)).toBe("gallery");
});

test("every string exists in FR and EN; other languages use FR", () => {
  expect(Object.keys(STRINGS.en).sort()).toEqual(Object.keys(STRINGS.fr).sort());
  expect(translate("en", "preview.plan_reminder", { price: 99 })).toBe(
    "Essentiel · 99 DT · Online in minutes"
  );
  expect(translate("ar", "preview.cta.order")).toBe("Commander cette invitation");
});
