import { STATUS_BADGE, PRIORITY_BADGE, CATEGORY_ICONS } from "../lib/constants";
import { useT, tStatus, tPriority, tCategory } from "../i18n";

export default function TicketConfirmation({ ticket, onNew, onMine, onHome, onView }) {
  const t = useT();
  const isUrgent = ticket.category === "מעלית" || ticket.priority === "חירום";
  return (
    <div className="page">
      <div className="success-card">
        <div className="success-check">✓</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "var(--t-light)", marginBottom: 4 }}>
          {t("conf.success")}
        </h1>
        <p style={{ color: "var(--t-light-3)", marginBottom: 10 }}>
          {t("conf.ticketNo")}&nbsp;
          <strong style={{ color: "var(--t-light)", letterSpacing: ".02em" }}>{ticket.id}</strong>
        </p>
        <p style={{
          color: "var(--navy-3)", fontWeight: 700, fontSize: 14,
          background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.10)",
          padding: "10px 14px", borderRadius: 12, marginBottom: 16,
        }}>
          ⏳ {t("conf.notifyHint")}
        </p>

        {isUrgent && (
          <div style={{
            background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b",
            padding: "10px 14px", borderRadius: 12, marginBottom: 18,
            fontWeight: 600, fontSize: 14,
          }}>
            {t("conf.urgentNote")}
          </div>
        )}

        <dl className="kv" style={{ maxWidth: 520, margin: "0 auto" }}>
          <dt>{t("auth.fullName")}</dt><dd>{ticket.fullName}</dd>
          <dt>{t("auth.phone")}</dt><dd>{ticket.phone}</dd>
          <dt>{t("auth.apartment")}</dt><dd>{ticket.apartment}</dd>
          <dt>{t("modal.address")}</dt><dd>{ticket.buildingAddress}</dd>
          <dt>{t("form.category")}</dt><dd>{CATEGORY_ICONS[ticket.category]} {tCategory(ticket.category)}</dd>
          <dt>{t("form.priority")}</dt><dd><span className={PRIORITY_BADGE[ticket.priority]}>{tPriority(ticket.priority)}</span></dd>
          <dt>{t("modal.statusUpdate")}</dt><dd><span className={STATUS_BADGE[ticket.status]}>{tStatus(ticket.status)}</span></dd>
          {ticket.notes && (<><dt>{t("form.notes")}</dt><dd style={{ whiteSpace: "pre-wrap" }}>{ticket.notes}</dd></>)}
        </dl>

        {ticket.imageDataUrl && (
          <div className="upload-preview" style={{ marginTop: 18 }}>
            <img src={ticket.imageDataUrl} alt="" />
          </div>
        )}

        <div style={{
          display: "grid", gap: 10, marginTop: 22,
        }}>
          {onView && (
            <button className="btn btn--primary" onClick={() => onView(ticket)}>
              {t("conf.viewTicket")}
            </button>
          )}
          <button className="btn btn--light" onClick={onNew}>{t("conf.newAnother")}</button>
          {onHome && (
            <button className="btn btn--light" onClick={onHome}>{t("conf.backHome")}</button>
          )}
          {!onView && (
            <button className="btn btn--light" onClick={onMine}>{t("conf.viewMine")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
