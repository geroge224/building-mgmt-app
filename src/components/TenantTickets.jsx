import { useEffect, useState } from "react";
import { loadUserTickets } from "../lib/storage";
import { useT } from "../i18n";
import TicketCard from "./TicketCard";
import TicketDetailsModal from "./TicketDetailsModal";

export default function TenantTickets({ user, onOpenForm }) {
  const t = useT();
  const [tickets, setTickets] = useState([]);
  const [open, setOpen] = useState(null);
  const refresh = () => setTickets(loadUserTickets(user.id));
  useEffect(refresh, [user.id]);

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("mine.title")}</h1>
          <p className="page__lede">{t("mine.lede", { n: tickets.length })}</p>
        </div>
        <button className="btn btn--primary" onClick={onOpenForm}>
          ✏️ {t("dash.openNew")}
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="empty">
          <div className="empty__icon">📭</div>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{t("mine.empty")}</div>
          <div style={{ fontSize: 13 }}>{t("mine.emptyHint")}</div>
        </div>
      ) : (
        <div className="ticket-grid">
          {tickets.map((tk) => (
            <TicketCard key={tk.id} ticket={tk} onOpen={setOpen} />
          ))}
        </div>
      )}

      {open && (
        <TicketDetailsModal
          ticket={open}
          user={user}
          onClose={() => setOpen(null)}
          onChange={(updated) => { setOpen(updated); refresh(); }}
        />
      )}
    </div>
  );
}
