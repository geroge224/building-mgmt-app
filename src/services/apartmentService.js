/* =============================================================
   apartmentService — Firestore CRUD for apartments/{apartmentId}.

   Fields: id, buildingId, apartmentNumber, floor,
           tenantUserIds[], ownerName, phone, notes,
           createdAt, updatedAt
   ============================================================= */

import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp, arrayUnion, arrayRemove,
} from "firebase/firestore";
import { db } from "../firebase";

const COL = "apartments";

function shape(data, id) {
  if (!data) return null;
  return {
    id,
    buildingId:      data.buildingId || "",
    apartmentNumber: data.apartmentNumber || "",
    floor:           data.floor || "",
    entrance:        data.entrance || "",
    tenantUserIds:   Array.isArray(data.tenantUserIds) ? data.tenantUserIds : [],
    ownerName:       data.ownerName || "",
    phone:           data.phone || "",
    notes:           data.notes || "",
    createdAt:       data.createdAt || null,
    updatedAt:       data.updatedAt || null,
  };
}

export async function getApartmentsByBuilding(buildingId) {
  if (!buildingId) return [];
  const q = query(collection(db, COL),
    where("buildingId", "==", buildingId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => shape(d.data(), d.id))
    .sort((a, b) => String(a.apartmentNumber).localeCompare(
                    String(b.apartmentNumber), undefined, { numeric: true }));
}

export async function getApartment(id) {
  if (!id) return null;
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? shape(snap.data(), snap.id) : null;
}

export async function createApartment(data) {
  const ref = doc(collection(db, COL));
  const payload = {
    buildingId:      data?.buildingId || "",
    apartmentNumber: String(data?.apartmentNumber || "").trim(),
    floor:           String(data?.floor || "").trim(),
    entrance:        String(data?.entrance || "").trim(),
    tenantUserIds:   data?.tenantUserIds || [],
    ownerName:       data?.ownerName || "",
    phone:           data?.phone || "",
    notes:           data?.notes || "",
    createdAt:       serverTimestamp(),
    updatedAt:       serverTimestamp(),
  };
  await setDoc(ref, payload);
  return shape(payload, ref.id);
}

export async function updateApartment(id, patch) {
  if (!id || !patch) return null;
  const clean = { ...patch }; delete clean.id;
  clean.updatedAt = serverTimestamp();
  await updateDoc(doc(db, COL, id), clean);
  return getApartment(id);
}

export async function deleteApartment(id) {
  if (!id) return;
  await deleteDoc(doc(db, COL, id));
}

/** Spec alias for `assignTenant`. */
export const assignTenantToApartment = (apartmentId, uid) => assignTenant(apartmentId, uid);

export async function assignTenant(apartmentId, uid) {
  if (!apartmentId || !uid) return;
  await updateDoc(doc(db, COL, apartmentId), {
    tenantUserIds: arrayUnion(uid),
    updatedAt: serverTimestamp(),
  });
}

export async function removeTenant(apartmentId, uid) {
  if (!apartmentId || !uid) return;
  await updateDoc(doc(db, COL, apartmentId), {
    tenantUserIds: arrayRemove(uid),
    updatedAt: serverTimestamp(),
  });
}
