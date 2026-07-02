/* =============================================================
   activityLogService — Firestore CRUD for activityLogs/{logId}.
   Append-only audit trail for admin / committee actions.
   ============================================================= */

import {
  collection, addDoc, getDocs, query, where, orderBy, limit,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

const COL = "activityLogs";

export async function logActivity({
  user, action, relatedType, relatedId, buildingId, meta,
}) {
  try {
    await addDoc(collection(db, COL), {
      userId:      user?.uid || user?.id || "",
      userName:    user?.fullName || user?.email || "—",
      role:        user?.role || "guest",
      action:      action || "",
      relatedType: relatedType || "",
      relatedId:   relatedId || "",
      buildingId:  buildingId || "",
      meta:        meta || null,
      createdAt:   serverTimestamp(),
    });
  } catch (err) {
    // Logging must never block business actions.
    console.warn("[activityLog] write failed", err);
  }
}

export async function getRecentActivity(max = 100) {
  const q = query(collection(db, COL),
    orderBy("createdAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getActivityByBuilding(buildingId, max = 100) {
  if (!buildingId) return [];
  const q = query(collection(db, COL),
    where("buildingId", "==", buildingId),
    orderBy("createdAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
