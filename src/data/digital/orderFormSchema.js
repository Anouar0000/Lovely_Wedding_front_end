/**
 * Placeholders each template asks the couple to fill in (KAN-7).
 * Field: { key, type, labelKey, required, maxLength, group }
 * type: text | textarea | date | time | address | url | image
 *
 * A key is the one the template already reads from its invite data, except:
 *  - partner1 / partner2 → coupleNames ("A & B")
 *  - sidi-bousaid venueName / time → last `timeline` entry
 * Only ask for what the template displays, and keep maxLength close to the
 * length of its demo text: the text boxes are fixed in the designs.
 *
 * A photo is required where the template can't hide that section: the demo
 * photo of another couple would be published instead (functions/inviteFromOrder.js).
 *
 * After a change, update functions/orderFormSchema.json too (the server checks
 * orders with it, and orderForm.test.js compares the two).
 */
export const FIELD_GROUPS = ["couple", "date", "venue", "rsvp", "message"];

const FIELDS = {
  partner1: { type: "text", group: "couple", required: true, maxLength: 14 },
  partner2: { type: "text", group: "couple", required: true, maxLength: 14 },
  photo: { type: "image", group: "couple" },
  eventDate: { type: "date", group: "date", required: true },
  time: { type: "time", group: "date", required: true },
  venueName: { type: "text", group: "venue", required: true, maxLength: 32 },
  city: { type: "text", group: "venue", required: true, maxLength: 24 },
  address: { type: "address", group: "venue", required: true, maxLength: 60 },
  mapUrl: { type: "url", group: "venue", maxLength: 500 },
  rsvpDeadline: { type: "date", group: "rsvp" },
  quote: { type: "textarea", group: "message", maxLength: 80 },
  storyText: { type: "textarea", group: "message", maxLength: 180 },
  dressCode: { type: "textarea", group: "message", maxLength: 70 },
};

/** field("address", { key: "venueDetails" }) reuses the definition and label of "address". */
function field(name, overrides = {}) {
  return { key: name, labelKey: `field.${name}`, required: false, ...FIELDS[name], ...overrides };
}

const COUPLE_AND_DATE = [field("partner1"), field("partner2"), field("eventDate")];

const ORDER_FORM_SCHEMAS = {
  "sidi-bousaid": [
    ...COUPLE_AND_DATE,
    field("time"),
    field("venueName", { maxLength: 24 }),
    field("mapUrl"),
    field("dressCode", { key: "dressCodeText" }),
    field("photo", { key: "storyPhoto" }),
  ],
  "dolce-vita": [
    ...COUPLE_AND_DATE,
    field("time"),
    field("venueName"),
    field("city", { key: "locationLabel" }),
    field("quote", { key: "introText", maxLength: 100 }),
    field("photo", { key: "portraitPhoto" }),
  ],
  bridgerton: [
    ...COUPLE_AND_DATE,
    field("address", { key: "venueDetails" }),
    field("rsvpDeadline"),
    field("quote", { key: "heroQuote", maxLength: 30 }),
    field("dressCode", { key: "dressCodeText" }),
    field("photo", { key: "heroPhoto" }),
  ],
  "majestic-white": [
    ...COUPLE_AND_DATE,
    field("venueName", { key: "celebration1Title", maxLength: 24 }),
    field("address", { key: "celebration1Address", maxLength: 40 }),
    field("mapUrl", { key: "celebration1MapUrl" }),
    field("storyText"),
    field("photo", { key: "storyPhoto" }),
  ],
  "club-capri": [
    ...COUPLE_AND_DATE,
    field("time"),
    field("address", { key: "celebrationAddress1", maxLength: 45 }),
    field("rsvpDeadline"),
    field("quote", { key: "inviteText", maxLength: 70 }),
    field("dressCode", { maxLength: 24 }),
    field("photo", { key: "celebrationPhoto1" }),
  ],
  "sakura-koi": [
    ...COUPLE_AND_DATE,
    field("time"),
    field("venueName"),
    field("mapUrl"),
    field("storyText", { maxLength: 90 }),
    field("photo", { key: "storyPhotoLeft" }),
  ],
  "brezza-marina": [
    ...COUPLE_AND_DATE,
    field("venueName"),
    field("mapUrl"),
    field("rsvpDeadline"),
    field("quote", { key: "heroQuote", maxLength: 85 }),
    field("storyText", { key: "ourStoryText", maxLength: 70 }),
    field("dressCode", { key: "dressCodeText" }),
    field("photo", { key: "storyPhoto", required: true }),
  ],
  celestial: [
    ...COUPLE_AND_DATE,
    field("time", { key: "eventTime" }),
    field("venueName"),
    field("mapUrl"),
    field("storyText", { key: "principlesP1" }),
    field("photo", { key: "storyPhoto", required: true }),
  ],
  "roaring-20s": [
    ...COUPLE_AND_DATE,
    field("time"),
    field("venueName"),
    field("city"),
    field("address", { key: "venueAddress", maxLength: 40 }),
    field("mapUrl"),
    field("storyText"),
    field("dressCode", { key: "dresscodeText" }),
  ],
};

export function getOrderFormSchema(templateId) {
  return ORDER_FORM_SCHEMAS[templateId] || [];
}
