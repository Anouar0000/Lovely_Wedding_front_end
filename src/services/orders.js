import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import app, { db, isFirebaseConfigured } from "../lib/firebase";
import { logSecurityEvent } from "./securityEvents";

export const ORDERS_COLLECTION = "orders";

export const ORDER_STATUSES = {
  PENDING_PAYMENT: "pending_payment",
  PAID: "paid",
  PUBLISHED: "published",
  FAILED: "failed",
  FULFILLED: "fulfilled",
  CANCELLED: "cancelled",
};

export const ORDER_STATUS_LABELS = {
  pending_payment: "Paiement en attente",
  paid: "Payée",
  published: "Invitation publiée",
  failed: "Paiement échoué",
  fulfilled: "Livrée / traitée",
  cancelled: "Annulée",
};

/** Self-serve orders are published, or marked as failed, by the payment webhook only. */
export const ADMIN_ORDER_STATUSES = Object.values(ORDER_STATUSES).filter(
  (status) => status !== ORDER_STATUSES.PUBLISHED && status !== ORDER_STATUSES.FAILED
);
const ALLOWED_ADMIN_STATUSES = new Set(ADMIN_ORDER_STATUSES);

/** Money received, whatever happened next. */
export const isOrderPaid = (order) =>
  [ORDER_STATUSES.PAID, ORDER_STATUSES.PUBLISHED, ORDER_STATUSES.FULFILLED].includes(order.status);

const functions =
  isFirebaseConfigured && app ? getFunctions(app, "europe-west1") : null;

/** Set REACT_APP_SERVER_ORDERS=true after Blaze + createOrder function deploy. */
function isServerOrdersEnabled() {
  return process.env.REACT_APP_SERVER_ORDERS === "true";
}

function assertFirestoreReady() {
  if (!db) {
    throw new Error("Firebase is not configured.");
  }
}

function mapOrder(snap) {
  return { id: snap.id, ...snap.data() };
}

function normalizeInvitationDetails(details) {
  if (!details || typeof details !== "object") return null;
  const brideName = String(details.brideName || "").trim().slice(0, 60);
  const groomName = String(details.groomName || "").trim().slice(0, 60);
  const eventDate = String(details.eventDate || "").trim().slice(0, 20);
  const eventTime = String(details.eventTime || "").trim().slice(0, 40);
  const venueName = String(details.venueName || "").trim().slice(0, 120);
  const city = String(details.city || "").trim().slice(0, 80);
  const mapUrl = String(details.mapUrl || "").trim().slice(0, 300);
  const storyText = String(details.storyText || "").trim().slice(0, 1500);
  if (!brideName && !groomName && !eventDate && !venueName && !city) {
    return null;
  }
  return {
    brideName,
    groomName,
    eventDate,
    eventTime,
    venueName,
    city,
    mapUrl,
    storyText,
  };
}

async function createOrderClient({
  items,
  customer,
  shipping,
  invitationDetails = null,
  userId = null,
}) {
  assertFirestoreReady();

  if (!items?.length) {
    throw new Error("Le panier est vide.");
  }

  const normalizedItems = items.map((item) => ({
    productType: item.productType,
    productId: item.productId,
    title: item.title,
    qty: Number(item.qty) || 1,
    unitPrice: Number(item.unitPrice) || 0,
    format: item.format || "",
    motif: item.motif || "",
    meta: item.meta || {},
  }));

  const subtotal = normalizedItems.reduce(
    (sum, item) => sum + item.qty * item.unitPrice,
    0
  );

  const payload = {
    userId: userId || null,
    status: ORDER_STATUSES.PENDING_PAYMENT,
    items: normalizedItems,
    totals: {
      subtotal,
      currency: "DT",
    },
    customer: {
      fullName: customer?.fullName?.trim() || "",
      email: customer?.email?.trim() || "",
      phone: customer?.phone?.trim() || "",
    },
    shipping: shipping
      ? {
          address: shipping.address?.trim() || "",
          city: shipping.city?.trim() || "",
          notes: shipping.notes?.trim() || "",
        }
      : null,
    invitationDetails: normalizeInvitationDetails(invitationDetails),
    pricedServerSide: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, ORDERS_COLLECTION), payload);
  return ref.id;
}

async function createOrderServer({ items, customer, shipping }) {
  if (!functions) {
    throw new Error("Firebase Functions non configure.");
  }
  if (!items?.length) {
    throw new Error("Le panier est vide.");
  }

  const callable = httpsCallable(functions, "createOrder");
  const response = await callable({
    items: items.map((item) => ({
      productType: item.productType,
      productId: item.productId,
      qty: Number(item.qty) || 1,
      format: item.format || "",
      motif: item.motif || "",
      meta: item.meta || {},
      pack: item.meta?.pack || item.pack,
    })),
    customer: {
      fullName: customer?.fullName || "",
      email: customer?.email || "",
      phone: customer?.phone || "",
    },
    shipping: shipping || null,
  });

  const orderId = response?.data?.orderId;
  if (!orderId) {
    throw new Error("Impossible de créer la commande.");
  }
  return orderId;
}

/**
 * Create order.
 * Default (Spark): client Firestore write.
 * After Blaze: set REACT_APP_SERVER_ORDERS=true + deploy createOrder + lock rules.
 */
export async function createOrder({
  items,
  customer,
  shipping,
  invitationDetails = null,
  userId = null,
}) {
  const cleanDetails = normalizeInvitationDetails(invitationDetails);
  const orderId = isServerOrdersEnabled()
    ? await createOrderServer({ items, customer, shipping })
    : await createOrderClient({
        items,
        customer,
        shipping,
        invitationDetails: cleanDetails,
        userId,
      });

  logSecurityEvent("order_create_client", {
    email: customer?.email || "",
    note: orderId,
  });
  return orderId;
}

export async function getOrderById(orderId) {
  assertFirestoreReady();

  const snap = await getDoc(doc(db, ORDERS_COLLECTION, orderId));
  if (!snap.exists()) {
    return null;
  }

  return mapOrder(snap);
}

export async function listAllOrders() {
  assertFirestoreReady();
  const snap = await getDocs(collection(db, ORDERS_COLLECTION));
  const items = snap.docs.map(mapOrder);
  return items.sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
    const tb = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
    return tb - ta;
  });
}

export async function listOrdersByUser(userId) {
  assertFirestoreReady();
  if (!userId) return [];
  const ordersQuery = query(
    collection(db, ORDERS_COLLECTION),
    where("userId", "==", userId)
  );
  const snap = await getDocs(ordersQuery);
  const items = snap.docs.map(mapOrder);
  return items.sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
    const tb = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
    return tb - ta;
  });
}

export async function updateOrderStatus(orderId, status) {
  assertFirestoreReady();
  if (!ALLOWED_ADMIN_STATUSES.has(status)) {
    throw new Error("Statut invalide.");
  }
  await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteOrder(orderId) {
  assertFirestoreReady();
  await deleteDoc(doc(db, ORDERS_COLLECTION, orderId));
}
