/* =============================================================
   tenantDashboardService — aggregator used by TenantDashboard.

   Pulls everything a tenant home screen needs in one call, so the
   component stays declarative. Sources:
     - building     : Firestore (buildings/{buildingId})
     - tickets      : localStorage (current source) + Firestore merge
     - announcements: Firestore + localStorage fallback
     - documents    : Firestore (visibleToTenants only)

   Why merge tickets: TenantTicketForm still writes to localStorage
   during Phase 1. When Phase 2 migrates ticket writes to Firestore,
   the local source list will simply go empty and this merge becomes
   a no-op.
   ============================================================= */

import { getBuildingById } from "./buildingService";
import { getTicketsByUser } from "./ticketService";
import { getBuildingAnnouncements } from "./announcementService";
import { getBuildingDocumentsForTenant } from "./documentService";
import { loadUserTickets } from "../lib/storage";

const OPEN_STATUSES = new Set(["פתוח", "בטיפול"]);
const CLOSED_STATUSES = new Set(["הושלם", "בוטל"]);

function uidOf(profile) { return profile?.uid || profile?.id || ""; }

export async function getTenantBuilding(userProfile) {
  const id = userProfile?.buildingId;
  if (!id) return null;
  try { return await getBuildingById(id); }
  catch (err) { console.warn("[tenant] building fetch failed", err?.code); return null; }
}

/** Local + Firestore tickets for this tenant, deduped by id, newest-first. */
export async function getTenantTickets(userProfile) {
  const uid = uidOf(userProfile);
  if (!uid) return [];
  const local = loadUserTickets(uid) || [];
  let remote = [];
  try { remote = await getTicketsByUser(uid); }
  catch (err) { console.warn("[tenant] FS tickets read failed", err?.code); }
  const map = new Map();
  for (const t of [...remote, ...local]) if (t?.id) map.set(t.id, t);
  return Array.from(map.values()).sort((a, b) => {
    const at = a.createdAt?.toDate ? a.createdAt.toDate().getTime()
              : a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bt = b.createdAt?.toDate ? b.createdAt.toDate().getTime()
              : b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bt - at;
  });
}

export function isOpen(t)   { return OPEN_STATUSES.has(t?.status); }
export function isClosed(t) { return CLOSED_STATUSES.has(t?.status); }

export async function getTenantActiveTickets(userProfile) {
  const all = await getTenantTickets(userProfile);
  return all.filter(isOpen);
}

export async function getTenantHomeData(userProfile) {
  const buildingId = userProfile?.buildingId || "";
  const [building, tickets, announcements, documents] = await Promise.all([
    getTenantBuilding(userProfile),
    getTenantTickets(userProfile),
    getBuildingAnnouncements(buildingId),
    getBuildingDocumentsForTenant(buildingId),
  ]);

  const active = tickets.filter(isOpen);
  const closed = tickets.filter(isClosed);
  // Recently closed and not yet rated
  const pendingRating = closed.find((t) => !t.rating);

  return { building, tickets, active, closed, pendingRating, announcements, documents };
}
