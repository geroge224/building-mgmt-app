import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useT, useLang, tStatus, tCategory, currentLanguage, setLanguage } from "../i18n";
import {
  STATUSES, STAT_ICONS, CATEGORY_ICONS, STATUS_BADGE,
  WHATSAPP_NUMBER, COMPANY_PHONE,
} from "../lib/constants";
import { getTenantHomeData } from "../services/tenantDashboardService";
import { rateTicketUnified } from "../services/ticketService";
import { toastSuccess, toastError } from "../lib/toast";

/**
 * Personalized tenant home, driven by Firestore profile + building.
 *
 * Props (from App.jsx):
 *   user           — userProfile shape from AuthContext
 *   onOpenForm     — open the ticket wizard (accepts optional initialCategory)
 *   onOpenMine     — navigate to "my tickets"
 *   onOpenTicket   — open the TicketDetailsModal for a single ticket
 *   onOpenAnnouncements — go to full announcements page
 */
export default function TenantDashboard({
  user, onOpenForm, onOpenMine, onOpenTicket, onOpenAnnouncements,
}) {
  const t = useT();
  useLang();
  const { currentUser } = useAuth();

  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!user) return;
    setLoading(true);
    try { setData(await getTenantHomeData(user)); }
    catch (err) { console.error("[TenantDashboard] load", err); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); /* eslint-disable-line */ }, [user?.uid, user?.id, user?.buildingId]);

  const firstName =
    (user?.fullName || "").trim().split(/\s+/)[0] ||
    (user?.email || "").split("@")[0] || "";

  const counts = { total: data?.tickets.length || 0 };
  STATUSES.forEach((s) =>
    counts[s] = (data?.tickets || []).filter((x) => x.status === s).length);

  const activeTicket = data?.active?.[0] || null;
  const pendingRating = data?.pendingRating || null;

  return (
    <div className="page">
      {/* 1. Greeting */}
      <section className="card" style={{ padding: 22, marginBottom: 14 }}>
        <h1 style={{
          margin: 0, fontSize: 26, letterSpacing: "-0.02em",
          color: "var(--t-light)", fontWeight: 800,
        }}>
          {t("dash.hi", { name: firstName })}
        </h1>
        <p style={{ marginTop: 6, color: "var(--t-light-2)", fontSize: 14 }}>
          {t("dash.welcomeBack")}
        </p>
      </section>

      {/* Profile completion banner (very rare — App.jsx already gates,
          but kept here as a safety net for edge cases). */}
      {user?.profileCompleted === false && (
        <div className="card" style={{
          padding: 16, marginBottom: 14,
          background: "rgba(245,158,11,0.10)",
          border: "1px solid rgba(245,158,11,0.32)",
        }}>
          <div style={{ fontWeight: 800, color: "var(--t-light)", marginBottom: 4 }}>
            ⚠️ {t("ob.title")}
          </div>
          <p style={{ marginTop: 0, color: "var(--t-light-2)", fontSize: 13.5 }}>
            {t("ob.completeRequired")}
          </p>
        </div>
      )}

      {/* Pending-approval banner (after onboarding while admin reviews). */}
      {user?.profilePendingApproval === true && (
        <div className="card" style={{
          padding: 14, marginBottom: 14,
          background: "rgba(59,130,246,0.10)",
          border: "1px solid rgba(59,130,246,0.32)",
        }}>
          <div style={{ fontWeight: 800, color: "var(--t-light)", marginBottom: 2 }}>
            🕓 {t("ob.pendingTitle")}
          </div>
          <p style={{ marginTop: 0, color: "var(--t-light-2)", fontSize: 13 }}>
            {t("ob.pendingBody")}
          </p>
        </div>
      )}

      {/* 2. My Building card */}
      <BuildingCard building={data?.building} user={user} />

      {/* 3. Main CTA */}
      <button className="btn btn--primary btn--block"
              onClick={() => onOpenForm?.()}
              style={{ marginBottom: 14, fontSize: 16, padding: "16px 20px" }}>
        ✏️ {t("dash.emptyCta")}
      </button>

      {/* 4. Quick open category chips */}
      <QuickOpen onPick={(cat) => onOpenForm?.({ initialCategory: cat })} t={t} />

      {/* 5. Active ticket card (only if exists) */}
      {activeTicket && (
        <ActiveTicketCard
          ticket={activeTicket}
          extraCount={(data.active.length || 1) - 1}
          onOpenTicket={onOpenTicket}
          onOpenMine={onOpenMine}
          t={t} />
      )}

      {/* 6. Status summary stats */}
      {(data?.tickets.length || 0) > 0 && (
        <div className="stats" style={{ marginBottom: 14 }}>
          <Stat label={t("adm.statTotal") || "סה״כ"} value={counts.total} icon="📊" />
          {STATUSES.map((s) => (
            <Stat key={s} label={tStatus(s)} value={counts[s] || 0} icon={STAT_ICONS[s]} />
          ))}
        </div>
      )}

      {/* 7. Pending rating */}
      {pendingRating && (
        <RatingCard ticket={pendingRating} onDone={refresh} t={t} />
      )}

      {/* 8. Building announcements */}
      <AnnouncementsCard
        items={data?.announcements || []}
        onShowAll={onOpenAnnouncements} t={t} />

      {/* 9. Recent tickets */}
      <RecentTicketsCard
        tickets={data?.tickets || []}
        loading={loading}
        onOpenTicket={onOpenTicket}
        onOpenMine={onOpenMine}
        onOpenForm={() => onOpenForm?.()}
        t={t} />

      {/* 10. Building documents (subtle if empty) */}
      <DocumentsCard items={data?.documents || []} t={t} />

      {/* 11. Contact / Help */}
      <ContactCard onOpenForm={() => onOpenForm?.()} t={t} />
    </div>
  );
}

/* ============================================================ */

function BuildingCard({ building, user }) {
  const t = useT();
  if (!user?.buildingId) {
    return (
      <div className="card" style={{ marginBottom: 14, padding: 18 }}>
        <h2 className="card__title" style={{ marginBottom: 8 }}>{t("dash.myBuilding")}</h2>
        <p className="card__lede" style={{ marginTop: 0 }}>
          {t("dash.noBuilding")}
        </p>
      </div>
    );
  }
  const name = building?.name || user?.buildingAddress || "—";
  const address = building?.address || user?.buildingAddress || "";
  const apartment = user?.apartmentNumber || user?.apartment || "—";
  return (
    <div className="card" style={{ marginBottom: 14, padding: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: "rgba(217,176,106,0.16)",
          border: "1px solid rgba(217,176,106,0.32)",
          display: "grid", placeItems: "center", fontSize: 22,
        }}>🏢</div>
        <div>
          <div style={{ fontSize: 12, color: "var(--t-light-3)", fontWeight: 600 }}>
            {t("dash.myBuilding")}
          </div>
          <div style={{ fontWeight: 800, color: "var(--t-light)", fontSize: 16 }}>
            {name}
          </div>
        </div>
      </div>
      <dl className="kv" style={{ margin: 0, display: "grid", rowGap: 6 }}>
        {address && (
          <Row k="📍" v={address} />
        )}
        <Row k={t("dash.apartment")} v={apartment} />
        <Row k={t("dash.mgmtCompany")} v="AR FAMILY GROUP" />
      </dl>
    </div>
  );
}
function Row({ k, v }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13.5 }}>
      <dt style={{ color: "var(--t-light-3)", margin: 0 }}>{k}</dt>
      <dd style={{ color: "var(--t-light)", margin: 0, fontWeight: 600 }}>{v}</dd>
    </div>
  );
}

function QuickOpen({ onPick, t }) {
  const items = [
    { key: "מים",         label: t("dash.qcWater"),    icon: "💧" },
    { key: "חשמל",        label: t("dash.qcElec"),     icon: "⚡" },
    { key: "ניקיון",       label: t("dash.qcCleaning"), icon: "🧹" },
    { key: "מעלית",       label: t("dash.qcElevator"), icon: "🛗" },
    { key: "אחר",          label: t("dash.qcOther"),    icon: "🛠️" },
  ];
  return (
    <div className="card" style={{ marginBottom: 14, padding: 16 }}>
      <h2 className="card__title" style={{ marginBottom: 10 }}>{t("dash.quickOpen")}</h2>
      <div style={{
        display: "grid", gap: 8,
        gridTemplateColumns: "repeat(auto-fit, minmax(92px, 1fr))",
      }}>
        {items.map((it) => (
          <button key={it.key} className="btn btn--light"
                  onClick={() => onPick(it.key)}
                  style={{
                    display: "flex", flexDirection: "column", alignItems: "center",
                    gap: 4, padding: "12px 8px", minHeight: 78,
                  }}>
            <span style={{ fontSize: 24 }}>{it.icon}</span>
            <span style={{ fontSize: 12.5, fontWeight: 700 }}>{it.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ActiveTicketCard({ ticket, extraCount, onOpenTicket, onOpenMine, t }) {
  const updated = ticket.updatedAt?.toDate
    ? ticket.updatedAt.toDate()
    : (ticket.updatedAt || ticket.createdAt);
  const updatedLabel = updated ? new Date(updated).toLocaleString() : "—";
  return (
    <div className="card" style={{
      marginBottom: 14, padding: 18,
      background: "linear-gradient(135deg, rgba(217,176,106,0.10), rgba(11,31,91,0.30))",
      borderColor: "rgba(217,176,106,0.35)",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: 10 }}>
        <h2 className="card__title" style={{ margin: 0 }}>{t("dash.activeTicket")}</h2>
        <span className={STATUS_BADGE[ticket.status]}>{tStatus(ticket.status)}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.10)",
          display: "grid", placeItems: "center", fontSize: 22,
        }}>{CATEGORY_ICONS[ticket.category] || "🛠️"}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, color: "var(--t-light-3)", fontWeight: 600 }}>
            #{ticket.id}
          </div>
          <div style={{ fontWeight: 700, color: "var(--t-light)" }}>
            {tCategory(ticket.category)} · {ticket.urgency || ticket.priority || "רגיל"}
          </div>
          <div style={{ fontSize: 12, color: "var(--t-light-3)" }}>
            {t("dash.lastUpdated")}: {updatedLabel}
          </div>
        </div>
      </div>
      {ticket.notes && (
        <p style={{ color: "var(--t-light-2)", fontSize: 13.5,
                    marginTop: 0, marginBottom: 10,
                    display: "-webkit-box", WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {ticket.notes}
        </p>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn--primary"
                onClick={() => onOpenTicket?.(ticket)}>
          {t("dash.viewDetails")}
        </button>
        {extraCount > 0 && (
          <button className="btn btn--light" onClick={onOpenMine}>
            {t("dash.allMyTickets")} ({extraCount + 1})
          </button>
        )}
      </div>
    </div>
  );
}

function RatingCard({ ticket, onDone, t }) {
  const [stars, setStars]     = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy]       = useState(false);

  const submit = async () => {
    if (!stars) return;
    setBusy(true);
    try {
      await rateTicketUnified(ticket, stars, comment);
      toastSuccess(t("dash.rateThanks"));
      onDone?.();
    } catch (err) { toastError(err?.message || "error"); }
    finally { setBusy(false); }
  };

  return (
    <div className="card" style={{ marginBottom: 14, padding: 18 }}>
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontWeight: 800, color: "var(--t-light)", fontSize: 15 }}>
          {t("dash.rateTitle")}
        </div>
        <div style={{ fontSize: 12.5, color: "var(--t-light-3)" }}>
          {t("dash.rateSub")} · #{ticket.id}
        </div>
      </div>
      <div style={{ display: "flex", gap: 4, marginBottom: 10 }}>
        {[1,2,3,4,5].map((n) => (
          <button key={n} type="button" onClick={() => setStars(n)}
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    fontSize: 30, padding: 0,
                    color: n <= stars ? "#fbbf24" : "rgba(255,255,255,0.25)",
                  }}>★</button>
        ))}
      </div>
      <textarea className="field-input" rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="..." style={{ marginBottom: 10 }} />
      <button className="btn btn--primary" disabled={!stars || busy} onClick={submit}>
        {t("dash.rateSend")}
      </button>
    </div>
  );
}

function AnnouncementsCard({ items, onShowAll, t }) {
  const top = (items || []).slice(0, 3);
  return (
    <div className="card" style={{ marginBottom: 14, padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: 10 }}>
        <h2 className="card__title" style={{ margin: 0 }}>{t("dash.announcements")}</h2>
        {top.length > 0 && (
          <button className="btn btn--light" onClick={onShowAll}>{t("dash.viewAll")}</button>
        )}
      </div>
      {top.length === 0 ? (
        <p className="card__lede" style={{ marginTop: 0 }}>{t("dash.announceEmpty")}</p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {top.map((a) => {
            const when = a.createdAt?.toDate
              ? a.createdAt.toDate()
              : a.createdAt ? new Date(a.createdAt) : null;
            return (
              <div key={a.id} style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 14, padding: "12px 14px",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ fontWeight: 800, color: "var(--t-light)" }}>{a.title || "—"}</div>
                  {when && (
                    <div style={{ fontSize: 11, color: "var(--t-light-3)" }}>
                      {when.toLocaleDateString()}
                    </div>
                  )}
                </div>
                {a.message && (
                  <p style={{ marginTop: 4, marginBottom: 0,
                              color: "var(--t-light-2)", fontSize: 13.5,
                              display: "-webkit-box", WebkitLineClamp: 3,
                              WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {a.message}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RecentTicketsCard({ tickets, loading, onOpenTicket, onOpenMine, onOpenForm, t }) {
  if (loading && !tickets.length) {
    return (
      <div className="card" style={{ marginBottom: 14, padding: 18 }}>
        <p className="card__lede">…</p>
      </div>
    );
  }
  if (!tickets.length) {
    return (
      <div className="card" style={{ marginBottom: 14, padding: 22, textAlign: "center" }}>
        <div style={{ fontSize: 36, marginBottom: 6 }}>✨</div>
        <div style={{ fontSize: 16, fontWeight: 800, color: "var(--t-light)" }}>
          {t("dash.emptyTitle")}
        </div>
        <p style={{ color: "var(--t-light-2)", margin: "6px 0 4px" }}>{t("dash.emptyL1")}</p>
        <p style={{ color: "var(--t-light-3)", margin: "0 0 14px", fontSize: 13.5 }}>
          {t("dash.emptyL2")}
        </p>
        <button className="btn btn--primary" onClick={onOpenForm}>
          ✏️ {t("dash.emptyCta")}
        </button>
      </div>
    );
  }
  return (
    <div className="card" style={{ marginBottom: 14, padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: 10 }}>
        <h2 className="card__title" style={{ margin: 0 }}>{t("dash.recentTitle")}</h2>
        <button className="btn btn--light" onClick={onOpenMine}>{t("dash.viewAll")}</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {tickets.slice(0, 5).map((tk) => (
          <button key={tk.id} onClick={() => onOpenTicket?.(tk)}
                  style={{
                    display: "flex", alignItems: "center", gap: 14,
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.10)",
                    padding: "12px 14px", borderRadius: 14,
                    textAlign: "start", cursor: "pointer",
                  }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.10)",
              display: "grid", placeItems: "center", fontSize: 20, flexShrink: 0,
            }}>{CATEGORY_ICONS[tk.category] || "🛠️"}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, color: "var(--t-light-3)", fontWeight: 600 }}>{tk.id}</div>
              <div style={{ fontWeight: 700, color: "var(--t-light)" }}>{tCategory(tk.category)}</div>
              <div style={{ fontSize: 12.5, color: "var(--t-light-3)" }}>
                {tk.createdAt?.toDate
                  ? tk.createdAt.toDate().toLocaleString()
                  : (tk.createdAt ? new Date(tk.createdAt).toLocaleString() : "")}
              </div>
            </div>
            <span className={STATUS_BADGE[tk.status]}>{tStatus(tk.status)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function DocumentsCard({ items, t }) {
  if (!items.length) {
    // Subtle empty — small line, not a giant box.
    return (
      <div style={{
        padding: "10px 14px", marginBottom: 14,
        color: "var(--t-light-3)", fontSize: 12.5, textAlign: "center",
      }}>
        📄 {t("dash.docs")} — {t("dash.docsEmpty")}
      </div>
    );
  }
  return (
    <div className="card" style={{ marginBottom: 14, padding: 18 }}>
      <h2 className="card__title" style={{ marginBottom: 10 }}>{t("dash.docs")}</h2>
      <div style={{ display: "grid", gap: 8 }}>
        {items.map((d) => (
          <a key={d.id} href={d.fileUrl || "#"} target="_blank" rel="noreferrer"
             style={{
               display: "flex", alignItems: "center", gap: 12,
               background: "rgba(255,255,255,0.05)",
               border: "1px solid rgba(255,255,255,0.10)",
               padding: "10px 14px", borderRadius: 12,
               textDecoration: "none", color: "var(--t-light)",
             }}>
            <div style={{ fontSize: 22 }}>📄</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{d.title || "—"}</div>
              {d.type && (
                <div style={{ fontSize: 12, color: "var(--t-light-3)" }}>{d.type}</div>
              )}
            </div>
            <span className="badge badge-soft">{t("dash.docOpen")}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function ContactCard({ onOpenForm, t }) {
  const wa = `https://wa.me/${WHATSAPP_NUMBER}`;
  const tel = `tel:${COMPANY_PHONE.replace(/[^\d+]/g, "")}`;
  return (
    <div className="card" style={{ marginBottom: 14, padding: 18 }}>
      <h2 className="card__title" style={{ marginBottom: 4 }}>{t("dash.contactTitle")}</h2>
      <p className="card__lede" style={{ marginTop: 0, marginBottom: 12 }}>
        {t("dash.contactSub")}
      </p>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 1fr 1fr" }}>
        <a className="btn btn--light" href={wa} target="_blank" rel="noreferrer"
           style={{ textAlign: "center", textDecoration: "none" }}>
          💬 {t("dash.contactWhatsapp")}
        </a>
        <a className="btn btn--light" href={tel}
           style={{ textAlign: "center", textDecoration: "none" }}>
          📞 {t("dash.contactCall")}
        </a>
        <button className="btn btn--primary" onClick={onOpenForm}>
          ✏️ {t("dash.contactNew")}
        </button>
      </div>
      <p style={{ marginTop: 12, marginBottom: 0,
                  fontSize: 12, color: "var(--t-light-3)",
                  background: "rgba(239,68,68,0.10)",
                  border: "1px solid rgba(239,68,68,0.28)",
                  padding: "10px 12px", borderRadius: 10 }}>
        🚨 {t("dash.emergencyNote")}
      </p>
    </div>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-card__label">
        <span className="stat-card__icon">{icon}</span>{label}
      </div>
      <div className="stat-card__value">{value}</div>
    </div>
  );
}
