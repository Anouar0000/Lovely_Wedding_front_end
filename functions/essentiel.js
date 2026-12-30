/**
 * Self-serve Essentiel orders (KAN-8).
 *
 *   start()   checkout → order "pending_payment" + Flouci payment page
 *   settle()  webhook  → "paid" → invitation, e-mail and "published"
 *   refuse()  webhook  → "failed" (the couple can try again)
 *
 * Every step can run twice without a second order, charge, invitation or e-mail.
 * The order keeps the existing fields read by the dashboard (items, totals,
 * customer, createdAt) next to the new ones.
 */
const { randomBytes } = require("crypto");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const { confirmationEmail } = require("./confirmationEmail");
const { buildInvite } = require("./inviteFromOrder");
const { computeTrustedOrderItems } = require("./orderPricing");
const { cleanOrder, fail } = require("./validateOrder");

const FLOW = "essentiel_v2";
// Guests answer "to" the owner of the invite. No account has this ID, so nobody
// gets owner rights on an automatic invitation.
const AUTO_OWNER_ID = "lovely-essentiel-auto";

const LOCK_MS = 30 * 1000;
// Flouci closes the payment page after 20 minutes
const SESSION_REUSE_MS = 15 * 60 * 1000;

const isSettled = (order) => Boolean(order.paid_at);
const toMillimes = (amount) => Math.round(Number(amount) * 1000);

/**
 * @param {object} deps
 * @param deps.db Firestore (Admin SDK)
 * @param deps.flouci see flouci.js
 * @param deps.webhookUrl public URL of the flouciWebhook function
 * @param deps.now current time in ms (tests)
 * @param deps.log { error(message, details) }
 */
function createEssentielService({ db, flouci, webhookUrl, now = Date.now, log = console }) {
  const orders = db.collection("orders");

  /** Creates the order, or takes over an existing one. One call at a time per order. */
  async function reserveOrder(input, uid, origin, priced) {
    const ref = orders.doc(input.orderId);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const lock = { payment_lock_until: now() + LOCK_MS };

      if (!snap.exists) {
        const [pack, ...extras] = priced.items;
        const order = {
          flow: FLOW,
          userId: uid,
          status: "pending_payment",
          template_id: input.templateId,
          plan_id: input.planId,
          plan_price_snapshot: pack.unitPrice,
          extras: extras.map((item) => ({
            extra_id: item.meta.extraId,
            price_snapshot: item.unitPrice,
          })),
          invitation_data: input.invitationData,
          // Signature / Sur Mesure: the designer finishes the invitation after payment
          publish_mode: input.selfServe ? "automatic" : "designer",
          order_details: input.details,
          locale: input.locale,
          entry_point: input.entryPoint,
          consent_at: FieldValue.serverTimestamp(),
          site_origin: origin,
          items: priced.items,
          totals: { subtotal: priced.subtotal, currency: "DT" },
          customer: input.customer,
          shipping: null,
          pricedServerSide: true,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        };
        tx.create(ref, { ...order, ...lock });
        return order;
      }

      const order = snap.data();
      if (order.flow !== FLOW || order.userId !== uid) throw fail("permission-denied", "not_allowed");
      if (isSettled(order)) return order;
      if (order.payment_lock_until > now()) throw fail("aborted", "in_progress");
      if (order.totals.subtotal !== priced.subtotal) {
        throw fail("failed-precondition", "price_changed");
      }
      tx.update(ref, lock);
      return order;
    });
  }

  /** The payment page already opened for this order, if it can still be used. */
  async function currentSession(order) {
    if (!order.payment_ref) return null;
    const payment = await flouci.verifyPayment(order.payment_ref);
    if (payment?.status === "SUCCESS") return { paid: true };
    const recent = order.payment_session.started_at > now() - SESSION_REUSE_MS;
    return payment?.status === "PENDING" && recent ? { link: order.payment_session.link } : null;
  }

  async function start(rawInput, { uid = null, origin }) {
    const input = cleanOrder(rawInput, now());
    const item = { productType: "digital", productId: input.templateId };
    const priced = await computeTrustedOrderItems(db, [
      { ...item, meta: { pack: input.planId } },
      ...input.extraIds.map((extraId) => ({ ...item, meta: { kind: "extra", extraId } })),
    ]);
    // The couple pays the total they saw, or nothing
    if (priced.subtotal !== input.expectedTotal) throw fail("failed-precondition", "price_changed");

    const order = await reserveOrder(input, uid, origin, priced);
    const { orderId } = input;
    if (isSettled(order)) return { orderId, paid: true };

    const ref = orders.doc(orderId);
    try {
      const session = await currentSession(order);
      if (session?.paid) {
        await settle(order.payment_ref);
        return { orderId, paid: true };
      }
      if (session) return { orderId, link: session.link };

      const { paymentId, link } = await flouci.generatePayment({
        amountMillimes: toMillimes(priced.subtotal),
        orderId,
        successLink: `${origin}/commande/confirmation/${orderId}`,
        failLink: `${origin}/commande/paiement?payment=failed`,
        webhookUrl,
      });
      await ref.update({
        status: "pending_payment",
        paymentProvider: "flouci",
        payment_ref: paymentId,
        payment_session: { link, started_at: now() },
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { orderId, link };
    } finally {
      await ref.update({ payment_lock_until: 0 });
    }
  }

  /** Marks the order as paid, once. The amount and status come from Flouci itself. */
  async function settle(paymentId) {
    const payment = await flouci.verifyPayment(paymentId);
    if (payment?.status !== "SUCCESS" || !payment.orderId) {
      log.error("Payment not confirmed by Flouci", { paymentId, status: payment?.status });
      return;
    }

    const ref = orders.doc(payment.orderId);
    const accepted = await db.runTransaction(async (tx) => {
      const order = (await tx.get(ref)).data();
      if (order?.flow !== FLOW) return false;

      if (isSettled(order)) {
        if (order.payment_ref === paymentId) return true;
        // Two payment pages were both paid: to refund by hand
        log.error("Order paid twice", { orderId: ref.id, paymentId });
        tx.update(ref, { duplicate_payment_refs: FieldValue.arrayUnion(paymentId) });
        return true;
      }
      if (payment.amountMillimes !== toMillimes(order.totals.subtotal)) {
        log.error("Paid amount differs from the order", { orderId: ref.id, paymentId });
        return false;
      }
      tx.update(ref, {
        status: "paid",
        payment_ref: paymentId,
        paid_at: Timestamp.fromMillis(now()),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return true;
    });

    // Separate step: if it fails the payment is still recorded, and Flouci's
    // next webhook call publishes the invitation
    if (accepted) await afterPayment(ref);
  }

  /** Essentiel goes online now; the other plans wait for the designer. */
  async function afterPayment(orderRef) {
    const order = (await orderRef.get()).data();
    if (order.publish_mode === "designer") await confirmReceived(orderRef);
    else await publish(orderRef);
  }

  /** Receipt e-mail only, once (same ID as the order). */
  async function confirmReceived(orderRef) {
    await db.runTransaction(async (tx) => {
      const mail = db.collection("mail").doc(orderRef.id);
      if ((await tx.get(mail)).exists) return;
      const order = (await tx.get(orderRef)).data();
      tx.create(mail, confirmationEmail({ orderId: orderRef.id, order }));
    });
  }

  async function publish(orderRef) {
    // Long random ID: the public link can't be guessed and holds no name
    const slug = randomBytes(12).toString("hex");
    await db.runTransaction(async (tx) => {
      const order = (await tx.get(orderRef)).data();
      if (order.invite_slug) return;

      tx.create(db.collection("digitalInvites").doc(slug), {
        ...buildInvite({
          templateId: order.template_id,
          data: order.invitation_data,
          locale: order.locale,
        }),
        slug,
        status: "published",
        autoPublished: true,
        ownerId: AUTO_OWNER_ID,
        // Gives the couple access to the replies in their client space
        clientUserId: order.userId || "",
        clientEmail: order.customer.email,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      // Sent by the "Trigger Email" extension. Same ID as the order: one e-mail only.
      tx.create(
        db.collection("mail").doc(orderRef.id),
        confirmationEmail({
          orderId: orderRef.id,
          order,
          inviteUrl: `${order.site_origin}/e/${slug}`,
        })
      );
      tx.update(orderRef, {
        status: "published",
        invite_slug: slug,
        published_at: Timestamp.fromMillis(now()),
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
  }

  /** A late failure of an older payment page must not touch the current one. */
  async function refuse(orderId, paymentId) {
    const ref = orders.doc(orderId);
    await db.runTransaction(async (tx) => {
      const order = (await tx.get(ref)).data();
      if (order?.flow !== FLOW || isSettled(order) || order.payment_ref !== paymentId) return;
      tx.update(ref, { status: "failed", updatedAt: FieldValue.serverTimestamp() });
    });
  }

  async function handleWebhook(event) {
    if (event.event === "payment.succeeded") await settle(event.payment_id);
    if (event.event === "payment.failed" && event.developer_tracking_id) {
      await refuse(event.developer_tracking_id, event.payment_id);
    }
  }

  return { start, handleWebhook };
}

module.exports = { createEssentielService, ESSENTIEL_FLOW: FLOW };
