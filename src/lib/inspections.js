/* =============================================================
   Periodic inspections (preventive maintenance) — localStorage
   Key: bm_periodic_inspections_v1
   ============================================================= */

import { createNotification } from "./notifications";
import { logActivity } from "./activity";

const KEY = "bm_periodic_inspections_v1";

export const INSP_CATEGORIES = [
  { key: "elevator",        icon: "🛗" },
  { key: "water_tank",      icon: "💧" },
  { key: "fire_system",     icon: "🔥" },
  { key: "water_pump",      icon: "🚰" },
  { key: "generator",       icon: "⚙️" },
  { key: "pest",            icon: "🐜" },
  { key: "parking",         icon: "🅿️" },
  { key: "garden",          icon: "🌿" },
  { key: "electric_gate",   icon: "🚪" },
  { key: "cameras",         icon: "📷" },
  { key: "emergency_light", icon: "💡" },
  { key: "roof",            icon: "🏠" },
];

export const INSP_FREQUENCIES = [
  { key: "weekly",    days: 7 },
  { key: "monthly",   days: 30 },
  { key: "quarterly", days: 91 },
  { key: "biannual",  days: 182 },
  { key: "yearly",    days: 365 },
  { key: "custom",    days: 0 },
];

export const INSP_STATUSES = ["ok", "pending", "overdue", "requires_action"];

/* ---------- storage helpers ---------- */
function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function write(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

/* ---------- date math ---------- */
const DAY_MS = 86_400_000;
const _startOfDay = (d = new Date()) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function frequencyDays(freq, customDays = 0) {
  if (freq === "custom") return Math.max(1, +customDays || 0);
  const f = INSP_FREQUENCIES.find((x) => x.key === freq);
  return f ? f.days : 30;
}

export function computeDueState(nextDateIso) {
  if (!nextDateIso) return { code: "pending", days: null };
  const due = new Date(nextDateIso).getTime();
  const today = _startOfDay();
  const diff = Math.round((due - today) / DAY_MS);
  if (diff < 0)   return { code: "overdue",   days: diff };
  if (diff === 0) return { code: "due_today", days: 0 };
  if (diff <= 7)  return { code: "due_soon",  days: diff };
  if (diff <= 30) return { code: "upcoming",  days: diff };
  return { code: "upcoming", days: diff };
}

/** Returns the effective status (combines manual `requires_action` with
 *  the computed due state). */
export function effectiveStatus(inspection) {
  if (inspection?.status === "requires_action") return "requires_action";
  const { code } = computeDueState(inspection?.nextDate);
  if (code === "overdue") return "overdue";
  if (inspection?.status === "ok") return "ok";
  return "pending";
}

/* ---------- public API ---------- */
export function listInspections() {
  return read().sort((a, b) => (a.nextDate || "").localeCompare(b.nextDate || ""));
}
export function getInspection(id) {
  return read().find((i) => i.id === id) || null;
}
export function inspectionsForBuilding(buildingId) {
  return listInspections().filter((i) => i.buildingId === buildingId);
}

export function saveInspection(input, user) {
  const list = read();
  const isNew = !input.id;
  const now = new Date().toISOString();
  let next;
  if (isNew) {
    const days = frequencyDays(input.frequency || "monthly", input.customDays);
    const nextDate = input.nextDate
      ? new Date(input.nextDate).toISOString()
      : new Date(Date.now() + days * DAY_MS).toISOString();
    next = {
      id: "pi_" + Math.random().toString(36).slice(2, 10),
      createdAt: now,
      name: "", buildingId: "", category: "other",
      description: "", frequency: "monthly", customDays: 0,
      lastDate: null,
      responsibleId: "", responsibleName: "",
      status: "pending",
      documentDataUrl: "",
      notes: "",
      completions: [],
      ...input,
      nextDate,
    };
    list.push(next);
    logActivity({ user, action: "periodic inspection created",
                  target: next.name, meta: { id: next.id } });
  } else {
    const idx = list.findIndex((i) => i.id === input.id);
    if (idx < 0) return null;
    next = { ...list[idx], ...input };
    list[idx] = next;
    logActivity({ user, action: "periodic inspection updated",
                  target: next.name, meta: { id: next.id } });
  }
  write(list);
  return next;
}

export function deleteInspection(id) {
  write(read().filter((i) => i.id !== id));
}

/** Mark completed: stamps lastDate=now, advances nextDate, status=ok. */
export function completeInspection(id, { notes, photoDataUrl, user }) {
  const list = read();
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const inspection = list[i];
  const now = new Date().toISOString();
  const days = frequencyDays(inspection.frequency, inspection.customDays);
  const nextDate = new Date(Date.now() + days * DAY_MS).toISOString();
  const completion = {
    id: "cp_" + Math.random().toString(36).slice(2, 8),
    at: now,
    byId: user?.id || "",
    byName: user?.fullName || user?.email || "",
    note: notes || "",
    photoDataUrl: photoDataUrl || "",
  };
  list[i] = {
    ...inspection,
    lastDate: now,
    nextDate,
    status: "ok",
    completions: [...(inspection.completions || []), completion],
  };
  write(list);
  logActivity({ user, action: "periodic inspection completed",
                target: inspection.name, meta: { id, nextDate } });
  return list[i];
}

/** Find inspections that need an attention nudge today and create
 *  notifications for the given admin user(s) idempotently per-day. */
export function tickInspectionAlerts(adminUserIds = []) {
  if (!adminUserIds.length) return;
  const todayKey = new Date().toISOString().slice(0, 10);
  const seenKey = `bm_inspections_alerts_${todayKey}`;
  const seen = new Set(JSON.parse(localStorage.getItem(seenKey) || "[]"));
  const list = read();
  for (const i of list) {
    const { code, days } = computeDueState(i.nextDate);
    const interesting =
      code === "overdue" ||
      (code === "due_soon" && (days === 1 || days === 7)) ||
      code === "due_today";
    if (!interesting) continue;
    const tag = `${i.id}:${code}:${days}`;
    if (seen.has(tag)) continue;
    seen.add(tag);
    adminUserIds.forEach((uid) => {
      createNotification({
        userId: uid,
        kind: code === "overdue" ? "inspection_overdue" : "inspection_due",
        ticketId: "",
        message:
          code === "overdue"
            ? `הבדיקה "${i.name}" באיחור (${Math.abs(days)} ימים)`
            : code === "due_today"
              ? `הבדיקה "${i.name}" יעדה היום`
              : `הבדיקה "${i.name}" בעוד ${days} ימים`,
      });
    });
  }
  localStorage.setItem(seenKey, JSON.stringify([...seen]));
}

/* ---------- demo seed (runs once) ---------- */
export function seedInspections(buildings = []) {
  if (read().length) return;
  const b = (idx) => buildings[idx % Math.max(1, buildings.length)]?.id || "";
  const now = Date.now();
  const days = (n) => new Date(now + n * DAY_MS).toISOString();
  const seeds = [
    { name: "בדיקת מעליות",        category: "elevator",       frequency: "yearly",   nextDate: days(7),  status: "pending"  },
    { name: "ניקוי מאגרי מים",      category: "water_tank",     frequency: "yearly",   nextDate: days(-12), status: "overdue" },
    { name: "בדיקת מערכת כיבוי אש", category: "fire_system",    frequency: "yearly",   nextDate: days(30), status: "pending" },
    { name: "הדברה",                category: "pest",           frequency: "quarterly",nextDate: days(45), status: "ok",
      lastDate: days(-15) },
    { name: "תחזוקת גינה",          category: "garden",         frequency: "monthly",  nextDate: days(2),  status: "pending" },
    { name: "בדיקת גנרטור",         category: "generator",      frequency: "biannual", nextDate: days(-3), status: "requires_action" },
  ];
  const list = seeds.map((s, i) => ({
    id: "pi_" + Math.random().toString(36).slice(2, 10),
    createdAt: new Date().toISOString(),
    buildingId: b(i),
    description: "",
    customDays: 0,
    responsibleId: "", responsibleName: "",
    documentDataUrl: "",
    notes: "",
    completions: [],
    ...s,
  }));
  write(list);
}
