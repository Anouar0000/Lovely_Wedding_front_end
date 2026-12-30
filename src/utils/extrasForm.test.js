import { getOrderFormSchema } from "../data/digital/orderFormSchema";
import {
  EMPTY_FORM,
  coreFields,
  readExtrasDraft,
  saveExtrasDraft,
  templateFields,
  toOrder,
  toTemplateValues,
  validateExtrasForm,
} from "./extrasForm";

const TODAY = "2026-12-29";
const form = (changes = {}) => ({
  ...EMPTY_FORM,
  brideName: "Lina",
  groomName: "Sami",
  brideLastName: " Ben Ali ",
  eventDate: "2027-06-19",
  eventTime: "19:30",
  venueName: "Dar Zarrouk",
  whatsapp: "+216 20 123 456",
  ...changes,
});

test("design fields land on each template's own keys", () => {
  const celestial = getOrderFormSchema("celestial");
  expect(coreFields(celestial).eventTime.key).toBe("eventTime");
  expect(toTemplateValues(celestial, form(), true)).toMatchObject({
    partner1: "Lina",
    partner2: "Sami",
    eventDate: "2027-06-19",
    eventTime: "19:30",
    venueName: "Dar Zarrouk",
  });
  const majestic = getOrderFormSchema("majestic-white");
  expect(toTemplateValues(majestic, form(), true).celebration1Title).toBe("Dar Zarrouk");
});

test("the extra block asks only for what the design doesn't have", () => {
  const keys = templateFields(getOrderFormSchema("brezza-marina")).map((f) => f.key);
  expect(keys).toEqual(["mapUrl", "rsvpDeadline", "heroQuote", "ourStoryText", "dressCodeText", "storyPhoto"]);
});

test("Essentiel: invitation data plus details the template doesn't show", () => {
  const schema = getOrderFormSchema("bridgerton"); // no time, no venue name
  const { invitationData, details } = toOrder(schema, form({ extra: { heroQuote: " Enfin " } }), true);
  expect(invitationData).toEqual({
    partner1: "Lina",
    partner2: "Sami",
    eventDate: "2027-06-19",
    heroQuote: "Enfin",
  });
  expect(details).toMatchObject({
    partner1LastName: "Ben Ali",
    eventTime: "19:30",
    venue: "Dar Zarrouk",
    whatsapp: "+216 20 123 456",
    extraCeremonies: [],
  });
});

test("Signature: template extras ignored, long venue kept for the designer", () => {
  const schema = getOrderFormSchema("majestic-white");
  const venue = "Club Nautique de Sidi Bou Saïd, salle des fêtes";
  const { invitationData, details } = toOrder(
    schema,
    form({ venueName: venue, extra: { storyText: "x" }, extraCeremonies: [{ id: 1, type: "Henné", date: "", time: "", venue: "" }, { id: 2, type: " ", date: "", time: "", venue: "" }] }),
    false
  );
  expect(invitationData).toEqual({ partner1: "Lina", partner2: "Sami", eventDate: "2027-06-19" });
  expect(details.venue).toBe(venue);
  expect(details.eventTime).toBe("19:30");
  expect(details.extraCeremonies).toEqual([{ type: "Henné", date: "", time: "", venue: "" }]);
});

test("validation: Essentiel needs the whole template, other plans the couple and the date", () => {
  const schema = getOrderFormSchema("brezza-marina");
  expect(validateExtrasForm(schema, form(), true, TODAY)).toEqual({
    "x:storyPhoto": { key: "error.required" },
  });
  expect(validateExtrasForm(schema, form(), false, TODAY)).toEqual({});
  const errors = validateExtrasForm(schema, form({ brideName: "", eventDate: "2026-01-01" }), false, TODAY);
  expect(errors.brideName.key).toBe("error.required");
  expect(errors.eventDate.key).toBe("error.date_past");
  expect(validateExtrasForm(schema, form({ extra: { mapUrl: "maps" } }), true, TODAY)["x:mapUrl"].key).toBe(
    "error.url_invalid"
  );
});

describe("draft", () => {
  beforeEach(() => window.localStorage.clear());

  test("comes back as it was left", () => {
    const saved = form({ extra: { heroQuote: "Enfin" }, extraCeremonies: [{ id: 9, type: "Henné", date: "", time: "", venue: "" }] });
    saveExtrasDraft("bridgerton", { form: saved, packId: "signature", extraIds: ["monogram"] });
    const draft = readExtrasDraft("bridgerton");
    expect(draft.packId).toBe("signature");
    expect(draft.extraIds).toEqual(["monogram"]);
    expect(draft.form.brideName).toBe("Lina");
    expect(draft.form.extra).toEqual({ heroQuote: "Enfin" });
    expect(draft.form.extraCeremonies[0]).toMatchObject({ type: "Henné" });
    expect(readExtrasDraft("celestial")).toBeNull();
  });

  test("ignores a corrupted or old-format draft", () => {
    window.localStorage.setItem("order_draft_celestial", "{oops");
    expect(readExtrasDraft("celestial")).toBeNull();
    window.localStorage.setItem("order_draft_celestial", JSON.stringify({ values: { partner1: "A" } }));
    expect(readExtrasDraft("celestial")).toBeNull();
  });
});
