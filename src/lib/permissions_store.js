/* Role -> capability matrix (data only). Stored in localStorage so admins
   can edit it from the UI. The runtime guards in src/lib/permissions.js
   still apply for now; this store is the source of truth the UI displays. */

const KEY = "bm_permissions_v1";

export const PERMISSION_KEYS = [
  { key: "view_tickets",    label: "צפייה בקריאות" },
  { key: "change_status",   label: "שינוי סטטוס" },
  { key: "add_notes",       label: "הוספת הערות" },
  { key: "manage_tenants",  label: "ניהול דיירים" },
  { key: "manage_techs",    label: "ניהול טכנאים" },
  { key: "view_reports",    label: "צפייה בדוחות" },
  { key: "manage_perms",    label: "ניהול הרשאות" },
];

export const PERMISSION_ROLES = [
  { key: "super_admin",    label: "מנהל ראשי",  fixed: true  },
  { key: "building_admin", label: "מנהל בניין", fixed: false },
  { key: "committee",      label: "ועד בית",   fixed: false },
  { key: "technician",     label: "טכנאי",     fixed: false },
  { key: "tenant",         label: "דייר",      fixed: false },
];

function defaultMatrix() {
  return {
    super_admin: Object.fromEntries(PERMISSION_KEYS.map((p) => [p.key, true])),
    building_admin: {
      view_tickets: true, change_status: true, add_notes: true,
      manage_tenants: true, manage_techs: true,
      view_reports: true, manage_perms: false,
    },
    committee: {
      view_tickets: true, change_status: true, add_notes: true,
      manage_tenants: false, manage_techs: false,
      view_reports: true, manage_perms: false,
    },
    technician: {
      view_tickets: true, change_status: true, add_notes: true,
      manage_tenants: false, manage_techs: false,
      view_reports: false, manage_perms: false,
    },
    tenant: {
      view_tickets: true, change_status: false, add_notes: true,
      manage_tenants: false, manage_techs: false,
      view_reports: false, manage_perms: false,
    },
  };
}

export function loadMatrix() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const d = defaultMatrix(); localStorage.setItem(KEY, JSON.stringify(d));
      return d;
    }
    return { ...defaultMatrix(), ...JSON.parse(raw) };
  } catch {
    return defaultMatrix();
  }
}

export function saveMatrix(m) { localStorage.setItem(KEY, JSON.stringify(m)); }

export function setCell(role, perm, value) {
  const m = loadMatrix();
  if (!m[role]) m[role] = {};
  m[role][perm] = !!value;
  saveMatrix(m);
  return m;
}
