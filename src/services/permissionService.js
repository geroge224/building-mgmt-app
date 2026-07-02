/* =============================================================
   permissionService — single source of truth for role-based access.
   Pure functions only. UI components and other services call into
   here so the same rule is enforced everywhere.

   Roles (canonical):
     "admin"      — AR FAMILY GROUP management company. Full access.
     "committee"  — Building committee (ועד בית). Single building only.
     "tenant"     — Apartment tenant. Own tickets only.
     "technician" — Vendor / handyman. Assigned tickets only.

   Spec aliases supported: "buildingCommittee" === "committee".
   ============================================================= */

import { ROLES } from "../lib/constants";

/** Map any incoming role string (incl. spec alias) to canonical. */
export function normalizeRole(role) {
  if (!role) return ROLES.TENANT;
  if (role === "buildingCommittee") return ROLES.COMMITTEE;
  return role;
}

/** All building ids this user is associated with. */
function buildingIdsOf(user) {
  const ids = new Set();
  if (user?.buildingId) ids.add(user.buildingId);
  (user?.buildingIds || []).forEach((id) => id && ids.add(id));
  return ids;
}

/* ---------- Ticket-level ---------- */

export function canViewTicket(user, ticket) {
  if (!user || !ticket) return false;
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return true;
  if (role === ROLES.COMMITTEE) {
    return buildingIdsOf(user).has(ticket.buildingId);
  }
  if (role === ROLES.TECHNICIAN) {
    if (ticket.assignedTechnicianId &&
        ticket.assignedTechnicianId === (user.uid || user.id)) return true;
    if (ticket.assignedTechnicianEmail &&
        ticket.assignedTechnicianEmail === (user.email || "").toLowerCase()) return true;
    return false;
  }
  // tenant
  return ticket.userId === (user.uid || user.id);
}

export function canManageTicket(user, ticket) {
  if (!user) return false;
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return true;
  if (role === ROLES.COMMITTEE) {
    return buildingIdsOf(user).has(ticket?.buildingId);
  }
  if (role === ROLES.TECHNICIAN) return canViewTicket(user, ticket);
  return false;
}

/* ---------- Building-level ---------- */

export function canViewBuilding(user, buildingId) {
  if (!user || !buildingId) return false;
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return true;
  if (role === ROLES.COMMITTEE) return buildingIdsOf(user).has(buildingId);
  // tenants & technicians: only their own building (read-only context)
  return buildingIdsOf(user).has(buildingId);
}

export function canManageBuilding(user, buildingId) {
  if (!user) return false;
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return true;
  // Committee gets limited per-building admin (tenants, inspections)
  if (role === ROLES.COMMITTEE) return buildingIdsOf(user).has(buildingId);
  return false;
}

/* ---------- System-level ---------- */

export function canAccessAdmin(user) {
  const role = normalizeRole(user?.role);
  return role === ROLES.ADMIN || role === ROLES.COMMITTEE;
}

export function canManageUsers(user) {
  return normalizeRole(user?.role) === ROLES.ADMIN;
}

export function canManageRoles(user) {
  return normalizeRole(user?.role) === ROLES.ADMIN;
}

export function canManageGlobalSettings(user) {
  return normalizeRole(user?.role) === ROLES.ADMIN;
}

export function canViewAllReports(user) {
  return normalizeRole(user?.role) === ROLES.ADMIN;
}

/* ---------- List filters ---------- */

export function visibleTickets(user, tickets) {
  if (!user) return [];
  return (tickets || []).filter((t) => canViewTicket(user, t));
}

export function visibleBuildings(user, buildings) {
  if (!user) return [];
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return buildings || [];
  const ids = buildingIdsOf(user);
  return (buildings || []).filter((b) => ids.has(b.id));
}

export function visibleInspections(user, inspections) {
  if (!user) return [];
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return inspections || [];
  const ids = buildingIdsOf(user);
  return (inspections || []).filter((i) => ids.has(i.buildingId));
}

export function visibleUsers(user, users) {
  if (!user) return [];
  const role = normalizeRole(user.role);
  if (role === ROLES.ADMIN) return users || [];
  if (role === ROLES.COMMITTEE) {
    const ids = buildingIdsOf(user);
    return (users || []).filter((u) => ids.has(u.buildingId));
  }
  return [user];
}
