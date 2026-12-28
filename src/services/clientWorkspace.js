import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../lib/firebase";

const STORAGE_PREFIX = "lw_client_ws_v1";

export const DEFAULT_CLIENT_WORKSPACE = {
  sentGuests: [],
  likedPostIds: [],
  pinnedPostIds: [],
  customGifts: [],
};

function sanitizeKey(value) {
  return String(value || "default")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 120);
}

function localKey(userId, workspaceKey) {
  return `${STORAGE_PREFIX}__${sanitizeKey(userId)}__${sanitizeKey(workspaceKey)}`;
}

function normalizeWorkspaceState(raw = {}) {
  return {
    sentGuests: Array.isArray(raw.sentGuests) ? raw.sentGuests : [],
    likedPostIds: Array.isArray(raw.likedPostIds) ? raw.likedPostIds : [],
    pinnedPostIds: Array.isArray(raw.pinnedPostIds) ? raw.pinnedPostIds : [],
    customGifts: Array.isArray(raw.customGifts) ? raw.customGifts : [],
  };
}

function readLocalWorkspace(userId, workspaceKey) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(localKey(userId, workspaceKey));
    return raw ? normalizeWorkspaceState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeLocalWorkspace(userId, workspaceKey, state) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      localKey(userId, workspaceKey),
      JSON.stringify(normalizeWorkspaceState(state))
    );
  } catch {
    /* ignore storage quota errors */
  }
}

/**
 * Loads per-purchase client workspace (sent checklist, post likes, pins, gift showcase).
 * Uses Firestore users/{uid}/guestTrackers/{workspaceKey} with transparent localStorage sync.
 */
export async function loadClientWorkspace(userId, workspaceKey) {
  const local = readLocalWorkspace(userId, workspaceKey);
  if (!userId || !workspaceKey || !isFirebaseConfigured || !db) {
    return local || { ...DEFAULT_CLIENT_WORKSPACE };
  }

  try {
    const ref = doc(db, "users", userId, "guestTrackers", sanitizeKey(workspaceKey));
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const remote = normalizeWorkspaceState(snap.data());
      writeLocalWorkspace(userId, workspaceKey, remote);
      return remote;
    }
  } catch {
    /* fallback cleanly to local cache if rules not yet deployed */
  }

  return local || { ...DEFAULT_CLIENT_WORKSPACE };
}

/**
 * Saves per-purchase client workspace locally immediately and mirrors to Firestore.
 */
export async function saveClientWorkspace(userId, workspaceKey, nextState) {
  const normalized = normalizeWorkspaceState(nextState);
  writeLocalWorkspace(userId, workspaceKey, normalized);

  if (!userId || !workspaceKey || !isFirebaseConfigured || !db) {
    return normalized;
  }

  try {
    const ref = doc(db, "users", userId, "guestTrackers", sanitizeKey(workspaceKey));
    await setDoc(
      ref,
      {
        ...normalized,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    /* keep local persistence active seamlessly */
  }

  return normalized;
}
