import { doc, onSnapshot } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import app, { db } from "../lib/firebase";
import { ORDERS_COLLECTION } from "./orders";

/**
 * Try the flow without paying: `npm start` with REACT_APP_CHECKOUT_SIMULATED=true.
 * Nothing is sent to Firebase or Flouci. Never active in a production build.
 * An e-mail starting with "echec" simulates a failed payment.
 */
const SIMULATED =
  process.env.NODE_ENV === "development" && process.env.REACT_APP_CHECKOUT_SIMULATED === "true";
const simulatedKey = (orderId) => `lw-simulated-${orderId}`;

/** → { link } (payment page) or { paid: true } when the order was already paid. */
export async function startEssentielCheckout(order) {
  if (SIMULATED) {
    if (order.customer.email.startsWith("echec")) {
      return { link: "/commande/paiement?payment=failed" };
    }
    const { invitationData, ...rest } = order;
    window.sessionStorage.setItem(
      simulatedKey(order.orderId),
      JSON.stringify({ ...rest, startedAt: Date.now() })
    );
    return { link: `/commande/confirmation/${order.orderId}` };
  }
  if (!app) throw new Error("Firebase is not configured.");
  const start = httpsCallable(getFunctions(app, "europe-west1"), "startEssentielCheckout");
  const { data } = await start({ ...order, origin: window.location.origin });
  return data;
}

function watchSimulatedOrder(saved, onOrder) {
  const paidAt = { toMillis: () => saved.startedAt };
  const base = {
    id: saved.orderId,
    flow: "essentiel_v2",
    plan_id: saved.planId,
    template_id: saved.templateId,
    entry_point: saved.entryPoint,
    extras: saved.extraIds,
    totals: { subtotal: saved.expectedTotal },
    customer: saved.customer,
    publish_mode: saved.planId === "essentiel" ? "automatic" : "designer",
  };
  onOrder({ ...base, status: "pending_payment" });
  // Signature / Sur Mesure: paid, then a designer takes over (nothing published)
  const designer = saved.planId !== "essentiel";
  const timer = setTimeout(
    () =>
      onOrder(
        designer
          ? { ...base, status: "paid", paid_at: paidAt, publish_mode: "designer" }
          : {
              ...base,
              status: "published",
              paid_at: paidAt,
              published_at: { toMillis: () => saved.startedAt + 4000 },
              invite_path: `/digital-invitation/${saved.templateId}`,
            }
      ),
    4000
  );
  return () => clearTimeout(timer);
}

/** Live order: onOrder(order | null) now and at every change. Returns the stop function. */
export function watchOrder(orderId, onOrder, onError) {
  if (SIMULATED) {
    const saved = JSON.parse(window.sessionStorage.getItem(simulatedKey(orderId)));
    if (saved) return watchSimulatedOrder(saved, onOrder);
  }
  if (!db) {
    onError(new Error("Firebase is not configured."));
    return () => {};
  }
  return onSnapshot(
    doc(db, ORDERS_COLLECTION, orderId),
    (snap) => onOrder(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError
  );
}
