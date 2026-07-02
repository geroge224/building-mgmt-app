/* =============================================================
   documentService — Firestore CRUD for buildingDocuments/{docId}.

   Fields:
     id, buildingId, title, type, fileUrl,
     visibleToTenants, createdAt, expiresAt, uploadedBy
   ============================================================= */

import {
  collection, doc, addDoc, getDocs, deleteDoc, updateDoc,
  query, where, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

const COL = "buildingDocuments";

function shape(d, id) { return { id, ...d }; }

/** Tenant-visible documents for a building. */
export async function getBuildingDocumentsForTenant(buildingId) {
  if (!buildingId) return [];
  try {
    const q = query(collection(db, COL),
      where("buildingId", "==", buildingId),
      where("visibleToTenants", "==", true));
    const snap = await getDocs(q);
    const now = Date.now();
    return snap.docs.map((d) => shape(d.data(), d.id))
      .filter((d) => {
        const exp = d.expiresAt?.toDate ? d.expiresAt.toDate().getTime()
                  : d.expiresAt ? new Date(d.expiresAt).getTime() : null;
        return !exp || exp > now;
      })
      .sort((a, b) => {
        const at = a.createdAt?.toDate ? a.createdAt.toDate().getTime()
                  : a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bt = b.createdAt?.toDate ? b.createdAt.toDate().getTime()
                  : b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bt - at;
      });
  } catch (err) {
    console.warn("[documents] read failed", err?.code);
    return [];
  }
}

/** Admin: all documents for a building. */
export async function getBuildingDocuments(buildingId) {
  if (!buildingId) return [];
  const q = query(collection(db, COL),
    where("buildingId", "==", buildingId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => shape(d.data(), d.id));
}

export async function createBuildingDocument(data, user) {
  const payload = {
    buildingId:       data?.buildingId || "",
    title:            (data?.title || "").trim(),
    type:             data?.type || "other",
    fileUrl:          data?.fileUrl || "",
    visibleToTenants: data?.visibleToTenants !== false,
    expiresAt:        data?.expiresAt || null,
    uploadedBy:       user?.uid || user?.id || "",
    createdAt:        serverTimestamp(),
  };
  const ref = await addDoc(collection(db, COL), payload);
  return { id: ref.id, ...payload };
}

export async function deleteBuildingDocument(id) {
  if (!id) return;
  await deleteDoc(doc(db, COL, id));
}

export async function updateBuildingDocument(id, patch) {
  if (!id || !patch) return;
  await updateDoc(doc(db, COL, id), { ...patch });
}
