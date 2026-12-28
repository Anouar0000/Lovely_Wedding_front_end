import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../lib/firebase";

export const RSVP_COLLECTION = "rsvpResponses";

const RSVP_RATE_KEY = "lw_rsvp_rate_v1";
const RSVP_MIN_INTERVAL_MS = 45_000;
const RSVP_MAX_PER_HOUR = 8;

function assertFirestoreReady() {
  if (!db) {
    throw new Error("Firebase is not configured.");
  }
}

function assertRsvpRateLimit(inviteId) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  let state = { lastAt: 0, hourStart: now, count: 0 };
  try {
    state = { ...state, ...JSON.parse(localStorage.getItem(RSVP_RATE_KEY) || "{}") };
  } catch {
    /* ignore */
  }
  if (now - Number(state.lastAt || 0) < RSVP_MIN_INTERVAL_MS) {
    throw new Error("Veuillez patienter avant d'envoyer un autre RSVP.");
  }
  const hourStart = Number(state.hourStart || now);
  let count = Number(state.count || 0);
  if (now - hourStart > 3_600_000) {
    count = 0;
  }
  if (count >= RSVP_MAX_PER_HOUR) {
    throw new Error("Trop de RSVP depuis cet appareil. Réessayez plus tard.");
  }
  try {
    localStorage.setItem(
      RSVP_RATE_KEY,
      JSON.stringify({
        lastAt: now,
        hourStart: now - hourStart > 3_600_000 ? now : hourStart,
        count: count + 1,
        inviteId: String(inviteId || ""),
      })
    );
  } catch {
    /* ignore */
  }
}

export async function submitRsvpResponse({
  inviteId,
  ownerId,
  clientUserId = "",
  clientEmail = "",
  inviteSlug = "",
  fullName,
  email = "",
  phone = "",
  guestCount = 1,
  attending = true,
  lastName = "",
  message = "",
  gift = "",
  entryType = "rsvp",
}) {
  assertFirestoreReady();
  assertRsvpRateLimit(inviteId);

  if (!inviteId) {
    throw new Error("Invitation invalide pour le RSVP.");
  }

  if (!ownerId) {
    throw new Error("RSVP disponible uniquement sur une invitation publiee depuis le dashboard.");
  }

  const normalizedType =
    entryType === "message" || entryType === "gift" ? entryType : "rsvp";
  const name = String(fullName || "").trim();
  if (!name) {
    throw new Error("Le nom est requis.");
  }

  const cleanMessage = String(message || "").trim().slice(0, 1200);
  const cleanGift = String(gift || "").trim().slice(0, 240);

  const payload = {
    inviteId: String(inviteId),
    ownerId: String(ownerId),
    clientUserId: String(clientUserId || ""),
    clientEmail: String(clientEmail || "").trim().toLowerCase(),
    inviteSlug: String(inviteSlug || inviteId),
    fullName: name,
    lastName: String(lastName || "").trim(),
    email: String(email || "").trim(),
    phone: String(phone || "").trim(),
    entryType: normalizedType,
    attending: normalizedType === "message" ? null : Boolean(attending),
    ...(normalizedType === "rsvp"
      ? { guestCount: Math.max(1, Math.min(50, Number(guestCount) || 1)) }
      : {}),
    ...(cleanMessage ? { message: cleanMessage } : {}),
    ...(cleanGift ? { gift: cleanGift } : {}),
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, RSVP_COLLECTION), payload);
  return ref.id;
}

export async function listRsvpByOwner(ownerId) {
  assertFirestoreReady();

  if (!ownerId) {
    return [];
  }

  const rsvpQuery = query(
    collection(db, RSVP_COLLECTION),
    where("ownerId", "==", ownerId)
  );

  const snapshot = await getDocs(rsvpQuery);

  return snapshot.docs
    .map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }))
    .sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });
}

export async function listRsvpByClient(clientUserId) {
  assertFirestoreReady();

  if (!clientUserId) {
    return [];
  }

  const rsvpQuery = query(
    collection(db, RSVP_COLLECTION),
    where("clientUserId", "==", clientUserId)
  );

  const snapshot = await getDocs(rsvpQuery);

  return snapshot.docs
    .map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }))
    .sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });
}

export async function listRsvpByClientEmail(clientEmail) {
  assertFirestoreReady();

  if (!clientEmail) {
    return [];
  }

  const rsvpQuery = query(
    collection(db, RSVP_COLLECTION),
    where("clientEmail", "==", String(clientEmail).trim().toLowerCase())
  );

  const snapshot = await getDocs(rsvpQuery);

  return snapshot.docs
    .map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }))
    .sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });
}

export async function listRsvpByInviteId(
  inviteId,
  { ownerId = "", clientUserId = "", clientEmail = "" } = {}
) {
  if (ownerId) {
    const all = await listRsvpByOwner(ownerId);
    return all.filter((item) => item.inviteId === inviteId);
  }

  if (clientUserId) {
    const all = await listRsvpByClient(clientUserId);
    return all.filter((item) => item.inviteId === inviteId);
  }

  if (clientEmail) {
    const all = await listRsvpByClientEmail(clientEmail);
    return all.filter((item) => item.inviteId === inviteId);
  }

  return [];
}

/** Merge toutes les réponses RSVP/messages accessibles au client connecté (UID + email vérifié + owner). */
export async function listRsvpForClientAccount(user, invites = []) {
  assertFirestoreReady();
  if (!user?.uid) return [];

  const queries = [listRsvpByClient(user.uid)];
  if (user.email) {
    queries.push(listRsvpByClientEmail(user.email));
  }
  const ownedIds = Array.from(
    new Set(invites.map((inv) => inv.ownerId).filter((oid) => oid && oid === user.uid))
  );
  ownedIds.forEach((oid) => queries.push(listRsvpByOwner(oid)));

  const results = await Promise.allSettled(queries);
  const byId = new Map();
  results.forEach((res) => {
    if (res.status !== "fulfilled" || !Array.isArray(res.value)) return;
    res.value.forEach((item) => {
      byId.set(item.id, item);
    });
  });

  return Array.from(byId.values()).sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
    const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
    return bTime - aTime;
  });
}
