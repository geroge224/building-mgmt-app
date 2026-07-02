/* =============================================================
   profileService — onboarding + admin approval flow for users/{uid}.

   Tenant-owned fields (tenant can edit these):
     fullName, phone, language,
     buildingAddress, city, apartmentNumber, floor, entrance, notes
   Admin-owned fields (only admin should write these):
     role, isActive, buildingId, buildingIds, apartmentId,
     profileCompleted (set TRUE only after admin approval is optional —
       we also set it on user submit so the dashboard unblocks),
     profilePendingApproval (set FALSE by admin on approve),
     adminMessage
   ============================================================= */

import {
  collection, doc, getDoc, setDoc, updateDoc,
  query, where, getDocs, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { shapeUser } from "./userService";

const USERS = "users";

/** Returns a profile doc shaped exactly like userService.shapeUser. */
export async function getUserProfile(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, USERS, uid));
  if (!snap.exists()) return null;
  return shapeUser(snap.data(), uid);
}

/** Tenant self-update. Whitelist of allowed fields enforced here. */
export async function updateUserProfile(uid, data = {}) {
  if (!uid) return null;
  const ALLOWED = [
    "fullName", "phone", "language",
    "buildingAddress", "city", "apartmentNumber",
    "floor", "entrance", "notes",
  ];
  const patch = {};
  for (const k of ALLOWED) if (k in data) patch[k] = data[k];
  patch.updatedAt = serverTimestamp();
  await updateDoc(doc(db, USERS, uid), patch);
  return getUserProfile(uid);
}

/** Required-field check for onboarding completion. */
export function profileMeetsRequired(p) {
  if (!p) return false;
  return !!(
    (p.fullName || "").trim() &&
    (p.phone    || "").trim() &&
    (p.buildingAddress || "").trim() &&
    (p.apartmentNumber || p.apartment || "").toString().trim()
  );
}

/** Called from the onboarding screen. Saves all editable fields,
 *  marks the profile as completed (unlocks the app for the tenant),
 *  and flags it for admin approval. */
export async function completeUserOnboarding(uid, data = {}) {
  if (!uid) throw new Error("uid required");
  const ALLOWED = [
    "fullName", "phone", "language",
    "buildingAddress", "city", "apartmentNumber",
    "floor", "entrance", "notes",
  ];
  const patch = {};
  for (const k of ALLOWED) if (k in data) patch[k] = data[k];
  patch.profileCompleted        = true;   // unlock UI
  patch.profilePendingApproval  = true;   // admin still needs to assign building
  patch.adminMessage            = "";     // clear any old correction request
  patch.updatedAt               = serverTimestamp();
  await setDoc(doc(db, USERS, uid), patch, { merge: true });
  return getUserProfile(uid);
}

/** Mark profile as needing admin review (after a tenant edits
 *  building/apartment in My Profile). */
export async function markProfilePendingApproval(uid) {
  if (!uid) return;
  await updateDoc(doc(db, USERS, uid), {
    profilePendingApproval: true,
    updatedAt: serverTimestamp(),
  });
}

/** Admin: approve a pending profile. Optionally re-assigns
 *  building/apartment in the same write. */
export async function approveUserProfile(uid, adminData = {}) {
  if (!uid) throw new Error("uid required");
  const patch = {
    profilePendingApproval: false,
    profileCompleted:       true,
    adminMessage:           "",
    updatedAt:              serverTimestamp(),
  };
  if (adminData.buildingId        !== undefined) patch.buildingId        = adminData.buildingId || "";
  if (adminData.apartmentId       !== undefined) patch.apartmentId       = adminData.apartmentId || "";
  if (adminData.apartmentNumber   !== undefined) patch.apartmentNumber   = adminData.apartmentNumber || "";
  if (adminData.role              !== undefined) patch.role              = adminData.role || "tenant";
  if (adminData.buildingAddress   !== undefined) patch.buildingAddress   = adminData.buildingAddress || "";
  await updateDoc(doc(db, USERS, uid), patch);
  return getUserProfile(uid);
}

/** Admin: send the user back to fix something. Keeps pending=true. */
export async function requestProfileCorrection(uid, message = "") {
  if (!uid) return;
  await updateDoc(doc(db, USERS, uid), {
    profilePendingApproval: true,
    profileCompleted:       false,
    adminMessage:           message || "",
    updatedAt:              serverTimestamp(),
  });
}

/** Admin: list everyone awaiting approval. */
export async function getPendingApprovalUsers() {
  const q = query(collection(db, USERS),
    where("profilePendingApproval", "==", true));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shapeUser(d.data(), d.id));
}

/* =============================================================
   Building-matching suggestion for admin review.
   Light heuristic — no auto-assign; admin always confirms.
   ============================================================= */

const _norm = (s) => (s || "")
  .toString().toLowerCase()
  .replace(/[״"'`־\-,.]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

/** Score similarity 0..1 by shared word ratio (Hebrew-friendly,
 *  punctuation-agnostic). Quick & cheap — fine for admin UI hints. */
function similarityScore(a, b) {
  const A = new Set(_norm(a).split(" ").filter(Boolean));
  const B = new Set(_norm(b).split(" ").filter(Boolean));
  if (!A.size || !B.size) return 0;
  let hits = 0;
  for (const w of A) if (B.has(w)) hits++;
  return hits / Math.max(A.size, B.size);
}

/** Return buildings ranked by closeness to the user's
 *  buildingAddress + city. Best matches first. */
export function suggestBuildingsForUser(user, buildings) {
  if (!user || !Array.isArray(buildings)) return [];
  const needle = `${user.buildingAddress || ""} ${user.city || ""}`;
  return buildings
    .map((b) => {
      const hay = `${b.address || ""} ${b.city || ""} ${b.name || ""}`;
      return { building: b, score: similarityScore(needle, hay) };
    })
    .filter((x) => x.score >= 0.4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}
