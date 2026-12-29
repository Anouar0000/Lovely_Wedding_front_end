const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const { createEssentielService } = require("../essentiel");
const { isValidSignature } = require("../flouci");
const { buildInvite } = require("../inviteFromOrder");
const { fakeFirestore } = require("./fakeFirestore");
const { sampleData, TEMPLATE_IDS } = require("./samples");

const NOW = Date.parse("2027-01-10T12:00:00Z");
const ORDER_ID = "3f2b8c1e-5a6d-4e7f-8a9b-0c1d2e3f4a5b";
const CALLER = { uid: null, origin: "https://lovely-wedding-v2.web.app" };

const request = (changes = {}) => ({
  orderId: ORDER_ID,
  templateId: "celestial",
  planId: "essentiel",
  extraIds: ["gift"],
  expectedTotal: 134,
  invitationData: sampleData("celestial"),
  customer: { fullName: "Lina B", email: "Lina@Example.com", phone: "+21620123456" },
  locale: "fr",
  consent: true,
  ...changes,
});

function setup() {
  const db = fakeFirestore();
  const payments = {};
  const errors = [];
  const clock = { ms: NOW };
  const flouci = {
    async generatePayment({ amountMillimes, orderId }) {
      const paymentId = `pay-${Object.keys(payments).length + 1}`;
      payments[paymentId] = { status: "PENDING", amountMillimes, orderId };
      return { paymentId, link: `https://checkout.flouci.com/${paymentId}` };
    },
    verifyPayment: async (id) => payments[id] || null,
  };
  const service = createEssentielService({
    db,
    flouci,
    webhookUrl: "https://example.com/hook",
    now: () => clock.ms,
    log: { error: (message) => errors.push(message) },
  });
  const notify = (id, event = "payment.succeeded") => {
    payments[id].status = event === "payment.succeeded" ? "SUCCESS" : "FAILURE";
    return service.handleWebhook({
      event,
      payment_id: id,
      developer_tracking_id: payments[id].orderId,
    });
  };
  return { db, payments, errors, clock, flouci, service, notify, order: () => db.docs.get(`orders/${ORDER_ID}`) };
}

test("the order is priced on the server and opens one payment page", async () => {
  const t = setup();
  const result = await t.service.start(request(), CALLER);
  assert.equal(result.link, "https://checkout.flouci.com/pay-1");
  assert.equal(t.payments["pay-1"].amountMillimes, 134000);
  const order = t.order();
  assert.equal(order.status, "pending_payment");
  assert.equal(order.plan_price_snapshot, 99);
  assert.deepEqual(order.extras, [{ extra_id: "gift", price_snapshot: 35 }]);
  assert.equal(order.customer.email, "lina@example.com");
  assert.equal(t.db.all("digitalInvites").length, 0);
});

test("a total different from the one shown is refused before any charge", async () => {
  const t = setup();
  await assert.rejects(t.service.start(request({ expectedTotal: 1 }), CALLER), { reason: "price_changed" });
  assert.equal(t.db.docs.size, 0);
});

test("double tap: one order, one payment page", async () => {
  const t = setup();
  const results = await Promise.allSettled([
    t.service.start(request(), CALLER),
    t.service.start(request(), CALLER),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
  const again = await t.service.start(request(), CALLER);
  assert.equal(again.link, "https://checkout.flouci.com/pay-1");
  assert.equal(Object.keys(t.payments).length, 1);
  assert.equal(t.db.all("orders").length, 1);
});

test("webhook: published once, one e-mail, however often it is called", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  await Promise.all([t.notify("pay-1"), t.notify("pay-1"), t.notify("pay-1")]);
  const [invite] = t.db.all("digitalInvites");
  const [mail] = t.db.all("mail");
  assert.equal(t.db.all("digitalInvites").length, 1);
  assert.equal(t.db.all("mail").length, 1);
  assert.equal(t.order().status, "published");
  assert.equal(t.order().invite_slug, invite.slug);
  assert.match(invite.slug, /^[0-9a-f]{24}$/);
  assert.equal(invite.coupleNames, "Lina & Youssef");
  assert.equal(invite.autoPublished, true);
  assert.ok(!JSON.stringify(invite).includes(ORDER_ID), "the public invite must not expose the order ID");
  assert.deepEqual(mail.to, ["lina@example.com"]);
  assert.ok(mail.message.text.includes(`https://lovely-wedding-v2.web.app/e/${invite.slug}`));
  assert.ok(mail.message.text.includes("134 DT"));
});

test("paying again after payment: no new page, no new charge", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  t.payments["pay-1"].status = "SUCCESS"; // paid, webhook not received yet
  assert.deepEqual(await t.service.start(request(), CALLER), { orderId: ORDER_ID, paid: true });
  assert.deepEqual(await t.service.start(request(), CALLER), { orderId: ORDER_ID, paid: true });
  assert.equal(Object.keys(t.payments).length, 1);
  assert.equal(t.db.all("digitalInvites").length, 1);
});

test("failed payment: nothing published, and the couple can retry", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  await t.notify("pay-1", "payment.failed");
  assert.equal(t.order().status, "failed");
  assert.equal(t.db.all("digitalInvites").length, 0);
  await t.service.start(request(), CALLER);
  assert.equal(t.order().status, "pending_payment");
  await t.notify("pay-1", "payment.failed"); // late repeat about the old page
  assert.equal(t.order().status, "pending_payment");
  await t.notify("pay-2");
  assert.equal(t.order().status, "published");
  assert.equal(t.db.all("orders").length, 1);
});

test("an expired payment page is replaced", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  t.clock.ms += 16 * 60 * 1000;
  assert.equal((await t.service.start(request(), CALLER)).link, "https://checkout.flouci.com/pay-2");
});

test("a webhook alone is not enough: Flouci must confirm status and amount", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  await t.service.handleWebhook({ event: "payment.succeeded", payment_id: "pay-1" });
  assert.equal(t.order().status, "pending_payment");
  t.payments["pay-1"].amountMillimes = 100;
  await t.notify("pay-1");
  assert.equal(t.order().status, "pending_payment");
  assert.equal(t.errors.length, 2);
});

test("two payment pages both paid: one invitation, and the second is flagged", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  t.clock.ms += 16 * 60 * 1000;
  await t.service.start(request(), CALLER);
  await t.notify("pay-1");
  await t.notify("pay-2");
  assert.equal(t.db.all("digitalInvites").length, 1);
  assert.deepEqual(t.order().duplicate_payment_refs, ["pay-2"]);
});

test("publication interrupted: payment kept, the next webhook call publishes", async () => {
  const t = setup();
  await t.service.start(request(), CALLER);
  const { template_id: template } = t.order();
  t.order().template_id = "broken";
  await assert.rejects(t.notify("pay-1"));
  assert.equal(t.order().status, "paid");
  t.order().template_id = template;
  await t.notify("pay-1");
  assert.equal(t.order().status, "published");
  assert.equal(t.db.all("mail").length, 1);
});

test("payment provider down: no lock left behind", async () => {
  const t = setup();
  const { generatePayment } = t.flouci;
  t.flouci.generatePayment = async () => { throw new Error("down"); };
  await assert.rejects(t.service.start(request(), CALLER), /down/);
  t.flouci.generatePayment = generatePayment;
  assert.ok((await t.service.start(request(), CALLER)).link);
  assert.equal(t.db.all("orders").length, 1);
});

test("an order written by a browser can't be paid through this flow", async () => {
  const t = setup();
  t.db.docs.set(`orders/${ORDER_ID}`, { status: "pending_payment", userId: null, totals: { subtotal: 1 } });
  await assert.rejects(t.service.start(request(), CALLER), { reason: "not_allowed" });
});

test("invalid input is refused", async () => {
  const t = setup();
  const data = sampleData("celestial");
  const cases = {
    "invalid:orderId": { orderId: "1" },
    "invalid:planId": { planId: "premium" },
    "invalid:details": { details: { venue: "a".repeat(81) } },
    unknown_template: { templateId: "constructor" },
    "invalid:extraIds": { extraIds: ["express"] },
    consent_required: { consent: false },
    "missing:partner1": { invitationData: { ...data, partner1: " " } },
    "invalid:partner1": { invitationData: { ...data, partner1: "a".repeat(15) } },
    "invalid:eventDate": { invitationData: { ...data, eventDate: "2026-12-01" } },
    "invalid:mapUrl": { invitationData: { ...data, mapUrl: "javascript:alert(1)" } },
    "invalid:storyPhoto": { invitationData: { ...data, storyPhoto: "https://example.com/a.jpg" } },
    "invalid:email": { customer: { ...request().customer, email: "lina@" } },
    "invalid:phone": { customer: { ...request().customer, phone: "20123456" } },
  };
  for (const [reason, changes] of Object.entries(cases)) {
    await assert.rejects(t.service.start(request(changes), CALLER), { reason });
  }
  await assert.rejects(t.service.start(request({ extraIds: ["nope"] }), CALLER));
  assert.equal(t.db.docs.size, 0);
});

test("e-mail in English, with values escaped", async () => {
  const t = setup();
  await t.service.start(
    request({ locale: "en", customer: { ...request().customer, fullName: "<b>Lina</b>" } }),
    CALLER
  );
  await t.notify("pay-1");
  const [{ message }] = t.db.all("mail");
  assert.equal(message.subject, "Your invitation is online 💌");
  assert.ok(message.html.includes("&lt;b&gt;Lina&lt;/b&gt;"));
});

for (const templateId of TEMPLATE_IDS) {
  test(`${templateId}: every answer reaches the invitation`, () => {
    const data = sampleData(templateId);
    const invite = JSON.stringify(buildInvite({ templateId, data }));
    const { partner1, partner2, eventDate, time, rsvpDeadline, ...others } = data;
    assert.ok(invite.includes(`${partner1} & ${partner2}`));
    assert.ok(invite.includes(eventDate));
    if (time) assert.match(invite, /19[H:]30/);
    if (rsvpDeadline) assert.ok(invite.includes("15 May 2027"));
    Object.entries(others).forEach(([key, value]) =>
      assert.ok(invite.includes(JSON.stringify(value).slice(1, -1)), key)
    );
    // Only the required answers: still a valid document
    const short = buildInvite({ templateId, data: sampleData(templateId, false) });
    assert.ok(!JSON.stringify(short).includes("undefined"));
    assert.ok(!Object.values(short).includes(undefined));
  });
}

test("webhook signature", () => {
  const body = Buffer.from('{"event":"payment.succeeded"}');
  const sign = (key) => createHmac("sha256", key).update(`1700000000.${body}`).digest("hex");
  assert.ok(isValidSignature(body, `t=1700000000,v1=${sign("secret")}`, "secret"));
  assert.ok(!isValidSignature(body, `t=1700000001,v1=${sign("secret")}`, "secret"));
  assert.ok(!isValidSignature(body, `t=1700000000,v1=${sign("other")}`, "secret"));
  assert.ok(!isValidSignature(body, undefined, "secret"));
  assert.ok(!isValidSignature(body, `t=1700000000,v1=${sign("")}`, ""));
});

test("Signature: paid, no invitation published, one e-mail without a link", async () => {
  const t = setup();
  const data = { partner1: "Lina", partner2: "Youssef", eventDate: "2027-06-19" };
  const details = {
    partner1LastName: " Ben Ali ",
    venue: "Dar Zarrouk",
    extraCeremonies: [{ type: "Henné", date: "2027-06-17", time: "20:00", venue: "Maison" }],
  };
  await t.service.start(
    request({ planId: "signature", extraIds: ["express", "monogram"], expectedTotal: 260, invitationData: data, details }),
    CALLER,
  );
  assert.equal(t.payments["pay-1"].amountMillimes, 260000);
  const order = t.order();
  assert.equal(order.publish_mode, "designer");
  assert.equal(order.order_details.partner1LastName, "Ben Ali");
  assert.equal(order.order_details.extraCeremonies.length, 1);
  await t.notify("pay-1");
  await t.notify("pay-1");
  assert.equal(t.order().status, "paid");
  assert.equal(t.db.all("digitalInvites").length, 0);
  const mails = t.db.all("mail");
  assert.equal(mails.length, 1);
  assert.equal(mails[0].message.subject, "Votre commande est confirmée 💌");
  assert.ok(!mails[0].message.html.includes("href=\"http"));
});

test("Sur Mesure needs only the names and the date", async () => {
  const t = setup();
  await assert.rejects(
    t.service.start(request({ planId: "sur-mesure", extraIds: [], expectedTotal: 275, invitationData: { partner1: "Lina", partner2: "Youssef" } }), CALLER),
    { reason: "missing:eventDate" },
  );
  await t.service.start(
    request({ planId: "sur-mesure", extraIds: [], expectedTotal: 275, invitationData: { partner1: "Lina", partner2: "Youssef", eventDate: "2027-06-19" } }),
    CALLER,
  );
  assert.equal(t.order().publish_mode, "designer");
});
