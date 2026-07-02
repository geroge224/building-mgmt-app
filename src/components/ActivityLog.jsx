import { useEffect, useMemo, useState } from "react";
import { listActivity, clearActivity } from "../lib/activity";
import { ROLE_LABELS } from "../lib/constants";

export default function ActivityLog() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");

  const refresh = () => setItems(listActivity());
  useEffect(refresh, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) =>
      [it.userName, it.action, it.target, it.role]
        .some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [items, query]);

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">יומן פעילות</h1>
          <p className="page__lede">{items.length} פעולות נרשמו במערכת</p>
        </div>
        <button
          className="btn btn--danger"
          onClick={() => {
            if (confirm("לרוקן את יומן הפעילות?")) { clearActivity(); refresh(); }
          }}
        >ניקוי יומן</button>
      </div>

      <div className="toolbar" style={{ gridTemplateColumns: "1fr" }}>
        <input
          className="field-input"
          placeholder="🔍 חיפוש לפי משתמש, פעולה, יעד..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <table className="tbl">
        <thead>
          <tr>
            <th>תאריך ושעה</th>
            <th>משתמש</th>
            <th>תפקיד</th>
            <th>פעולה</th>
            <th>יעד</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((it) => (
            <tr key={it.id}>
              <td data-label="תאריך ושעה" style={{ color: "var(--t-light-3)" }}>
                {new Date(it.at).toLocaleString("he-IL")}
              </td>
              <td data-label="משתמש" style={{ fontWeight: 700 }}>{it.userName}</td>
              <td data-label="תפקיד">{ROLE_LABELS[it.role] || it.role}</td>
              <td data-label="פעולה">{it.action}</td>
              <td data-label="יעד">{it.target || "—"}</td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr><td colSpan={5} style={{ padding: 24, color: "var(--t-light-3)", textAlign: "center" }}>
              אין רשומות
            </td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
