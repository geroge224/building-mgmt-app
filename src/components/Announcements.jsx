import { useEffect, useMemo, useState } from "react";
import {
  listAnnouncements, announcementsForBuilding,
  createAnnouncement, deleteAnnouncement,
} from "../lib/announcements";
import { listBuildings } from "../lib/buildings";
import { ROLES } from "../lib/constants";

const PRIORITIES = [
  { value: "רגיל",  label: "רגיל" },
  { value: "חשוב", label: "חשוב" },
  { value: "דחוף", label: "דחוף" },
];

export default function Announcements({ user }) {
  const [items, setItems]         = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [form, setForm] = useState({
    buildingId: user?.buildingId || "",
    title: "", message: "", priority: "רגיל",
  });

  const canPost =
    user?.role === ROLES.ADMIN || user?.role === ROLES.COMMITTEE;
  const isAdmin = user?.role === ROLES.ADMIN;

  const refresh = () => {
    setBuildings(listBuildings());
    if (isAdmin) setItems(listAnnouncements());
    else if (user?.buildingId) setItems(announcementsForBuilding(user.buildingId));
    else setItems(listAnnouncements().filter((a) => !a.buildingId));
  };
  useEffect(refresh, [user?.buildingId, isAdmin]);

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) return;
    createAnnouncement({
      ...form,
      createdBy: user.id,
      createdByName: user.fullName || user.email,
    });
    setForm({
      buildingId: user?.buildingId || "",
      title: "", message: "", priority: "רגיל",
    });
    refresh();
  };

  const buildingName = useMemo(() => {
    const m = {};
    buildings.forEach((b) => (m[b.id] = b.name));
    return (id) => m[id] || "כל הבניינים";
  }, [buildings]);

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">לוח מודעות</h1>
          <p className="page__lede">
            עדכונים שוטפים והודעות לדיירי הבניין
          </p>
        </div>
      </div>

      {canPost && (
        <div className="card" style={{ marginBottom: 18 }}>
          <h2 className="card__title">פרסום הודעה חדשה</h2>
          <form className="form-grid" onSubmit={submit} style={{ marginTop: 10 }}>
            <div>
              <label className="field-label">כותרת *</label>
              <input className="field-input" value={form.title}
                     onChange={(e) => setForm({ ...form, title: e.target.value })}
                     required />
            </div>
            <div>
              <label className="field-label">תוכן ההודעה *</label>
              <textarea className="field-textarea" value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        required />
            </div>
            <div className="form-row-2">
              <div>
                <label className="field-label">בניין</label>
                <select
                  className="field-select"
                  value={form.buildingId}
                  onChange={(e) => setForm({ ...form, buildingId: e.target.value })}
                  disabled={!isAdmin}
                >
                  {isAdmin && <option value="">כל הבניינים</option>}
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">דחיפות</label>
                <select
                  className="field-select"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="btn btn--primary">פרסום</button>
          </form>
        </div>
      )}

      <div className="list-grid">
        {items.map((a) => (
          <div key={a.id} className={`list-card ann ${
            a.priority === "דחוף" ? "ann--urgent" :
            a.priority === "חשוב" ? "ann--important" : ""
          }`}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <div className="list-card__title">{a.title}</div>
              <span className={
                a.priority === "דחוף" ? "badge badge-danger" :
                a.priority === "חשוב" ? "badge badge-warn" :
                "badge badge-soft"
              }>{a.priority}</span>
            </div>
            <div className="list-card__meta" style={{ marginTop: 8, whiteSpace: "pre-wrap" }}>
              {a.message}
            </div>
            <div className="list-card__meta" style={{ marginTop: 10, fontSize: 12 }}>
              🏢 {buildingName(a.buildingId)} ·
              👤 {a.createdByName || "—"} ·
              📅 {new Date(a.createdAt).toLocaleString("he-IL")}
            </div>
            {isAdmin && (
              <div className="list-card__actions">
                <button className="btn btn--danger"
                        onClick={() => { if (confirm("למחוק את ההודעה?")) { deleteAnnouncement(a.id); refresh(); } }}>
                  מחיקה
                </button>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <div className="empty" style={{ gridColumn: "1 / -1" }}>
            <div className="empty__icon">📣</div>
            <div style={{ fontWeight: 700 }}>אין הודעות עדיין</div>
          </div>
        )}
      </div>
    </div>
  );
}
