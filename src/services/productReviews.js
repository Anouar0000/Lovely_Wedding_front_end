import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../lib/firebase";

export const PRODUCT_REVIEWS_COLLECTION = "productReviews";

/** Avis catalogue par défaut (uniquement pour la page d'accueil / fallback général). */
export const DEFAULT_PRODUCT_REVIEWS = [
  {
    name: "Lilia & Rayen",
    meta: "Achat vérifié • Formule Signature",
    text: "“Très professionnel ! Les invités ont particulièrement apprécié les invitations bilingues (français/arabe). On recommande à 100%.”",
    date: "Posté le 12 Septembre 2024",
    rating: 5,
    seedKey: "lilia-rayen-1",
  },
  {
    name: "Sarah & Hedi",
    meta: "Achat vérifié • Formule Essentiel",
    text: "“L'ouverture de l'enveloppe avec notre chanson a fait son effet ! Tous nos proches nous ont demandé où nous l'avions créée.”",
    date: "Posté le 18 Juillet 2025",
    rating: 5,
    seedKey: "sarah-hedi-1",
  },
];

function assertFirestoreReady() {
  if (!isFirebaseConfigured || !db) {
    throw new Error("Firebase is not configured.");
  }
}

export function normalizeReviewSlug(value) {
  return String(value || "").trim().toLowerCase();
}

function mapReviewDoc(snap) {
  const data = snap.data() || {};
  return {
    id: snap.id,
    name: String(data.name || "").trim(),
    meta: String(data.meta || "").trim(),
    text: String(data.text || "").trim(),
    date: String(data.date || "").trim(),
    rating: Number(data.rating) || 5,
    productSlug: String(data.productSlug || "").trim(),
    productType: String(data.productType || "").trim(),
    userId: String(data.userId || "").trim(),
    userEmail: String(data.userEmail || "").trim(),
    seedKey: data.seedKey ? String(data.seedKey) : "",
    createdAt: data.createdAt || null,
  };
}

/**
 * Liste les avis produits.
 * Si `productSlug` est fourni, ne retourne QUE les avis liés à ce produit (et `productType` si précisé).
 */
export async function listProductReviews({ productSlug = "", productType = "" } = {}) {
  assertFirestoreReady();
  const snapshot = await getDocs(
    query(collection(db, PRODUCT_REVIEWS_COLLECTION), orderBy("createdAt", "desc"))
  );
  const all = snapshot.docs.map(mapReviewDoc);

  const wantedSlug = normalizeReviewSlug(productSlug);
  const wantedType = normalizeReviewSlug(productType);
  if (!wantedSlug) return all;

  return all.filter((r) => {
    const rSlug = normalizeReviewSlug(r.productSlug);
    if (!rSlug || rSlug !== wantedSlug) return false;
    if (wantedType) {
      const rType = normalizeReviewSlug(r.productType);
      if (rType && rType !== wantedType) return false;
    }
    return true;
  });
}

/** Conservé pour compatibilité admin — ne crée plus d'avis globaux non rattachés à un produit. */
export async function ensureDefaultProductReviews() {
  return listProductReviews();
}

export async function createProductReview(review) {
  assertFirestoreReady();
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error("Vous devez être connecté pour publier un avis.");
  }

  const name = String(review.name || "").trim().slice(0, 120);
  const text = String(review.text || "").trim().slice(0, 2000);
  const productSlug = normalizeReviewSlug(review.productSlug).slice(0, 120);
  const productType = normalizeReviewSlug(review.productType).slice(0, 40);

  if (!name || !text) {
    throw new Error("Nom et avis requis.");
  }
  if (!productSlug) {
    throw new Error("Produit requis pour associer votre avis.");
  }

  const payload = {
    name,
    meta: String(review.meta || "Avis client").trim().slice(0, 200),
    text,
    date: String(review.date || "").trim().slice(0, 120),
    rating: Math.min(5, Math.max(1, Number(review.rating) || 5)),
    productSlug,
    productType,
    userId: currentUser.uid,
    userEmail: String(currentUser.email || "").trim().slice(0, 200),
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, PRODUCT_REVIEWS_COLLECTION), payload);
  return { id: ref.id, ...payload, createdAt: null };
}

export async function deleteProductReview(id) {
  assertFirestoreReady();
  if (!id) throw new Error("Review id required.");
  await deleteDoc(doc(db, PRODUCT_REVIEWS_COLLECTION, id));
  return id;
}
