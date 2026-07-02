import { t } from "../i18n";

/* SLA window per priority level (hours). */
export const SLA_HOURS = {
  "רגיל": 72,
  "דחוף": 24,
  "חירום": 4,
};

const FINAL_STATUSES = new Set(["הושלם", "בוטל"]);

/** Returns one of: "done" | "ok" | "warning" | "overdue". */
export function slaState(ticket) {
  if (!ticket) return "ok";
  if (FINAL_STATUSES.has(ticket.status)) return "done";
  const limitH = SLA_HOURS[ticket.priority] ?? 72;
  const openedAt = new Date(ticket.createdAt).getTime();
  if (!openedAt) return "ok";
  const elapsedH = (Date.now() - openedAt) / 3.6e6;
  if (elapsedH >= limitH) return "overdue";
  if (elapsedH >= limitH * 0.75) return "warning";
  return "ok";
}

export function slaHoursLeft(ticket) {
  if (!ticket) return 0;
  const limitH = SLA_HOURS[ticket.priority] ?? 72;
  const elapsedH = (Date.now() - new Date(ticket.createdAt).getTime()) / 3.6e6;
  return Math.max(0, limitH - elapsedH);
}

export function formatHoursLeft(h) {
  if (h <= 0) return t("sla.exceeded");
  if (h < 1)  return t("sla.minLeft", { n: Math.round(h * 60) });
  if (h < 48) return t("sla.hLeft",   { n: h.toFixed(1) });
  return         t("sla.dLeft",   { n: (h / 24).toFixed(1) });
}

export function slaBadge(state) {
  if (state === "overdue") return "badge badge-danger";
  if (state === "warning") return "badge badge-warn";
  if (state === "done")    return "badge badge-success";
  return "badge badge-soft";
}

export function slaLabel(state /* , ticket */) {
  // Per product spec we never surface hour numbers to tenants/admins.
  // Status pills only convey priority bucket, not a time promise.
  if (state === "overdue") return `🚨 ${t("sla.overdue")}`;
  if (state === "warning") return `⏰ ${t("sla.warning")}`;
  if (state === "done")    return `✓ ${t("sla.done")}`;
  return t("sla.ok");
}
