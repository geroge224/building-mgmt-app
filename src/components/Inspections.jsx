import { useEffect, useMemo, useState } from "react";
import {
  listInspections, deleteInspection, computeDueState, effectiveStatus,
  INSP_CATEGORIES, INSP_STATUSES, seedInspections,
} from "../lib/inspections";
import { listBuildings } from "../lib/buildings";
import { useT } from "../i18n";
import InspectionFormModal from "./InspectionFormModal";
import InspectionCompleteModal from "./InspectionCompleteModal";

const DAY_MS = 86_400_000;

export default function Inspections({ user }) {
  const t = useT();
  const [items, setItems]         = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [query, setQuery]   = useState("");
  const [bld, setBld]       = useState("");
  const [cat, setCat]       = useState("");
  const [st, setSt]         = useState("");
  const [overdue, setOverdue] = useState(false);
  const [scope, setScope]   = useState(""); // "", "week", "month"
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);

  const refresh = () => {
    seedInspections(listBuildings());
    setItems(listInspections());
    setBuildings(listBuildings());
  };
  useEffect(refresh, []);

  const dueIcon  = (s) => s.code === "overdue" ? "🚨" :
                          s.code === "due_today" ? "📅" :
                          s.code === "due_soon" ? "⏰" : "🟢";
  const dueClass = (s) => s.code === "overdue" ? "badge badge-danger" :
                          s.code === "due_today" ? "badge badge-warn" :
                          s.code === "due_soon" ? "badge badge-warn" :
                          "badge badge-info";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return items.filter((i) => {
      if (bld && i.buildingId !== bld) return false;
      if (cat && i.category !== cat)   return false;
      if (st  && effectiveStatus(i) !== st) return false;
      if (overdue && computeDueState(i.nextDate).code !== "overdue") return false;
      if (scope === "week") {
        const d = new Date(i.nextDate).getTime() - now;
        if (d < 0 || d > 7 * DAY_MS) return false;
      }
      if (scope === "month") {
        const d = new Date(i.nextDate).getTime() - now;
        if (d < 0 || d > 30 * DAY_MS) return false;
      }
      if (q) {
        return [i.name, i.responsibleName, i.description]
          .some((v) => String(v || "").toLowerCase().includes(q));
      }
      return true;
    });
  }, [items, query, bld, cat, st, overdue, scope]);

  const kpi = useMemo(() => {
    const now = Date.now();
    const thisMonth = new Date(); thisMonth.setDate(1); thisMonth.setHours(0,0,0,0);
    return {
      upcoming: items.filter((i) => {
        const d = new Date(i.nextDate).getTime() - now;
        return d > 0 && d <= 30 * DAY_MS;
      }).length,
      overdue: items.filter((i) => computeDueState(i.nextDate).code === "overdue").length,
      completedMonth: items.reduce((n, i) =>
        n + (i.completions || []).filter((c) =>
          new Date(c.at).getTime() >= thisMonth.getTime()).length, 0),
      requiresAction: items.filter((i) => effectiveStatus(i) === "requires_action").length,
    };
  }, [items]);

  const buildingName = (id) => buildings.find((b) => b.id === id)?.name || "—";

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("insp.title")}</h1>
          <p className="page__lede">{t("insp.lede")}</p>
        </div>
        <button className="btn btn--primary" onClick={() => { setEditTarget(null); setShowForm(true); }}>
          {t("insp.addBtn")}
        </button>
      </div>

      <div className="stats">
        <Kpi icon="⏰" label={t("insp.kpi.upcoming")}        value={kpi.upcoming} />
        <Kpi icon="🚨" label={t("insp.kpi.overdue")}         value={kpi.overdue}
             tone="danger" />
        <Kpi icon="✅" label={t("insp.kpi.thisMonth")}       value={kpi.completedMonth} />
        <Kpi icon="⚠️" label={t("insp.kpi.requires_action")} value={kpi.requiresAction}
             tone="warn" />
      </div>

      <div className="toolbar" style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
      }}>
        <input className="field-input"
               placeholder={`🔍 ${t("common.search")}...`}
               value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field-select" value={bld} onChange={(e) => setBld(e.target.value)}>
          <option value="">{t("insp.filter.allBuildings")}</option>
          {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select className="field-select" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">{t("insp.filter.allCategories")}</option>
          {INSP_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.icon} {t(`insp.cat.${c.key}`)}</option>
          ))}
        </select>
        <select className="field-select" value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="">{t("insp.filter.allStatuses")}</option>
          {INSP_STATUSES.map((s) => (
            <option key={s} value={s}>{t(`insp.status.${s}`)}</option>
          ))}
        </select>
        <select className="field-select" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="">—</option>
          <option value="week">{t("insp.filter.dueWeek")}</option>
          <option value="month">{t("insp.filter.dueMonth")}</option>
        </select>
        <label style={{ display: "flex", alignItems: "center", gap: 8,
                        color: "var(--t-light-2)", fontSize: 13.5, padding: "0 8px" }}>
          <input type="checkbox" checked={overdue}
                 onChange={(e) => setOverdue(e.target.checked)} />
          🚨 {t("insp.filter.overdueOnly")}
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <div className="empty__icon">🛠️</div>
          <div style={{ fontWeight: 700 }}>{t("insp.empty")}</div>
          <div style={{ fontSize: 13 }}>{t("insp.emptyHint")}</div>
        </div>
      ) : (
        <div className="list-grid">
          {filtered.map((i) => {
            const due = computeDueState(i.nextDate);
            const cat = INSP_CATEGORIES.find((c) => c.key === i.category);
            const eff = effectiveStatus(i);
            return (
              <div key={i.id} className={`list-card insp-card insp-card--${due.code}`}>
                <div style={{ display: "flex", justifyContent: "space-between",
                              gap: 10, alignItems: "flex-start" }}>
                  <div className="list-card__title">
                    {cat?.icon} {i.name}
                  </div>
                  <span className={dueClass(due)}>
                    {dueIcon(due)} {t(`insp.due.${due.code}`)}
                  </span>
                </div>
                <div className="list-card__meta" style={{ marginTop: 6 }}>
                  🏢 {buildingName(i.buildingId)}<br />
                  📅 {new Date(i.nextDate).toLocaleDateString("he-IL")} ·{" "}
                  {due.code === "overdue"
                    ? t("insp.due.days_overdue", { n: Math.abs(due.days) })
                    : due.code === "due_today"
                      ? t("insp.due.due_today")
                      : t("insp.due.days_left", { n: due.days })}
                  {i.responsibleName && <><br />👤 {i.responsibleName}</>}
                  <br />🔁 {t(`insp.freq.${i.frequency}`)}
                </div>

                <div className="list-card__actions">
                  <button className="btn btn--primary"
                          onClick={() => setCompleteTarget(i)}>
                    ✅ {t("insp.completeBtn")}
                  </button>
                  <button className="btn btn--light"
                          onClick={() => { setEditTarget(i); setShowForm(true); }}>
                    {t("insp.editBtn")}
                  </button>
                  <button className="btn btn--danger"
                          onClick={() => {
                            if (confirm(t("insp.confirmDelete"))) {
                              deleteInspection(i.id);
                              refresh();
                            }
                          }}>
                    {t("common.delete")}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <InspectionFormModal
          user={user}
          inspection={editTarget}
          onClose={() => { setShowForm(false); setEditTarget(null); }}
          onSaved={() => { refresh(); }}
        />
      )}
      {completeTarget && (
        <InspectionCompleteModal
          user={user}
          inspection={completeTarget}
          onClose={() => setCompleteTarget(null)}
          onCompleted={() => { setCompleteTarget(null); refresh(); }}
        />
      )}
    </div>
  );
}

function Kpi({ icon, label, value, tone }) {
  return (
    <div className={`stat-card ${tone ? `stat-card--${tone}` : ""}`}>
      <div className="stat-card__label">
        <span className="stat-card__icon">{icon}</span>{label}
      </div>
      <div className="stat-card__value">{value}</div>
    </div>
  );
}
