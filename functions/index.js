const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const { setGlobalOptions } = require("firebase-functions/v2");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { computeTrustedOrderItems } = require("./orderPricing");
const { createEssentielService, ESSENTIEL_FLOW } = require("./essentiel");
const { createFlouciClient, isValidSignature } = require("./flouci");

initializeApp();
setGlobalOptions({ region: "europe-west1" });

const db = getFirestore();
const flouciPublicKey = defineSecret("FLOUCI_PUBLIC_KEY");
const flouciPrivateKey = defineSecret("FLOUCI_PRIVATE_KEY");

const ALLOWED_REDIRECT_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "lovely-wedding-website.web.app",
  "lovely-wedding-website.firebaseapp.com",
  "lovely-wedding-v2.web.app",
  "lovely-wedding-v2.firebaseapp.com",
]);

function assertOrderAccess(order, auth) {
  const ownerId = order?.userId || null;
  if (!ownerId) {
    // Guest order: callable may be invoked without auth (ID acts as capability).
    return;
  }
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in required for this order.");
  }
  if (auth.uid !== ownerId) {
    throw new HttpsError("permission-denied", "Not allowed for this order.");
  }
}

function getFlouciKeys() {
  const publicKey = flouciPublicKey.value() || process.env.FLOUCI_PUBLIC_KEY || "";
  const privateKey = flouciPrivateKey.value() || process.env.FLOUCI_PRIVATE_KEY || "";

  if (!publicKey || !privateKey) {
    throw new HttpsError(
      "failed-precondition",
      "Flouci keys missing. Set FLOUCI_PUBLIC_KEY and FLOUCI_PRIVATE_KEY secrets."
    );
  }

  return { publicKey, privateKey };
}

function toMillimes(amountDt) {
  const value = Number(amountDt);
  if (!Number.isFinite(value) || value <= 0) {
    throw new HttpsError("invalid-argument", "Invalid order amount.");
  }
  return String(Math.round(value * 1000));
}

function assertSafeRedirect(url, fieldName) {
  let parsed;
  try {
    parsed = new URL(String(url || ""));
  } catch {
    throw new HttpsError("invalid-argument", `Invalid ${fieldName}.`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new HttpsError("invalid-argument", `Invalid ${fieldName} protocol.`);
  }

  const host = parsed.hostname.toLowerCase();
  const allowed =
    ALLOWED_REDIRECT_HOSTS.has(host) ||
    host.endsWith(".lovely-wedding-website.web.app");

  if (!allowed) {
    throw new HttpsError("invalid-argument", `Untrusted ${fieldName} host.`);
  }

  if (parsed.protocol === "http:" && host !== "localhost" && host !== "127.0.0.1") {
    throw new HttpsError("invalid-argument", `HTTP only allowed on localhost.`);
  }
}

function toHttpsError(err) {
  const code = err?.code || "internal";
  const message = err?.message || "Order creation failed.";
  if (
    code === "invalid-argument" ||
    code === "not-found" ||
    code === "failed-precondition" ||
    code === "permission-denied" ||
    code === "unauthenticated"
  ) {
    return new HttpsError(code, message);
  }
  return new HttpsError("internal", message);
}

/**
 * BLAZE-READY (not required on Spark).
 * Server-side order creation — prices from Firestore only.
 * Enable with: Blaze plan → deploy functions → REACT_APP_SERVER_ORDERS=true
 * → firestore.rules orders allow create: if false.
 */
exports.createOrder = onCall(
  {
    // Enable enforcement in Firebase Console → App Check once RECAPTCHA is live.
    consumeAppCheckToken: false,
  },
  async (request) => {
  const rawItems = request.data?.items;
  const customer = request.data?.customer || {};
  const shipping = request.data?.shipping || null;

  const fullName = String(customer.fullName || "").trim();
  const email = String(customer.email || "").trim();
  const phone = String(customer.phone || "").trim();

  if (!fullName || fullName.length > 120) {
    throw new HttpsError("invalid-argument", "Nom complet requis.");
  }
  if (email.length > 200) {
    throw new HttpsError("invalid-argument", "Email invalide.");
  }
  if (phone.length > 40) {
    throw new HttpsError("invalid-argument", "Téléphone invalide.");
  }

  let priced;
  try {
    priced = await computeTrustedOrderItems(db, rawItems);
  } catch (err) {
    throw toHttpsError(err);
  }

  const uid = request.auth?.uid || null;
  const payload = {
    userId: uid,
    status: "pending_payment",
    items: priced.items,
    totals: {
      subtotal: priced.subtotal,
      currency: "DT",
    },
    customer: { fullName, email, phone },
    shipping: shipping
      ? {
          address: String(shipping.address || "").trim().slice(0, 300),
          city: String(shipping.city || "").trim().slice(0, 120),
          notes: String(shipping.notes || "").trim().slice(0, 500),
        }
      : null,
    pricedServerSide: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  const ref = await db.collection("orders").add(payload);
  return { orderId: ref.id, subtotal: priced.subtotal };
});

exports.createFlouciPayment = onCall(
  { secrets: [flouciPublicKey, flouciPrivateKey] },
  async (request) => {
    const orderId = request.data?.orderId;
    const successLink = request.data?.successLink;
    const failLink = request.data?.failLink;

    if (!orderId || !successLink || !failLink) {
      throw new HttpsError(
        "invalid-argument",
        "orderId, successLink and failLink are required."
      );
    }

    assertSafeRedirect(successLink, "successLink");
    assertSafeRedirect(failLink, "failLink");

    const orderRef = db.collection("orders").doc(orderId);
    const orderSnap = await orderRef.get();

    if (!orderSnap.exists) {
      throw new HttpsError("not-found", "Order not found.");
    }

    const order = orderSnap.data();
    assertOrderAccess(order, request.auth);

    if (order?.status === "paid") {
      throw new HttpsError("failed-precondition", "Order already paid.");
    }
    if (order?.flow === ESSENTIEL_FLOW) {
      throw new HttpsError("failed-precondition", "Use startEssentielCheckout for this order.");
    }

    const amount = toMillimes(order?.totals?.subtotal);
    const { publicKey, privateKey } = getFlouciKeys();

    const response = await fetch("https://developers.flouci.com/api/v2/generate_payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${publicKey}:${privateKey}`,
      },
      body: JSON.stringify({
        amount,
        accept_card: true,
        session_timeout_secs: 1200,
        success_link: successLink,
        fail_link: failLink,
        developer_tracking_id: orderId,
      }),
    });

    const payload = await response.json();
    const result = payload?.result;

    if (!response.ok || !result?.success || !result?.link || !result?.payment_id) {
      throw new HttpsError(
        "internal",
        result?.message || "Flouci generate_payment failed."
      );
    }

    await orderRef.update({
      status: "pending_payment",
      paymentProvider: "flouci",
      flouciPaymentId: result.payment_id,
      flouciTrackingId: orderId,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      paymentId: result.payment_id,
      link: result.link,
      orderId,
    };
  }
);

exports.verifyFlouciPayment = onCall(
  { secrets: [flouciPublicKey, flouciPrivateKey] },
  async (request) => {
    const orderId = request.data?.orderId;
    const paymentId = request.data?.paymentId;

    if (!orderId || !paymentId) {
      throw new HttpsError("invalid-argument", "orderId and paymentId are required.");
    }

    const orderRef = db.collection("orders").doc(orderId);
    const orderSnap = await orderRef.get();

    if (!orderSnap.exists) {
      throw new HttpsError("not-found", "Order not found.");
    }

    const order = orderSnap.data();
    assertOrderAccess(order, request.auth);

    if (!order?.flouciPaymentId) {
      throw new HttpsError(
        "failed-precondition",
        "Order has no Flouci payment yet. Create payment first."
      );
    }

    if (order.flouciPaymentId !== paymentId) {
      throw new HttpsError("permission-denied", "Payment does not match order.");
    }

    if (order?.status === "paid") {
      return { orderId, paid: true, status: order.flouciStatus || "SUCCESS" };
    }

    const { publicKey, privateKey } = getFlouciKeys();

    const response = await fetch(
      `https://developers.flouci.com/api/v2/verify_payment/${encodeURIComponent(paymentId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${publicKey}:${privateKey}`,
        },
      }
    );

    const payload = await response.json();
    const ok = payload?.success === true;
    const status = payload?.result?.status;
    const paidAmountRaw =
      payload?.result?.amount ?? payload?.result?.amount_in_millimes ?? null;

    if (!ok) {
      throw new HttpsError("internal", "Flouci verify_payment failed.");
    }

    const expectedMillimes = Number(toMillimes(order?.totals?.subtotal));
    if (paidAmountRaw != null && Number.isFinite(Number(paidAmountRaw))) {
      const paidMillimes = Number(paidAmountRaw);
      // Flouci may return DT or millimes — accept either scale match.
      const matches =
        paidMillimes === expectedMillimes ||
        Math.round(paidMillimes * 1000) === expectedMillimes ||
        Math.round(paidMillimes) === Math.round(expectedMillimes / 1000);
      if (!matches) {
        throw new HttpsError(
          "failed-precondition",
          "Paid amount does not match order total."
        );
      }
    }

    const paid = status === "SUCCESS";

    await orderRef.update({
      status: paid ? "paid" : "pending_payment",
      flouciPaymentId: paymentId,
      flouciStatus: status || "UNKNOWN",
      paymentVerifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      orderId,
      paid,
      status: status || "UNKNOWN",
    };
  }
);

/* ---- Self-serve Essentiel (KAN-8) ---- */

const essentiel = createEssentielService({
  db,
  flouci: createFlouciClient(getFlouciKeys),
  webhookUrl: `https://europe-west1-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/flouciWebhook`,
  log: logger,
});

exports.startEssentielCheckout = onCall(
  { secrets: [flouciPublicKey, flouciPrivateKey] },
  async (request) => {
    assertSafeRedirect(request.data?.origin, "origin");
    const { origin } = new URL(request.data.origin);
    try {
      return await essentiel.start(request.data, { uid: request.auth?.uid || null, origin });
    } catch (err) {
      if (err.reason) throw new HttpsError(err.code, err.reason, { reason: err.reason });
      logger.error("Essentiel checkout failed", err);
      throw new HttpsError("internal", "Checkout failed.");
    }
  }
);

/**
 * Called by Flouci (signed). The only place that confirms a payment: the
 * browser coming back from Flouci proves nothing. Any answer other than 2xx
 * makes Flouci call again later.
 */
exports.flouciWebhook = onRequest(
  { secrets: [flouciPublicKey, flouciPrivateKey] },
  async (req, res) => {
    const { privateKey } = getFlouciKeys();
    if (
      req.method !== "POST" ||
      !isValidSignature(req.rawBody, req.get("X-Flouci-Signature"), privateKey)
    ) {
      res.status(401).send("Invalid signature");
      return;
    }
    try {
      await essentiel.handleWebhook(req.body);
      res.status(200).send("ok");
    } catch (err) {
      logger.error("Flouci webhook failed", err);
      res.status(500).send("retry");
    }
  }
);
