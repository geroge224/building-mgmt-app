/* =============================================================
   announcementService — Firestore CRUD for announcements/{id}.
   Falls back to localStorage announcements (lib/announcements.js)
   during the transition so tenants never see an empty section
   if admins only created local announcements so far.

   Fields:
     id, buildingId, title, message, type,
     isActive, isGlobal, createdAt, expiresAt,
     createdBy, createdByName
   ============================================================= */

import {
  collection, doc, addDoc, getDocs, deleteDoc, updateDoc,
  query, where, orderBy, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import { announcementsForBuilding as localForBuilding } from "../lib/announcements";

const COL = "announcements";

function shape(d, id) {
  return { id, ...d };
}

/** Read merged: local + Firestore for a given building. Deduped by id. */
export async function getBuildingAnnouncements(buildingId) {
  const local = localForBuilding(buildingId || "");
  let remote = [];
  try {
    // Building-scoped
    if (buildingId) {
      const q1 = query(collection(db, COL),
        where("buildingId", "==", buildingId));
      const snap1 = await getDocs(q1);
      remote.push(...snap1.docs.map((d) => shape(d.data(), d.id)));
    }
    // Global broadcasts
    const q2 = query(collection(db, COL), where("isGlobal", "==", true));
    const snap2 = await getDocs(q2);
    remote.push(...snap2.docs.map((d) => shape(d.data(), d.id)));
  } catch (err) {
    // Firestore unreachable / missing index — fall back to local only.
    console.warn("[announcements] Firestore read failed", err?.code);
  }

  const all = [...remote, ...local];
  // Dedup by id
  const map = new Map();
  for (const a of all) if (a?.id) map.set(a.id, a);
  // Filter out expired + inactive
  const now = Date.now();
  return Array.from(map.values())
    .filter((a) => a.isActive !== false)
    .filter((a) => {
      const exp = a.expiresAt?.toDate ? a.expiresAt.toDate().getTime()
                : a.expiresAt ? new Date(a.expiresAt).getTime() : null;
      return !exp || exp > now;
    })
    .sort((a, b) => {
      const at = a.createdAt?.toDate ? a.createdAt.toDate().getTime()
                : a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bt = b.createdAt?.toDate ? b.createdAt.toDate().getTime()
                : b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bt - at;
    });
}

export async function createAnnouncement(data, user) {
  const payload = {
    buildingId:    data?.buildingId || "",
    isGlobal:      !data?.buildingId,
    title:         (data?.title || "").trim(),
    message:       (data?.message || "").trim(),
    type:          data?.type || "info",
    isActive:      true,
    expiresAt:     data?.expiresAt || null,
    createdBy:     user?.uid || user?.id || "",
    createdByName: user?.fullName || user?.email || "",
    createdAt:     serverTimestamp(),
  };
  const ref = await addDoc(collection(db, COL), payload);
  return { id: ref.id, ...payload };
}

export async function deleteAnnouncement(id) {
  if (!id) return;
  await deleteDoc(doc(db, COL, id));
}

export async function updateAnnouncement(id, patch) {
  if (!id || !patch) return;
  await updateDoc(doc(db, COL, id), { ...patch });
}
