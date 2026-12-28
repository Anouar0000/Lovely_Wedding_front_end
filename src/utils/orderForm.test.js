import fs from "fs";
import path from "path";
import { DIGITAL_EXTRAS, DIGITAL_PACKS, getOrderFormExtras } from "../data/digital/orderAddons";
import { FIELD_GROUPS, getOrderFormSchema } from "../data/digital/orderFormSchema";
import { STRINGS } from "../i18n/strings";
import {
  readOrderDraft,
  saveOrderDraft,
  todayIso,
  toInvitationData,
  validateForm,
} from "./orderForm";

const PAGES = {
  "sidi-bousaid": "SidiBouSaid",
  "dolce-vita": "DolceVita",
  bridgerton: "Bridgerton",
  "majestic-white": "MajesticWhite",
  "club-capri": "ClubCapri",
  "sakura-koi": "SakuraKoi",
  "brezza-marina": "BrezzaMarina",
  celestial: "Celestial",
  "roaring-20s": "Roaring20s",
};

test.each(Object.entries(PAGES))("%s: only asks for data the template renders", (id, page) => {
  const schema = getOrderFormSchema(id);
  const source = fs.readFileSync(path.join(__dirname, `../pages/${page}InvitePage.jsx`), "utf8");
  // Documented in orderFormSchema.js
  const mapped = ["partner1", "partner2"];
  if (id === "sidi-bousaid") mapped.push("venueName", "time");

  expect(schema.length).toBeGreaterThan(0);
  expect(new Set(schema.map((f) => f.key)).size).toBe(schema.length);
  schema.forEach((f) => {
    expect(FIELD_GROUPS).toContain(f.group);
    expect(STRINGS.fr[f.labelKey]).toBeTruthy();
    expect(STRINGS.en[f.labelKey]).toBeTruthy();
    expect(Boolean(f.maxLength)).toBe(["text", "textarea", "address", "url"].includes(f.type));
  });
  schema
    .filter((f) => !mapped.includes(f.key))
    .forEach((f) => expect(source).toContain(f.key));
});

test("every extra has a name and description in both languages", () => {
  DIGITAL_EXTRAS.forEach(({ id }) =>
    ["fr", "en"].forEach((lang) => {
      expect(STRINGS[lang][`extra.${id}.name`]).toBeTruthy();
      expect(STRINGS[lang][`extra.${id}.description`]).toBeTruthy();
    })
  );
});

test("express delivery is not sold with a self-serve pack", () => {
  const ids = (pack) => getOrderFormExtras(pack).map((e) => e.id);
  expect(ids(DIGITAL_PACKS.essentiel)).not.toContain("express");
  expect(ids(DIGITAL_PACKS.signature)).toContain("express");
});

describe("validation", () => {
  const schema = getOrderFormSchema("brezza-marina");
  const valid = { partner1: "Lina", partner2: "Sami", eventDate: "2027-06-15", venueName: "Dar", storyPhoto: "data:image/jpeg;base64,AAAA" };
  const check = (extra) => validateForm(schema, { ...valid, ...extra }, "2026-12-16");

  test("accepts a complete form, today included", () => {
    expect(check({})).toEqual({});
    expect(check({ eventDate: "2026-12-16" })).toEqual({});
  });

  test("rejects empty, too long, past and malformed values", () => {
    expect(check({ partner1: "  " }).partner1.key).toBe("error.required");
    expect(check({ partner1: "x".repeat(15) }).partner1).toEqual({
      key: "error.max_length",
      values: { max: 14 },
    });
    expect(check({ eventDate: "2026-12-15" }).eventDate.key).toBe("error.date_past");
    ["maps", "ftp://maps"].forEach((mapUrl) =>
      expect(check({ mapUrl }).mapUrl.key).toBe("error.url_invalid")
    );
  });

  test("RSVP deadline must be before the wedding", () => {
    expect(check({ rsvpDeadline: "2027-06-14" })).toEqual({});
    ["2027-06-15", "2027-07-01"].forEach((rsvpDeadline) =>
      expect(check({ rsvpDeadline }).rsvpDeadline.key).toBe("error.rsvp_after_wedding")
    );
  });

  test("today uses the local calendar day", () => {
    expect(todayIso(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });
});

describe("draft", () => {
  const schema = getOrderFormSchema("celestial");
  beforeEach(() => window.localStorage.clear());

  test("restores known fields and extras only", () => {
    saveOrderDraft("celestial", schema, { partner1: "Lina", old: "x" }, ["gift", "gone"]);
    expect(readOrderDraft("celestial", schema, ["gift"])).toEqual({
      values: { partner1: "Lina" },
      extraIds: ["gift"],
    });
    expect(readOrderDraft("bridgerton", schema, ["gift"])).toBeNull();
  });

  test("ignores a corrupted draft", () => {
    window.localStorage.setItem("order_draft_celestial", "{oops");
    expect(readOrderDraft("celestial", schema, [])).toBeNull();
  });

  test("invitation data drops empty values", () => {
    expect(toInvitationData(schema, { partner1: " Lina ", partner2: "" })).toEqual({
      partner1: "Lina",
    });
  });
});

test("the server checks orders with the same fields as the form", () => {
  const file = path.join(__dirname, "../../functions/orderFormSchema.json");
  const server = JSON.parse(fs.readFileSync(file, "utf8"));
  const form = Object.fromEntries(
    Object.keys(PAGES).map((id) => [
      id,
      getOrderFormSchema(id).map(({ key, type, required, maxLength }) => ({
        key,
        type,
        required,
        ...(maxLength ? { maxLength } : {}),
      })),
    ])
  );
  expect(server).toEqual(form);
});
