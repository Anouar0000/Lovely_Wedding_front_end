import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../lib/firebase";

export const DIGITAL_INVITES_COLLECTION = "digitalInvites";

export const DIGITAL_INVITE_STATUSES = {
  DRAFT: "draft",
  PUBLISHED: "published",
};

export const DIGITAL_INVITE_TEMPLATES = {
  DOLCE_VITA: "dolce-vita",
  SIDI_BOUSAID: "sidi-bousaid",
  CLUB_CAPRI: "club-capri",
  SAKURA_KOI: "sakura-koi",
  BRIDGERTON: "bridgerton",
  MAJESTIC_WHITE: "majestic-white",
};

function assertFirestoreReady() {
  if (!db) {
    throw new Error("Firebase is not configured. Add REACT_APP_FIREBASE_* values to your env file.");
  }
}

/**
 * Normalize Firestore / form dates to YYYY-MM-DD for <input type="date"> and invite pages.
 */
export function normalizeEventDate(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const iso = value.trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
    // DD/MM/YYYY or DD-MM-YYYY
    const fr = value.trim().match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
    if (fr) {
      return `${fr[3]}-${fr[2].padStart(2, "0")}-${fr[1].padStart(2, "0")}`;
    }
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    return "";
  }
  // Firestore Timestamp
  if (typeof value?.toDate === "function") {
    return normalizeEventDate(value.toDate());
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return "";
}

export function createDigitalInviteDraft(overrides = {}) {
  const draft = {
    slug: "",
    template: DIGITAL_INVITE_TEMPLATES.CLUB_CAPRI,
    status: DIGITAL_INVITE_STATUSES.DRAFT,
    title: "Club Capri",
    coupleNames: "",
    eventDate: "",
    venueName: "",
    city: "",
    locationLabel: "",
    time: "",
    mapUrl: "",
    rsvpEnabled: true,
    videoIntroEnabled: true,
    timeline: [],
    ownerId: "",
    clientUserId: "",
    clientEmail: "",
    ...overrides,
  };

  // Capri/Sakura samples have no timeline — keep a safe array for the editor.
  if (!Array.isArray(draft.timeline)) {
    draft.timeline = [];
  }

  return draft;
}

function sortInvitesByUpdatedAt(items) {
  return items.sort((a, b) => {
    const aTime = a.updatedAt?.toMillis?.() || 0;
    const bTime = b.updatedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
}

function mapInviteDocs(snapshot) {
  return snapshot.docs.map((inviteDoc) => {
    const data = inviteDoc.data();
    return {
      id: inviteDoc.id,
      ...data,
      eventDate: normalizeEventDate(data.eventDate),
    };
  });
}

export async function listDigitalInvites(ownerId) {
  assertFirestoreReady();

  if (!ownerId) {
    throw new Error("ownerId is required to list invitations.");
  }

  // Filter by owner only; sort client-side to avoid a composite index requirement.
  const invitesQuery = query(
    collection(db, DIGITAL_INVITES_COLLECTION),
    where("ownerId", "==", ownerId)
  );
  const snapshot = await getDocs(invitesQuery);

  return sortInvitesByUpdatedAt(mapInviteDocs(snapshot));
}

/** Admin-only: toutes les invitations (règles Firestore isAdmin). */
export async function listAllDigitalInvites() {
  assertFirestoreReady();

  const snapshot = await getDocs(collection(db, DIGITAL_INVITES_COLLECTION));
  return sortInvitesByUpdatedAt(mapInviteDocs(snapshot));
}

export async function getDigitalInviteBySlug(slug, { publishedOnly = false } = {}) {
  assertFirestoreReady();

  const inviteDoc = await getDoc(doc(db, DIGITAL_INVITES_COLLECTION, slug));

  if (!inviteDoc.exists()) {
    return null;
  }

  const invite = inviteDoc.data();

  if (publishedOnly && invite.status !== DIGITAL_INVITE_STATUSES.PUBLISHED) {
    return null;
  }

  const data = inviteDoc.data();
  return {
    id: inviteDoc.id,
    ...data,
    eventDate: normalizeEventDate(data.eventDate),
  };
}

export async function getDigitalInviteById(id) {
  assertFirestoreReady();

  const inviteDoc = await getDoc(doc(db, DIGITAL_INVITES_COLLECTION, id));

  if (!inviteDoc.exists()) {
    return null;
  }

  const data = inviteDoc.data();
  return {
    id: inviteDoc.id,
    ...data,
    eventDate: normalizeEventDate(data.eventDate),
  };
}

/** Remove undefined (Firestore rejects them). Keep FieldValue / Timestamp intact. */
function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map(stripUndefined);
  }
  if (
    value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype &&
    !("_methodName" in value)
  ) {
    const next = {};
    Object.keys(value).forEach((key) => {
      const entry = value[key];
      if (entry !== undefined) {
        next[key] = stripUndefined(entry);
      }
    });
    return next;
  }
  return value;
}

export async function saveDigitalInvite(id, invite) {
  assertFirestoreReady();

  if (!invite.ownerId) {
    throw new Error("ownerId is required to save an invitation.");
  }

  const now = serverTimestamp();
  const inviteRef = doc(db, DIGITAL_INVITES_COLLECTION, id);
  const cleanedInvite = stripUndefined({
    ...invite,
    eventDate: normalizeEventDate(invite.eventDate),
  });

  await setDoc(
    inviteRef,
    {
      ...cleanedInvite,
      createdAt: invite.createdAt || now,
      updatedAt: now,
    },
    { merge: true }
  );

  return id;
}

export async function updateDigitalInvite(id, updates) {
  assertFirestoreReady();

  const cleaned = stripUndefined(updates);

  await updateDoc(doc(db, DIGITAL_INVITES_COLLECTION, id), {
    ...cleaned,
    updatedAt: serverTimestamp(),
  });

  return id;
}

export async function deleteDigitalInvite(id) {
  assertFirestoreReady();

  await deleteDoc(doc(db, DIGITAL_INVITES_COLLECTION, id));
}

function slugifySegment(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function buildClientInviteSlug({
  templateId,
  brideName = "",
  groomName = "",
  orderId = "",
}) {
  const bridePart = slugifySegment(brideName);
  const groomPart = slugifySegment(groomName);
  const templatePart = slugifySegment(templateId) || "invitation";
  const orderSuffix =
    slugifySegment(String(orderId || "").slice(0, 6)) ||
    Math.random().toString(36).slice(2, 8);

  let prefix = templatePart;
  if (bridePart && groomPart) {
    prefix = `${bridePart}-et-${groomPart}`;
  } else if (bridePart || groomPart) {
    prefix = `${bridePart || groomPart}-${templatePart}`;
  }

  return `${prefix}-${orderSuffix}`.slice(0, 80);
}

function mapInvitationDetailsToInvitePatch(invitationDetails = {}, templateDefaults = {}) {
  const brideName = String(invitationDetails?.brideName || "").trim();
  const groomName = String(invitationDetails?.groomName || "").trim();
  const eventDate = normalizeEventDate(invitationDetails?.eventDate || "");
  const eventTime = String(invitationDetails?.eventTime || "").trim();
  const venueName = String(invitationDetails?.venueName || "").trim();
  const city = String(invitationDetails?.city || "").trim();
  const mapUrl = String(invitationDetails?.mapUrl || "").trim();
  const storyText = String(invitationDetails?.storyText || "").trim();

  const coupleDisplay =
    brideName && groomName
      ? `${brideName} & ${groomName}`
      : brideName || groomName || templateDefaults?.coupleNames || "";

  const mappedCelebrationAddress = [venueName, city, eventTime]
    .filter(Boolean)
    .join("\n");

  return {
    ...(brideName ? { brideName } : {}),
    ...(groomName ? { groomName } : {}),
    ...(coupleDisplay
      ? { coupleNames: coupleDisplay, footerCoupleNames: coupleDisplay }
      : {}),
    ...(eventDate ? { eventDate } : {}),
    ...(eventTime ? { time: eventTime, eventTime } : {}),
    ...(venueName ? { venueName, celebration1Title: venueName } : {}),
    ...(city ? { city, locationLabel: city.toUpperCase() } : {}),
    ...(mappedCelebrationAddress ? { celebration1Address: mappedCelebrationAddress } : {}),
    ...(mapUrl ? { mapUrl, celebration1MapUrl: mapUrl } : {}),
    ...(storyText ? { storyText, ourStoryText: storyText } : {}),
  };
}

export function sanitizeInviteSlug(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function provisionClientInviteForOrder({
  user,
  orderId,
  templateId,
  templateDefaults = {},
  customerEmail = "",
  invitationDetails = null,
  addons = [],
  sectionIds = [],
  packLabel = "",
}) {
  assertFirestoreReady();

  if (!user?.uid || !orderId || !templateId) {
    throw new Error("Informations incomplètes pour créer le lien d'invitation.");
  }

  const slug = buildClientInviteSlug({
    templateId,
    brideName: invitationDetails?.brideName || "",
    groomName: invitationDetails?.groomName || "",
    orderId,
  });
  const inviteRef = doc(db, DIGITAL_INVITES_COLLECTION, slug);
  const existing = await getDoc(inviteRef);
  if (existing.exists()) {
    const data = existing.data();
    if (data.clientUserId === user.uid || data.ownerId === user.uid) {
      return {
        id: existing.id,
        ...data,
        eventDate: normalizeEventDate(data.eventDate),
      };
    }
  }

  const defaultSections = Array.isArray(templateDefaults?.activeSections)
    ? [...templateDefaults.activeSections]
    : [];
  (sectionIds || []).forEach((sectionId) => {
    if (sectionId && !defaultSections.includes(sectionId)) {
      defaultSections.push(sectionId);
    }
  });

  const cleanEmail = String(customerEmail || user.email || "")
    .trim()
    .toLowerCase();
  const detailPatch = mapInvitationDetailsToInvitePatch(
    invitationDetails,
    templateDefaults
  );

  const inviteDocData = stripUndefined({
    ...createDigitalInviteDraft(templateDefaults),
    slug,
    template: templateId,
    status: DIGITAL_INVITE_STATUSES.PUBLISHED,
    orderId,
    ownerId: user.uid,
    clientUserId: user.uid,
    clientEmail: cleanEmail,
    ...detailPatch,
    addons: Array.isArray(addons) ? addons : [],
    packLabel: String(packLabel || ""),
    ...(defaultSections.length ? { activeSections: defaultSections } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await setDoc(inviteRef, inviteDocData);

  return {
    id: slug,
    ...inviteDocData,
    eventDate: normalizeEventDate(inviteDocData.eventDate),
  };
}

export async function updateClientInviteAndSlug({
  user,
  currentInvite,
  invitationDetails,
  desiredSlug = "",
}) {
  assertFirestoreReady();

  if (!user?.uid || !currentInvite?.id) {
    throw new Error("Invitation introuvable.");
  }

  const cleanedSlug = sanitizeInviteSlug(desiredSlug || currentInvite.slug || currentInvite.id);
  if (cleanedSlug.length < 4) {
    throw new Error("Le lien personnalisé doit contenir au moins 4 caractères.");
  }

  const detailPatch = mapInvitationDetailsToInvitePatch(invitationDetails, currentInvite);
  const oldId = currentInvite.id;

  if (cleanedSlug === oldId) {
    const updatedPayload = stripUndefined({
      ...detailPatch,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, DIGITAL_INVITES_COLLECTION, oldId), updatedPayload);
    return {
      ...currentInvite,
      ...detailPatch,
      id: oldId,
      slug: oldId,
    };
  }

  if (!currentInvite.orderId) {
    throw new Error(
      "Le renommage du lien nécessite une commande liée. Seules les informations ont été mises à jour."
    );
  }

  const targetRef = doc(db, DIGITAL_INVITES_COLLECTION, cleanedSlug);
  const existingTarget = await getDoc(targetRef);
  if (existingTarget.exists()) {
    const existingData = existingTarget.data();
    if (existingData.ownerId !== user.uid && existingData.clientUserId !== user.uid) {
      throw new Error("Ce lien est déjà utilisé par une autre invitation.");
    }
  }

  const newDocData = stripUndefined({
    ...currentInvite,
    ...detailPatch,
    slug: cleanedSlug,
    ownerId: currentInvite.ownerId || user.uid,
    clientUserId: currentInvite.clientUserId || user.uid,
    updatedAt: serverTimestamp(),
  });
  delete newDocData.id;

  await setDoc(targetRef, newDocData);
  await deleteDoc(doc(db, DIGITAL_INVITES_COLLECTION, oldId));

  return {
    ...newDocData,
    id: cleanedSlug,
    slug: cleanedSlug,
  };
}

export async function listDigitalInvitesForClient(user) {
  assertFirestoreReady();

  if (!user?.uid) {
    throw new Error("User is required.");
  }

  const byUidQuery = query(
    collection(db, DIGITAL_INVITES_COLLECTION),
    where("clientUserId", "==", user.uid)
  );
  const byUidSnap = await getDocs(byUidQuery);

  let byEmailDocs = [];
  if (user.email) {
    const byEmailQuery = query(
      collection(db, DIGITAL_INVITES_COLLECTION),
      where("clientEmail", "==", String(user.email).trim().toLowerCase())
    );
    const byEmailSnap = await getDocs(byEmailQuery);
    byEmailDocs = byEmailSnap.docs;
  }

  const merged = new Map();
  [...byUidSnap.docs, ...byEmailDocs].forEach((inviteDoc) => {
    merged.set(inviteDoc.id, {
      id: inviteDoc.id,
      ...inviteDoc.data(),
    });
  });

  return Array.from(merged.values()).sort((a, b) => {
    const aTime = a.updatedAt?.toMillis?.() || 0;
    const bTime = b.updatedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
}
