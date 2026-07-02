import { useEffect, useMemo, useState } from "react";
import { loadTickets } from "../lib/storage";
import { listBuildings } from "../lib/buildings";
import { listTechnicians } from "../lib/technicians";
import { STATUSES, CATEGORIES, PRIORITIES, STAT_ICONS } from "../lib/constants";
import { visibleTickets, isUrgent } from "../lib/permissions";
import { useT, tStatus, tCategory, tPriority } from "../i18n";
import TicketCard from "./TicketCard";
import TicketDetailsModal from "./TicketDetailsModal";

/**
 * Shared admin/committee/technician ticket browser.
 * Filters scope is automatic via permissions.visibleTickets(user, ...).
 *
 * props.titleMode = "dashboard" | "tickets" | "committee" | "technician"
 */
export default function AdminDashboard({ user, titleMode = "dashboard" }) {
  const t = useT();
  const [allTickets, setAllTickets] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [techs, setTechs] = useState([]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [urgencyOnly, setUrgencyOnly] = useState(false);
  const [buildingFilter, setBuildingFilter] = useState("");
  const [techFilter, setTechFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState(null);

  const refresh = () => {
    setAllTickets(loadTickets());
    setBuildings(listBuildings());
    setTechs(listTechnicians());
  };
  useEffect(refresh, []);

  const visible = useMemo(
    () => visibleTickets(user, allTickets),
    [user, allTickets]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const fromTs = from ? new Date(from).getTime() : null;
    const toTs   = to ? new Date(to).getTime() + 86_400_000 : null;
    return visible.filter((t) => {
      if (statusFilter   && t.status   !== statusFilter)   return false;
      if (categoryFilter && t.category !== categoryFilter) return false;
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (urgencyOnly && !isUrgent(t))                     return false;
      if (buildingFilter && t.buildingId !== buildingFilter) return false;
      if (techFilter && t.assignedTechnicianId !== techFilter) return false;
      const ts = new Date(t.createdAt).getTime();
      if (fromTs && ts < fromTs) return false;
      if (toTs   && ts > toTs)   return false;
      if (q) {
        const hit = [
          t.fullName, t.phone, t.apartment, t.buildingAddress,
          t.id, t.userEmail, t.assignedTechnicianName,
        ].some((v) => String(v || "").toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    visible, query, statusFilter, categoryFilter, priorityFilter,
    urgencyOnly, buildingFilter, techFilter, from, to,
  ]);

  const counts = useMemo(() => {
    const c = { total: visible.length };
    STATUSES.forEach((s) => (c[s] = visible.filter((t) => t.status === s).length));
    return c;
  }, [visible]);

  const titles = {
    dashboard:  { h: t("adm.dashboardTitle"),  p: t("adm.totalCount",     { n: counts.total }) },
    tickets:    { h: t("adm.allTicketsTitle"), p: t("adm.afterFilter",    { shown: filtered.length, total: counts.total }) },
    committee:  { h: t("adm.committeeTitle"),  p: t("adm.committeeCount", { n: counts.total }) },
    technician: { h: t("adm.technicianTitle"), p: t("adm.techCount",      { n: counts.total }) },
  };
  const { h, p } = titles[titleMode] || titles.dashboard;
  const isAdmin = user?.role === "admin";

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{h}</h1>
          <p className="page__lede">{p}</p>
        </div>
      </div>

      <div className="stats">
        <StatCard label={t("adm.statTotal")} value={counts.total} icon="📊"
                  active={!statusFilter}
                  onClick={() => setStatusFilter("")} />
        {STATUSES.map((s) => (
          <StatCard
            key={s}
            label={tStatus(s)}
            value={counts[s] || 0}
            icon={STAT_ICONS[s]}
            active={statusFilter === s}
            onClick={() => setStatusFilter(statusFilter === s ? "" : s)}
          />
        ))}
      </div>

      <div className="toolbar" style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
      }}>
        <input
          className="field-input"
          style={{ gridColumn: "1 / -1" }}
          placeholder={t("adm.searchPh")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className="field-select" value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">{t("adm.allCategories")}</option>
          {CATEGORIES.map((c) => (<option key={c} value={c}>{tCategory(c)}</option>))}
        </select>
        <select className="field-select" value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="">{t("adm.allPriorities")}</option>
          {PRIORITIES.map((p2) => (<option key={p2} value={p2}>{tPriority(p2)}</option>))}
        </select>
        {isAdmin && (
          <>
            <select className="field-select" value={buildingFilter}
                    onChange={(e) => setBuildingFilter(e.target.value)}>
              <option value="">{t("adm.allBuildings")}</option>
              {buildings.map((b) => (<option key={b.id} value={b.id}>{b.name}</option>))}
            </select>
            <select className="field-select" value={techFilter}
                    onChange={(e) => setTechFilter(e.target.value)}>
              <option value="">{t("adm.allTechs")}</option>
              {techs.map((tk) => (<option key={tk.id} value={tk.id}>{tk.name}</option>))}
            </select>
          </>
        )}
        <DateField label={t("adm.dateFrom")} value={from} onChange={setFrom} />
        <DateField label={t("adm.dateTo")}   value={to}   onChange={setTo}   />
        <label style={{
          gridColumn: "1 / -1",
          display: "flex", alignItems: "center", gap: 10,
          color: "var(--t-light)", fontSize: 13.5, fontWeight: 600,
          padding: "10px 14px",
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.10)",
          borderRadius: 14,
          cursor: "pointer",
        }}>
          <input type="checkbox"
                 checked={urgencyOnly}
                 onChange={(e) => setUrgencyOnly(e.target.checked)}
                 style={{ width: 18, height: 18, accentColor: "#d9b06a" }} />
          🚨 {t("adm.urgencyOnly")}
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <div className="empty__icon">🔎</div>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{t("adm.noResults")}</div>
          <div style={{ fontSize: 13 }}>{t("adm.noResultsHint")}</div>
        </div>
      ) : (
        <div className="ticket-grid">
          {filtered.map((t) => (
            <TicketCard key={t.id} ticket={t} onOpen={setOpen} showEmail={isAdmin} />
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

function StatCard({ label, value, icon, active, onClick }) {
  return (
    <button
      className={`stat-card ${active ? "stat-card--active" : ""}`}
      onClick={onClick}
    >
      <div className="stat-card__label">
        <span className="stat-card__icon">{icon}</span>
        {label}
      </div>
      <div className="stat-card__value">{value}</div>
    </button>
  );
}

/** Labelled date field so the input never renders as an empty pill. */
function DateField({ label, value, onChange }) {
  return (
    <label style={{
      display: "flex", flexDirection: "column", gap: 4,
      fontSize: 12, color: "var(--t-light-2)", fontWeight: 600,
    }}>
      <span style={{ paddingInlineStart: 4 }}>📅 {label}</span>
      <input className="field-input" type="date"
             value={value || ""}
             onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
