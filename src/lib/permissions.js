/* Permission + urgency helpers, role-aware ticket filtering, stats. */

import { URGENT_CATEGORIES, ROLES } from "./constants";

export function isUrgent(ticket) {
  if (!ticket) return false;
  if (ticket.priority === "חירום") return true;
  return URGENT_CATEGORIES.has(ticket.category);
}

/** Return true if `user` is allowed to see `ticket`. */
export function canViewTicket(user, ticket) {
  if (!user || !ticket) return false;
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.COMMITTEE)
    return !!user.buildingId && ticket.buildingId === user.buildingId;
  if (user.role === ROLES.TECHNICIAN)
    return !!ticket.assignedTechnicianEmail &&
           ticket.assignedTechnicianEmail === (user.email || "").toLowerCase();
  // tenant
  return ticket.userId === user.id;
}

/** True if `user` is allowed to make admin-style mutations on a ticket. */
export function canManageTicket(user, ticket) {
  if (!user) return false;
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.COMMITTEE)
    return !!user.buildingId && ticket?.buildingId === user.buildingId;
  if (user.role === ROLES.TECHNICIAN)
    return !!ticket?.assignedTechnicianEmail &&
           ticket.assignedTechnicianEmail === (user.email || "").toLowerCase();
  return false;
}

export function visibleTickets(user, tickets) {
  if (!user) return [];
  return (tickets || []).filter((t) => canViewTicket(user, t));
}

/** Build aggregate stats for a list of tickets. */
export function computeStats(tickets, buildings = []) {
  const total = tickets.length;
  const counts = { "פתוח": 0, "בטיפול": 0, "הושלם": 0, "בוטל": 0 };
  const byCat = {};
  const byBuilding = {};
  let durSum = 0;
  let durN = 0;

  for (const t of tickets) {
    if (counts[t.status] !== undefined) counts[t.status]++;
    byCat[t.category] = (byCat[t.category] || 0) + 1;
    if (t.buildingId) byBuilding[t.buildingId] = (byBuilding[t.buildingId] || 0) + 1;
    if (t.status === "הושלם" && t.completedAt && t.createdAt) {
      const ms = new Date(t.completedAt) - new Date(t.createdAt);
      if (ms > 0) { durSum += ms; durN++; }
    }
  }

  const topCategory = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const topBuildingEntry = Object.entries(byBuilding).sort((a, b) => b[1] - a[1])[0];
  const topBuilding = topBuildingEntry
    ? {
        id: topBuildingEntry[0],
        count: topBuildingEntry[1],
        name: (buildings.find((b) => b.id === topBuildingEntry[0])?.name) || "—",
      }
    : null;

  const avgHandlingHours = durN ? durSum / durN / 3.6e6 : 0;

  return {
    total,
    counts,
    byCategory: byCat,
    byBuilding,
    urgent: tickets.filter(isUrgent).length,
    topCategory: topCategory ? { name: topCategory[0], count: topCategory[1] } : null,
    topBuilding,
    avgHandlingHours,
  };
}

export function formatHours(h) {
  if (!h || !isFinite(h)) return "—";
  if (h < 1) return `${Math.round(h * 60)} דק׳`;
  if (h < 48) return `${h.toFixed(1)} שעות`;
  return `${(h / 24).toFixed(1)} ימים`;
}
