/* =============================================================
   userService — Firestore CRUD for users/{uid} and pendingUsers/{email}.

   Profile shape (canonical Firestore document, keys aligned with spec):
     uid, fullName, email, phone, role, isActive,
     buildingId, buildingIds, apartmentId, apartmentNumber,
     language, provider, technicianId,
     createdAt, updatedAt

   IMPORTANT:
   - Tenants/Committee/Technicians cannot change their own role.
   - Only admin should call updateUserRole(); enforced in UI + Firestore rules.
   - When admin "invites" by email and the user has not registered yet, we
     create pendingUsers/{lowercased-email}. On the next login attempt
     AuthContext.ensureProfile() should consume that doc.
   ============================================================= */

import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, arrayUnion,
} from "firebase/firestore";
import { db } from "../firebase";

const USERS = "users";
const PENDING = "pendingUsers";

/* ---------- shape helpers ---------- */
export function shapeUser(snapData, uid) {
  if (!snapData) return null;
  return {
    id:               uid,
    uid,
    fullName:         snapData.fullName || "",
    email:            snapData.email || "",
    phone:            snapData.phone || "",
    role:             snapData.role || "tenant",
    isActive:         snapData.isActive !== false,
    buildingId:       snapData.buildingId || "",
    buildingIds:      Array.isArray(snapData.buildingIds) ? snapData.buildingIds : [],
    apartmentId:      snapData.apartmentId || "",
    apartmentNumber:  snapData.apartmentNumber || snapData.apartment || "",
    apartment:        snapData.apartmentNumber || snapData.apartment || "",
    buildingAddress:  snapData.buildingAddress || "",
    city:             snapData.city || "",
    floor:            snapData.floor || "",
    entrance:         snapData.entrance || "",
    notes:            snapData.notes || "",
    profileCompleted:       snapData.profileCompleted === true,
    profilePendingApproval: snapData.profilePendingApproval === true,
    adminMessage:           snapData.adminMessage || "",
    language:         snapData.language || "he",
    provider:         snapData.provider || "email",
    technicianId:     snapData.technicianId || null,
    createdAt:        snapData.createdAt || null,
    updatedAt:        snapData.updatedAt || null,
  };
}

/* ---------- queries ---------- */
export async function getUsers() {
  const snap = await getDocs(collection(db, USERS));
  return snap.docs.map((d) => shapeUser(d.data(), d.id));
}

export async function getUser(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, USERS, uid));
  return snap.exists() ? shapeUser(snap.data(), uid) : null;
}

export async function getUsersByBuilding(buildingId) {
  if (!buildingId) return [];
  const q = query(collection(db, USERS), where("buildingId", "==", buildingId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shapeUser(d.data(), d.id));
}

export async function getUsersByRole(role) {
  if (!role) return [];
  const q = query(collection(db, USERS), where("role", "==", role));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shapeUser(d.data(), d.id));
}

export async function getPendingUsers() {
  const snap = await getDocs(collection(db, PENDING));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/* ---------- mutations ---------- */

/** Admin only. Set canonical role. */
export async function updateUserRole(uid, role) {
  await updateDoc(doc(db, USERS, uid),
    { role, updatedAt: serverTimestamp() });
}

/** Attach a user to a building (sets buildingId + arrayUnion buildingIds).
 *  Optional `data` may include { apartmentNumber, floor, entrance,
 *  apartmentId } and is merged into the user doc. Use the
 *  buildingService.assignUserToBuilding() for a transactional version
 *  that also touches the building's *UserIds arrays. */
export async function assignUserToBuilding(uid, buildingId, data = {}) {
  if (!uid) return;
  const patch = {
    buildingId: buildingId || "",
    buildingIds: buildingId ? arrayUnion(buildingId) : [],
    updatedAt:  serverTimestamp(),
  };
  if (data.apartmentNumber !== undefined) patch.apartmentNumber = String(data.apartmentNumber).trim();
  if (data.apartmentId     !== undefined) patch.apartmentId     = data.apartmentId || "";
  if (data.floor           !== undefined) patch.floor           = String(data.floor).trim();
  if (data.entrance        !== undefined) patch.entrance        = String(data.entrance).trim();
  await setDoc(doc(db, USERS, uid), patch, { merge: true });
}

export async function assignUserToApartment(uid, apartmentId, apartmentNumber = "") {
  await updateDoc(doc(db, USERS, uid), {
    apartmentId: apartmentId || "",
    apartmentNumber: apartmentNumber || "",
    updatedAt: serverTimestamp(),
  });
}

export async function setUserActive(uid, isActive) {
  await updateDoc(doc(db, USERS, uid),
    { isActive: !!isActive, updatedAt: serverTimestamp() });
}

export async function deactivateUser(uid) { return setUserActive(uid, false); }
export async function activateUser(uid)   { return setUserActive(uid, true);  }

export async function patchUser(uid, patch) {
  if (!uid || !patch) return;
  await updateDoc(doc(db, USERS, uid),
    { ...patch, updatedAt: serverTimestamp() });
}

export async function deleteUser(uid) {
  if (!uid) return;
  await deleteDoc(doc(db, USERS, uid));
}

/* ---------- pending invites ---------- */

/**
 * Create a "pending" profile keyed by lowercased email.
 * When the user later registers with that email, AuthContext should
 * read pendingUsers/{email}, copy role/building/apartment to
 * users/{uid}, then delete the pending record.
 */
export async function invitePendingUser({
  email, fullName, role, buildingId, apartmentId, apartmentNumber, phone,
}) {
  const key = (email || "").trim().toLowerCase();
  if (!key) throw new Error("email required");
  await setDoc(doc(db, PENDING, key), {
    email: key,
    fullName: fullName || "",
    role: role || "tenant",
    buildingId: buildingId || "",
    apartmentId: apartmentId || "",
    apartmentNumber: apartmentNumber || "",
    phone: phone || "",
    createdAt: serverTimestamp(),
  }, { merge: true });
  return key;
}

export async function consumePendingByEmail(email) {
  const key = (email || "").trim().toLowerCase();
  if (!key) return null;
  const ref = doc(db, PENDING, key);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  await deleteDoc(ref).catch(() => {});
  return data;
}
