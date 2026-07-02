/* =============================================================
   ticketService — Firestore CRUD for tickets/{ticketId}, with role
   awareness baked in. UI should ALWAYS go through
   getTicketsForCurrentRole(userProfile) so the right WHERE clauses
   are applied (matches firestore.rules).
   ============================================================= */

import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { normalizeRole } from "./permissionService";
import { ROLES } from "../lib/constants";
import { rateTicket as rateLocalTicket } from "../lib/storage";

const COL = "tickets";

function shape(data, id) {
  if (!data) return null;
  return { id, ...data };
}

/* ---------- writes ---------- */
export async function createTicket(data) {
  const payload = {
    ticketNumber: data?.ticketNumber || "",
    userId:       data?.userId || "",
    tenantName:   data?.tenantName || data?.fullName || "",
    tenantEmail:  (data?.tenantEmail || data?.email || "").toLowerCase(),
    tenantPhone:  data?.tenantPhone || data?.phone || "",
    buildingId:        data?.buildingId || "",
    buildingName:      data?.buildingName || "",
    buildingAddress:   data?.buildingAddress || "",
    apartmentId:       data?.apartmentId || "",
    apartmentNumber:   data?.apartmentNumber || data?.apartment || "",
    category:    data?.category || "אחר",
    urgency:     data?.urgency || data?.priority || "רגיל",
    description: data?.description || "",
    status:      data?.status || "פתוח",
    imageUrl:    data?.imageUrl || "",
    afterImageUrl: data?.afterImageUrl || "",
    assignedTechnicianId:    data?.assignedTechnicianId    || "",
    assignedTechnicianEmail: (data?.assignedTechnicianEmail || "").toLowerCase(),
    assignedTechnicianName:  data?.assignedTechnicianName  || "",
    adminNotes:  data?.adminNotes || "",
    timeline:    data?.timeline || [],
    rating:      data?.rating || null,
    createdAt:   serverTimestamp(),
    updatedAt:   serverTimestamp(),
    closedAt:    null,
  };
  const ref = await addDoc(collection(db, COL), payload);
  return { id: ref.id, ...payload };
}

export async function updateTicket(id, patch) {
  if (!id || !patch) return null;
  const clean = { ...patch }; delete clean.id;
  clean.updatedAt = serverTimestamp();
  if ((clean.status === "הושלם" || clean.status === "בוטל") && !clean.closedAt) {
    clean.closedAt = serverTimestamp();
  }
  await updateDoc(doc(db, COL, id), clean);
  return getTicket(id);
}

export async function deleteTicket(id) {
  if (!id) return;
  await deleteDoc(doc(db, COL, id));
}

/* ---------- reads ---------- */
export async function getTicket(id) {
  if (!id) return null;
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? shape(snap.data(), snap.id) : null;
}

export async function getAllTicketsForAdmin() {
  const snap = await getDocs(
    query(collection(db, COL), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => shape(d.data(), d.id));
}

export async function getTicketsByBuilding(buildingId) {
  if (!buildingId) return [];
  const q = query(collection(db, COL),
    where("buildingId", "==", buildingId),
    orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shape(d.data(), d.id));
}

export async function getTicketsByUser(uid) {
  if (!uid) return [];
  const q = query(collection(db, COL),
    where("userId", "==", uid),
    orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shape(d.data(), d.id));
}

export async function getTicketsByTechnician(uid) {
  if (!uid) return [];
  const q = query(collection(db, COL),
    where("assignedTechnicianId", "==", uid),
    orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shape(d.data(), d.id));
}

/** Save a tenant rating onto a ticket. Works against both
 *  localStorage-shaped ticket IDs (BM-YYYY-NNNN) and Firestore IDs.
 *  We try Firestore first; if the doc doesn't exist we fall back to
 *  the local-storage rateTicket() helper. */
export async function rateTicketUnified(ticket, stars, comment) {
  const id = typeof ticket === "string" ? ticket : ticket?.id;
  if (!id) return null;
  const rating = {
    stars:   Math.max(1, Math.min(5, Number(stars) || 0)),
    comment: comment || "",
    at:      new Date().toISOString(),
  };
  // Try Firestore. If the doc doesn't exist, fall back to localStorage.
  try {
    const existing = await getTicket(id);
    if (existing) {
      await updateTicket(id, { rating, ratedAt: new Date().toISOString() });
      return { source: "firestore", rating };
    }
  } catch (_) { /* fall through to local */ }
  try {
    rateLocalTicket(id, { stars: rating.stars, comment: rating.comment });
    return { source: "local", rating };
  } catch (err) {
    console.error("[rateTicket] local fallback failed", err);
    throw err;
  }
}

/** Single entry point used by UI — picks the right query for the role. */
export async function getTicketsForCurrentRole(userProfile) {
  if (!userProfile) return [];
  const role = normalizeRole(userProfile.role);
  if (role === ROLES.ADMIN)      return getAllTicketsForAdmin();
  if (role === ROLES.COMMITTEE)  return getTicketsByBuilding(userProfile.buildingId);
  if (role === ROLES.TECHNICIAN) return getTicketsByTechnician(userProfile.uid || userProfile.id);
  return getTicketsByUser(userProfile.uid || userProfile.id);
}
