import fs from "fs";
import path from "path";
import { getOrderFormSchema } from "../data/digital/orderFormSchema";
import { buildInvite, TEMPLATE_IDS } from "./inviteFromOrder";
import { buildPreviewInvite, DEMO_MARK } from "./invitePreview";

const FILLED = {
  text: "Lina",
  textarea: "Notre histoire",
  address: "12 rue de la Mer, Tunis",
  date: "2027-06-19",
  time: "19:30",
  url: "https://maps.example.com/x",
  image: "data:image/png;base64,AAAA",
};

const filledValues = (templateId) =>
  Object.fromEntries(
    getOrderFormSchema(templateId).map((f) => [
      f.key,
      f.key === "rsvpDeadline" ? "2027-05-01" : FILLED[f.type],
    ])
  );

test("the browser builds invitations with the same code as the server", () => {
  const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8").replace(/\r\n/g, "\n");
  expect(read("inviteFromOrder.js")).toBe(read("../../functions/inviteFromOrder.js"));
});

describe.each(TEMPLATE_IDS)("%s", (templateId) => {
  test("filled in: the preview is exactly the invitation that will be published", () => {
    const values = filledValues(templateId);
    const { invite, filledRatio, complete } = buildPreviewInvite(templateId, values);
    const published = buildInvite({ templateId, data: values });
    expect({ ...invite, status: published.status }).toEqual(published);
    expect(JSON.stringify(invite)).not.toContain(DEMO_MARK);
    expect(filledRatio).toBe(1);
    expect(complete).toBe(true);
  });

  test("empty: required texts show marked demo text, optional ones stay empty", () => {
    const { invite, filledRatio, complete } = buildPreviewInvite(templateId, {});
    expect(filledRatio).toBe(0);
    expect(complete).toBe(false);
    // The couple's names are always required
    expect(invite.coupleNames).toContain(DEMO_MARK);
    getOrderFormSchema(templateId)
      .filter((f) => !f.required && invite[f.key] !== undefined)
      .forEach((f) => expect(String(invite[f.key])).not.toContain(DEMO_MARK));
  });
});

test("only the fields still empty are marked", () => {
  const { invite } = buildPreviewInvite("roaring-20s", { partner1: "Lina" });
  expect(invite.coupleNames.startsWith("Lina & ")).toBe(true);
  expect(invite.coupleNames.endsWith(DEMO_MARK)).toBe(true);
  expect(invite.venueName).toContain(DEMO_MARK);
});

test("dates and times are never marked: templates parse them", () => {
  const { invite } = buildPreviewInvite("sidi-bousaid", {});
  expect(String(invite.eventDate || "")).not.toContain(DEMO_MARK);
  expect(JSON.stringify(invite.timeline)).not.toMatch(/\d{2}:\d{2}\u2063/);
});

test.each(TEMPLATE_IDS)("%s: an empty form shows the demo couple, faded", (templateId) => {
  const { invite } = buildPreviewInvite(templateId, {});
  const [first, second] = invite.coupleNames.split("&").map((s) => s.replace(DEMO_MARK, "").trim());
  expect(first).toBeTruthy();
  expect(second).toBeTruthy();
});
