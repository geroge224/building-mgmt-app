import { useEffect, useMemo, useState } from "react";
import { loadTickets } from "../lib/storage";
import { listUsers } from "../lib/auth";
import { listBuildings } from "../lib/buildings";
import { STATUSES, CATEGORIES, STAT_ICONS, CATEGORY_ICONS } from "../lib/constants";
import { computeStats, formatHours } from "../lib/permissions";

export default function AdminStats() {
  const [tickets, setTickets]     = useState([]);
  const [users, setUsers]         = useState([]);
  const [buildings, setBuildings] = useState([]);

  useEffect(() => {
    setTickets(loadTickets());
    setUsers(listUsers().filter((u) => u.role !== "admin"));
    setBuildings(listBuildings());
  }, []);

  const s = useMemo(() => computeStats(tickets, buildings), [tickets, buildings]);
  const total = Math.max(s.total, 1);

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">סטטיסטיקות</h1>
          <p className="page__lede">תמונת מצב של מערכת הקריאות</p>
        </div>
      </div>

      <div className="stats">
        <Stat label="סה״כ קריאות"   value={s.total}                icon="📊" />
        <Stat label="קריאות פתוחות" value={s.counts["פתוח"] || 0}  icon={STAT_ICONS["פתוח"]} />
        <Stat label="בטיפול"         value={s.counts["בטיפול"] || 0} icon={STAT_ICONS["בטיפול"]} />
        <Stat label="הושלמו"        value={s.counts["הושלם"] || 0} icon={STAT_ICONS["הושלם"]} />
      </div>

      <div className="stats">
        <Stat label="זמן טיפול ממוצע" value={formatHours(s.avgHandlingHours)} icon="⏱️" />
        <Stat label="קריאות דחופות"  value={s.urgent} icon="🚨" />
        <Stat label="דיירים רשומים"   value={users.length} icon="👥" />
        <Stat label="בניינים"          value={buildings.length} icon="🏗️" />
      </div>

      <div className="form-row-2" style={{ alignItems: "stretch" }}>
        <div className="card card--glass">
          <h2 className="card__title">פילוח לפי סטטוס</h2>
          <p className="card__lede">איפה עומדות הקריאות שנפתחו</p>
          <div style={{ marginTop: 16 }}>
            {STATUSES.map((st) => (
              <BarRow
                key={st}
                label={`${STAT_ICONS[st]} ${st}`}
                value={s.counts[st] || 0}
                pct={(s.counts[st] || 0) / total * 100}
              />
            ))}
          </div>
        </div>

        <div className="card card--glass">
          <h2 className="card__title">פילוח לפי קטגוריה</h2>
          <p className="card__lede">סוגי תקלות הנפוצים ביותר</p>
          <div style={{ marginTop: 16 }}>
            {CATEGORIES.map((c) => (
              <BarRow
                key={c}
                label={`${CATEGORY_ICONS[c]} ${c}`}
                value={s.byCategory[c] || 0}
                pct={(s.byCategory[c] || 0) / total * 100}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="form-row-2" style={{ marginTop: 14, alignItems: "stretch" }}>
        <div className="card">
          <h2 className="card__title">קטגוריה הכי נפוצה</h2>
          {s.topCategory ? (
            <div style={{ marginTop: 10, fontSize: 22, fontWeight: 800, color: "var(--t-light)" }}>
              {CATEGORY_ICONS[s.topCategory.name]} {s.topCategory.name}
              <span style={{
                marginInlineStart: 10, fontSize: 14,
                color: "var(--t-light-3)", fontWeight: 600,
              }}>
                ({s.topCategory.count} קריאות)
              </span>
            </div>
          ) : <p className="card__lede">אין מספיק נתונים</p>}
        </div>
        <div className="card">
          <h2 className="card__title">בניין עם הכי הרבה קריאות</h2>
          {s.topBuilding ? (
            <div style={{ marginTop: 10, fontSize: 18, fontWeight: 800, color: "var(--t-light)" }}>
              🏢 {s.topBuilding.name}
              <span style={{
                marginInlineStart: 10, fontSize: 14,
                color: "var(--t-light-3)", fontWeight: 600,
              }}>
                ({s.topBuilding.count} קריאות)
              </span>
            </div>
          ) : <p className="card__lede">אין מספיק נתונים</p>}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-card__label">
        <span className="stat-card__icon">{icon}</span>
        {label}
      </div>
      <div className="stat-card__value">{value}</div>
    </div>
  );
}

function BarRow({ label, value, pct }) {
  return (
    <div className="bar-row">
      <div className="bar-row__label">{label}</div>
      <div className="bar-row__track">
        <div className="bar-row__fill" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <div className="bar-row__value">{value}</div>
    </div>
  );
}
