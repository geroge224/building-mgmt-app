/* =============================================================
   buildingService — Firestore CRUD for buildings/{buildingId}.

   Fields (per spec):
     id, name, address, city, serviceType, status,
     committeeUserIds[], managerUserIds[], technicianIds[],
     notes, unitsCount, createdAt, updatedAt
   ============================================================= */

import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp, arrayUnion, arrayRemove, writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";

const COL = "buildings";

function shapeBuilding(data, id) {
  if (!data) return null;
  return {
    id,
    // Canonical "name" field; "buildingName" alias kept for compatibility
    // with the spec verbiage.
    name:             data.name || data.buildingName || "",
    buildingName:     data.name || data.buildingName || "",
    address:          data.address || "",
    street:           data.street || "",
    houseNumber:      data.houseNumber || "",
    city:             data.city || "",
    entranceCount:    Number(data.entranceCount) || 0,
    floors:           Number(data.floors) || 0,
    apartmentCount:   Number(data.apartmentCount ?? data.unitsCount) || 0,
    unitsCount:       Number(data.apartmentCount ?? data.unitsCount) || 0,
    serviceType:      data.serviceType || "full",
    status:           data.status || "active",
    contractStatus:   data.contractStatus || "before_contract",
    startDate:        data.startDate || null,
    committeeUserIds: Array.isArray(data.committeeUserIds) ? data.committeeUserIds : [],
    managerUserIds:   Array.isArray(data.managerUserIds)   ? data.managerUserIds   : [],
    technicianIds:    Array.isArray(data.technicianIds)    ? data.technicianIds    : [],
    tenantUserIds:    Array.isArray(data.tenantUserIds)    ? data.tenantUserIds    : [],
    notes:            data.notes || "",
    createdBy:        data.createdBy || "",
    createdAt:        data.createdAt || null,
    updatedAt:        data.updatedAt || null,
  };
}

export async function getBuildings() {
  const snap = await getDocs(query(collection(db, COL), orderBy("name")));
  return snap.docs.map((d) => shapeBuilding(d.data(), d.id));
}

export async function getBuildingById(id) {
  if (!id) return null;
  const snap = await getDoc(doc(db, COL, id));
  return snap.exists() ? shapeBuilding(snap.data(), snap.id) : null;
}

export async function createBuilding(data, user) {
  const ref = doc(collection(db, COL));
  // The spec uses "buildingName" but the rest of the app reads "name";
  // we accept either and normalise.
  const name = ((data?.buildingName ?? data?.name) || "").trim()
            || (data?.address || "").trim();
  const apt  = Number(data?.apartmentCount ?? data?.unitsCount) || 0;
  const payload = {
    name,
    address:          (data?.address || "").trim(),
    street:           (data?.street || "").trim(),
    houseNumber:      (data?.houseNumber || "").toString().trim(),
    city:             (data?.city || "").trim(),
    entranceCount:    Number(data?.entranceCount) || 0,
    floors:           Number(data?.floors) || 0,
    apartmentCount:   apt,
    unitsCount:       apt,
    serviceType:      data?.serviceType    || "full",
    status:           data?.status         || "setup",
    contractStatus:   data?.contractStatus || "before_contract",
    startDate:        data?.startDate || null,
    committeeUserIds: data?.committeeUserIds || [],
    managerUserIds:   data?.managerUserIds   || [],
    technicianIds:    data?.technicianIds    || [],
    tenantUserIds:    data?.tenantUserIds    || [],
    notes:            data?.notes || "",
    createdBy:        user?.uid || user?.id || "",
    createdAt:        serverTimestamp(),
    updatedAt:        serverTimestamp(),
  };
  await setDoc(ref, payload);
  return shapeBuilding(payload, ref.id);
}

export async function updateBuilding(id, patch) {
  if (!id || !patch) return null;
  const clean = { ...patch };
  delete clean.id;
  clean.updatedAt = serverTimestamp();
  // Mirror name/buildingName so callers can pass either field.
  if ("buildingName" in clean && !("name" in clean)) {
    clean.name = clean.buildingName;
    delete clean.buildingName;
  }
  // Keep unitsCount + apartmentCount in sync (legacy + spec).
  if ("apartmentCount" in clean) {
    clean.apartmentCount = Number(clean.apartmentCount) || 0;
    clean.unitsCount     = clean.apartmentCount;
  } else if ("unitsCount" in clean) {
    clean.unitsCount     = Number(clean.unitsCount) || 0;
    clean.apartmentCount = clean.unitsCount;
  }
  if ("entranceCount" in clean) clean.entranceCount = Number(clean.entranceCount) || 0;
  if ("floors"        in clean) clean.floors        = Number(clean.floors)        || 0;
  await updateDoc(doc(db, COL, id), clean);
  return getBuildingById(id);
}

export async function deleteBuilding(id) {
  if (!id) return;
  await deleteDoc(doc(db, COL, id));
}

/** Soft archive — keeps history. */
export async function archiveBuilding(id) {
  return updateBuilding(id, { status: "archived" });
}

/* ---------- relationships ---------- */
export async function assignCommitteeMember(buildingId, uid) {
  if (!buildingId || !uid) return;
  await updateDoc(doc(db, COL, buildingId), {
    committeeUserIds: arrayUnion(uid),
    updatedAt: serverTimestamp(),
  });
}

export async function removeCommitteeMember(buildingId, uid) {
  if (!buildingId || !uid) return;
  await updateDoc(doc(db, COL, buildingId), {
    committeeUserIds: arrayRemove(uid),
    updatedAt: serverTimestamp(),
  });
}

export async function assignTechnician(buildingId, uid) {
  if (!buildingId || !uid) return;
  await updateDoc(doc(db, COL, buildingId), {
    technicianIds: arrayUnion(uid),
    updatedAt: serverTimestamp(),
  });
}

export async function removeTechnician(buildingId, uid) {
  if (!buildingId || !uid) return;
  await updateDoc(doc(db, COL, buildingId), {
    technicianIds: arrayRemove(uid),
    updatedAt: serverTimestamp(),
  });
}

/* =============================================================
   Unified "assign user to building".
   Atomically updates both sides via writeBatch:
     1) users/{uid} — role / buildingId / buildingIds / apt fields,
                      profileCompleted=true, profilePendingApproval=false
     2) buildings/{buildingId} — push uid into the right id array.
   Admin role is never silently downgraded.

   role:           "tenant" | "buildingCommittee" | "committee" | "technician"
   apartmentData:  { apartmentNumber, floor, entrance, apartmentId } (optional)
   ============================================================= */
const VALID_ROLES = new Set(["tenant", "committee", "buildingCommittee", "technician"]);

export async function assignUserToBuilding(
  buildingId, uid, role = "tenant", apartmentData = {}, opts = {}
) {
  if (!buildingId || !uid) throw new Error("buildingId + uid required");
  const canonRole = role === "buildingCommittee" ? "committee" : role;
  if (!VALID_ROLES.has(role)) throw new Error(`invalid role: ${role}`);

  // Read user first so we never overwrite an admin without consent.
  const userRef = doc(db, "users", uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) throw new Error("user not found");
  const userData = userSnap.data() || {};
  if (userData.role === "admin" && !opts.allowAdminDowngrade) {
    // Keep admin role intact, only attach building to their buildingIds.
    const batch = writeBatch(db);
    batch.set(userRef, {
      buildingIds: arrayUnion(buildingId),
      updatedAt:   serverTimestamp(),
    }, { merge: true });
    batch.set(doc(db, COL, buildingId), {
      managerUserIds: arrayUnion(uid),
      updatedAt:      serverTimestamp(),
    }, { merge: true });
    await batch.commit();
    return { keptAdminRole: true };
  }

  const batch = writeBatch(db);

  // 1) user patch
  const userPatch = {
    role:                 canonRole,
    buildingId:           buildingId,
    buildingIds:          arrayUnion(buildingId),
    profileCompleted:     true,
    profilePendingApproval: false,
    adminMessage:         "",
    updatedAt:            serverTimestamp(),
  };
  if (canonRole === "tenant") {
    if (apartmentData.apartmentNumber !== undefined)
      userPatch.apartmentNumber = String(apartmentData.apartmentNumber).trim();
    if (apartmentData.apartmentId !== undefined)
      userPatch.apartmentId     = apartmentData.apartmentId || "";
    if (apartmentData.floor !== undefined)
      userPatch.floor    = String(apartmentData.floor).trim();
    if (apartmentData.entrance !== undefined)
      userPatch.entrance = String(apartmentData.entrance).trim();
  }
  batch.set(userRef, userPatch, { merge: true });

  // 2) building patch — push into the right list
  const arrField =
    canonRole === "tenant"     ? "tenantUserIds"
  : canonRole === "committee"  ? "committeeUserIds"
  : canonRole === "technician" ? "technicianIds"
  : null;
  if (arrField) {
    batch.set(doc(db, COL, buildingId), {
      [arrField]: arrayUnion(uid),
      updatedAt:  serverTimestamp(),
    }, { merge: true });
  }

  await batch.commit();
  return { ok: true };
}

/** Remove a user from a building — wipes the back-link from both sides. */
export async function removeUserFromBuilding(buildingId, uid) {
  if (!buildingId || !uid) return;
  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid), {
    buildingIds: arrayRemove(buildingId),
    updatedAt:   serverTimestamp(),
  }, { merge: true });
  batch.set(doc(db, COL, buildingId), {
    tenantUserIds:    arrayRemove(uid),
    committeeUserIds: arrayRemove(uid),
    technicianIds:    arrayRemove(uid),
    managerUserIds:   arrayRemove(uid),
    updatedAt:        serverTimestamp(),
  }, { merge: true });
  await batch.commit();
}

/** Spec alias. */
export const deleteOrArchiveBuilding = archiveBuilding;
