/* =============================================================
   inspectionService — Firestore CRUD for periodicInspections/{id}.
   ============================================================= */

import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { normalizeRole } from "./permissionService";
import { ROLES } from "../lib/constants";

const COL = "periodicInspections";

function shape(data, id) {
  if (!data) return null;
  return { id, ...data };
}

export async function getInspections() {
  const snap = await getDocs(
    query(collection(db, COL), orderBy("nextInspectionDate")));
  return snap.docs.map((d) => shape(d.data(), d.id));
}

export async function getInspection(id) {
  if (!id) return null;
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? shape(snap.data(), snap.id) : null;
}

export async function getInspectionsByBuilding(buildingId) {
  if (!buildingId) return [];
  const q = query(collection(db, COL),
    where("buildingId", "==", buildingId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shape(d.data(), d.id));
}

export async function createInspection(data) {
  const payload = {
    buildingId:           data?.buildingId || "",
    buildingName:         data?.buildingName || "",
    name:                 data?.name || "",
    category:             data?.category || "other",
    description:          data?.description || "",
    frequency:            data?.frequency || "monthly",
    lastInspectionDate:   data?.lastInspectionDate || null,
    nextInspectionDate:   data?.nextInspectionDate || null,
    responsibleUserId:    data?.responsibleUserId || "",
    status:               data?.status || "pending",
    documentUrl:          data?.documentUrl || "",
    internalNotes:        data?.internalNotes || "",
    createdAt:            serverTimestamp(),
    updatedAt:            serverTimestamp(),
  };
  const ref = await addDoc(collection(db, COL), payload);
  return { id: ref.id, ...payload };
}

export async function updateInspection(id, patch) {
  if (!id || !patch) return null;
  const clean = { ...patch }; delete clean.id;
  clean.updatedAt = serverTimestamp();
  await updateDoc(doc(db, COL, id), clean);
  return getInspection(id);
}

export async function deleteInspection(id) {
  if (!id) return;
  await deleteDoc(doc(db, COL, id));
}

export async function getInspectionsForCurrentRole(userProfile) {
  if (!userProfile) return [];
  const role = normalizeRole(userProfile.role);
  if (role === ROLES.ADMIN)     return getInspections();
  if (role === ROLES.COMMITTEE) return getInspectionsByBuilding(userProfile.buildingId);
  return [];
}
