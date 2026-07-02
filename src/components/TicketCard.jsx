import { STATUS_BADGE, PRIORITY_BADGE, CATEGORY_ICONS } from "../lib/constants";
import { isUrgent } from "../lib/permissions";
import { slaState, slaLabel } from "../lib/sla";
import { useT, tStatus, tPriority, tCategory } from "../i18n";

export default function TicketCard({ ticket, onOpen, showEmail = false }) {
  const t = useT();
  const urgent = isUrgent(ticket);
  const sla = slaState(ticket);
  const date = new Date(ticket.createdAt).toLocaleString();
  return (
    <button onClick={() => onOpen(ticket)}
            className={`ticket ${urgent ? "ticket--urgent" : ""} ${sla === "overdue" ? "ticket--overdue" : ""}`}>
      <div className="ticket__head">
        <div>
          <div className="ticket__id">{ticket.id}</div>
          <div className="ticket__name">{ticket.fullName}</div>
        </div>
        <span className={STATUS_BADGE[ticket.status]}>{tStatus(ticket.status)}</span>
      </div>
      <div className="ticket__meta">
        <div><span>{t("form.category")}: </span>{CATEGORY_ICONS[ticket.category]} {tCategory(ticket.category)}</div>
        <div><span>{t("auth.apartment")}: </span>{ticket.apartment}</div>
        <div style={{ gridColumn: "1 / -1" }}>
          <span>{t("modal.address")}: </span>{ticket.buildingAddress}
        </div>
        <div><span>{t("auth.phone")}: </span>{ticket.phone}</div>
        <div style={{ textAlign: "start" }}>
          <span className={PRIORITY_BADGE[ticket.priority]}>{tPriority(ticket.priority)}</span>
        </div>
        {showEmail && ticket.userEmail && (
          <div style={{ gridColumn: "1 / -1" }}>
            <span>{t("modal.email")}: </span>{ticket.userEmail}
          </div>
        )}
        {ticket.assignedTechnicianName && (
          <div style={{ gridColumn: "1 / -1" }}>
            <span>🧰 </span>{ticket.assignedTechnicianName}
          </div>
        )}
      </div>
      <div className="ticket__foot">
        <span>📅 {date}</span>
        <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          {ticket.imageDataUrl && <span>📎</span>}
          {sla !== "done" && (
            <span className={`sla-pill sla-pill--${sla}`}>{slaLabel(sla, ticket)}</span>
          )}
        </span>
      </div>
    </button>
  );
}
