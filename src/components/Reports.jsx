import { useEffect, useMemo, useState } from "react";
import { loadTickets } from "../lib/storage";
import { listBuildings } from "../lib/buildings";
import {
  STATUSES, CATEGORIES, PRIORITIES, CATEGORY_ICONS, STAT_ICONS,
} from "../lib/constants";
import { computeStats, formatHours, isUrgent } from "../lib/permissions";
import { slaState } from "../lib/sla";
import { toast } from "../lib/toast";

export default function Reports() {
  const [tickets, setTickets]     = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [from, setFrom] = useState("");
  const [to,   setTo]   = useState("");
  const [building, setBuilding] = useState("");
  const [status, setStatus]     = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");

  useEffect(() => {
    setTickets(loadTickets());
    setBuildings(listBuildings());
  }, []);

  const filtered = useMemo(() => {
    const fromTs = from ? new Date(from).getTime() : null;
    const toTs   = to   ? new Date(to).getTime() + 86_400_000 : null;
    return tickets.filter((t) => {
      if (status   && t.status   !== status)   return false;
      if (category && t.category !== category) return false;
      if (priority && t.priority !== priority) return false;
      if (building && t.buildingId !== building) return false;
      const ts = new Date(t.createdAt).getTime();
      if (fromTs && ts < fromTs) return false;
      if (toTs   && ts > toTs)   return false;
      return true;
    });
  }, [tickets, from, to, building, status, category, priority]);

  const s = useMemo(() => computeStats(filtered, buildings), [filtered, buildings]);

  // KPIs
  const now = new Date();
  const thisMonth = filtered.filter((t) => {
    const d = new Date(t.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const overdue48 = filtered.filter((t) => {
    if (t.status === "הושלם" || t.status === "בוטל") return false;
    const ageH = (Date.now() - new Date(t.createdAt).getTime()) / 3.6e6;
    return ageH >= 48;
  }).length;

  // Ratings aggregation
  const ratings = filtered.filter((t) => t.rating?.stars);
  const avgRating = ratings.length
    ? (ratings.reduce((a, t) => a + t.rating.stars, 0) / ratings.length)
    : 0;

  const exportStub = (kind) =>
    toast(`ייצוא ${kind} יהיה זמין בחיבור למערכת production`, "warn");

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">דוחות</h1>
          <p className="page__lede">תמונת מצב מסוננת של מערכת הקריאות</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn--light" onClick={() => exportStub("PDF")}>
            📄 ייצוא PDF
          </button>
          <button className="btn btn--light" onClick={() => exportStub("Excel")}>
            📊 ייצוא Excel
          </button>
        </div>
      </div>

      <div className="toolbar" style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
      }}>
        <DateField label="מתאריך"   value={from} onChange={setFrom} />
        <DateField label="עד תאריך" value={to}   onChange={setTo}   />
        <select className="field-select" value={building}
                onChange={(e) => setBuilding(e.target.value)}>
          <option value="">כל הבניינים</option>
          {buildings.map((b) => (<option key={b.id} value={b.id}>{b.name}</option>))}
        </select>
        <select className="field-select" value={status}
                onChange={(e) => setStatus(e.target.value)}>
          <option value="">כל הסטטוסים</option>
          {STATUSES.map((s2) => (<option key={s2} value={s2}>{s2}</option>))}
        </select>
        <select className="field-select" value={category}
                onChange={(e) => setCategory(e.target.value)}>
          <option value="">כל הקטגוריות</option>
          {CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
        </select>
        <select className="field-select" value={priority}
                onChange={(e) => setPriority(e.target.value)}>
          <option value="">כל רמות הדחיפות</option>
          {PRIORITIES.map((p2) => (<option key={p2} value={p2}>{p2}</option>))}
        </select>
      </div>

      <div className="stats">
        <Stat label="קריאות החודש"     value={thisMonth}              icon="📅" />
        <Stat label="פתוחות"            value={s.counts["פתוח"]    || 0} icon={STAT_ICONS["פתוח"]} />
        <Stat label="בטיפול"            value={s.counts["בטיפול"]  || 0} icon={STAT_ICONS["בטיפול"]} />
        <Stat label="הושלמו"            value={s.counts["הושלם"]   || 0} icon={STAT_ICONS["הושלם"]} />
      </div>
      <div className="stats">
        <Stat label="זמן טיפול ממוצע"   value={formatHours(s.avgHandlingHours)} icon="⏱️" />
        <Stat label="קריאות דחופות"     value={s.urgent}                icon="🚨" />
        <Stat label="חרגו מ-48 שעות"    value={overdue48}                icon="⚠️" />
        <Stat label="ציון שירות"
              value={avgRating ? `${avgRating.toFixed(1)} / 5` : "—"}
              icon="⭐" />
      </div>

      <div className="form-row-2" style={{ marginTop: 6 }}>
        <div className="card">
          <h2 className="card__title">קטגוריה הכי נפוצה</h2>
          {s.topCategory ? (
            <div style={{ marginTop: 8, fontSize: 22, fontWeight: 800, color: "var(--t-light)" }}>
              {CATEGORY_ICONS[s.topCategory.name]} {s.topCategory.name}
              <span style={{
                marginInlineStart: 10, fontSize: 14,
                color: "var(--t-light-3)", fontWeight: 600,
              }}>({s.topCategory.count} קריאות)</span>
            </div>
          ) : <p className="card__lede">אין מספיק נתונים</p>}
        </div>
        <div className="card">
          <h2 className="card__title">בניין עם הכי הרבה קריאות</h2>
          {s.topBuilding ? (
            <div style={{ marginTop: 8, fontSize: 18, fontWeight: 800, color: "var(--t-light)" }}>
              🏢 {s.topBuilding.name}
              <span style={{
                marginInlineStart: 10, fontSize: 14,
                color: "var(--t-light-3)", fontWeight: 600,
              }}>({s.topBuilding.count} קריאות)</span>
            </div>
          ) : <p className="card__lede">אין מספיק נתונים</p>}
        </div>
      </div>

      {ratings.length > 0 && (
        <div className="card" style={{ marginTop: 14 }}>
          <h2 className="card__title">דירוגי שירות אחרונים</h2>
          <p className="card__lede" style={{ marginBottom: 10 }}>
            ממוצע {avgRating.toFixed(1)} מתוך 5 · {ratings.length} דירוגים
          </p>
          <div className="notif-list">
            {ratings.slice(0, 8).map((t) => (
              <div key={t.id} className="notif">
                <div className="notif__dot" style={{
                  background: "linear-gradient(135deg, #fbbf24, #b45309)",
                }}>⭐</div>
                <div className="notif__body">
                  <div className="notif__msg">
                    {"★".repeat(t.rating.stars)}{"☆".repeat(5 - t.rating.stars)}
                    &nbsp;· {t.id} · {t.fullName}
                  </div>
                  {t.rating.comment && (
                    <div className="notif__meta">"{t.rating.comment}"</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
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

/** Labelled date field that always shows the label, so the input
 *  doesn't look like an empty glass pill before a date is picked. */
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
