import { useEffect, useState } from "react";
import { listForUser, markAllRead, markRead } from "../lib/notifications";
import { loadTickets } from "../lib/storage";
import { useT } from "../i18n";
import TicketDetailsModal from "./TicketDetailsModal";

export default function Notifications({ user }) {
  const t = useT();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(null);

  const refresh = () => setItems(listForUser(user.id));
  useEffect(() => { refresh(); markAllRead(user.id); }, [user.id]);

  const openTicket = (n) => {
    markRead(n.id);
    const tk = loadTickets().find((x) => x.id === n.ticketId);
    if (tk) setOpen(tk);
    refresh();
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("notif.title")}</h1>
          <p className="page__lede">{t("notif.lede", { n: items.length })}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <div className="empty__icon">🔔</div>
          <div style={{ fontWeight: 700 }}>{t("notif.empty")}</div>
          <div style={{ fontSize: 13 }}>{t("notif.emptyHint")}</div>
        </div>
      ) : (
        <div className="notif-list">
          {items.map((n) => (
            <button key={n.id}
                    className={`notif ${n.read ? "" : "notif--unread"}`}
                    onClick={() => openTicket(n)}>
              <div className="notif__dot">
                {n.kind === "closed" ? "✅" :
                 n.kind === "cancelled" ? "⛔" :
                 n.kind === "comment" ? "💬" :
                 n.kind === "inspection_overdue" ? "🚨" :
                 n.kind === "inspection_due" ? "🛠️" : "🔔"}
              </div>
              <div className="notif__body">
                <div className="notif__msg">{n.message}</div>
                <div className="notif__meta">
                  {new Date(n.at).toLocaleString()}
                  {n.ticketId && <> · {n.ticketId}</>}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && (
        <TicketDetailsModal
          ticket={open}
          user={user}
          onClose={() => setOpen(null)}
          onChange={(u) => setOpen(u)}
        />
      )}
    </div>
  );
}
