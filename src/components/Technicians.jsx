import { useEffect, useState } from "react";
import {
  listTechnicians, createTechnician,
  updateTechnician, deleteTechnician, seedTechnicians,
} from "../lib/technicians";
import { loadTickets } from "../lib/storage";

export default function Technicians() {
  const [techs, setTechs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState({ name: "", phone: "", specialty: "", email: "" });

  const refresh = () => {
    setTechs(listTechnicians());
    setTickets(loadTickets());
  };
  useEffect(() => { seedTechnicians(); refresh(); }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    createTechnician(form);
    setForm({ name: "", phone: "", specialty: "", email: "" });
    refresh();
  };

  const assignedCount = (id) => tickets.filter((t) => t.assignedTechnicianId === id).length;
  const openCount = (id) => tickets.filter(
    (t) => t.assignedTechnicianId === id && t.status !== "הושלם" && t.status !== "בוטל"
  ).length;

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">טכנאים וספקים</h1>
          <p className="page__lede">{techs.length} בעלי מקצוע במאגר</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h2 className="card__title">הוספת טכנאי / ספק</h2>
        <p className="card__lede" style={{ marginBottom: 14 }}>
          אם תרצו שהטכנאי יוכל להיכנס בעצמו לאפליקציה, הוסיפו אימייל ושייכו לו תפקיד "טכנאי" בעמוד המשתמשים.
        </p>
        <form className="form-grid" onSubmit={submit}>
          <div className="form-row-2">
            <div>
              <label className="field-label">שם *</label>
              <input className="field-input" value={form.name}
                     onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="field-label">טלפון</label>
              <input className="field-input" type="tel" value={form.phone}
                     onChange={(e) => setForm({ ...form, phone: e.target.value })}
                     placeholder="050-1234567" />
            </div>
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">התמחות</label>
              <input className="field-input" value={form.specialty}
                     onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                     placeholder="חשמל / אינסטלציה / מעליות..." />
            </div>
            <div>
              <label className="field-label">אימייל (לכניסה למערכת)</label>
              <input className="field-input" type="email" value={form.email}
                     onChange={(e) => setForm({ ...form, email: e.target.value })}
                     placeholder="tech@example.com" />
            </div>
          </div>
          <button className="btn btn--primary">הוספה</button>
        </form>
      </div>

      <table className="tbl">
        <thead>
          <tr>
            <th>שם</th>
            <th>התמחות</th>
            <th>טלפון</th>
            <th>אימייל</th>
            <th style={{ textAlign: "center" }}>פתוחות</th>
            <th style={{ textAlign: "center" }}>סה״כ</th>
            <th>פעולות</th>
          </tr>
        </thead>
        <tbody>
          {techs.map((t) => (
            <tr key={t.id}>
              <td data-label="שם" style={{ fontWeight: 700 }}>{t.name}</td>
              <td data-label="התמחות">{t.specialty || "—"}</td>
              <td data-label="טלפון">{t.phone || "—"}</td>
              <td data-label="אימייל">{t.email || "—"}</td>
              <td data-label="פתוחות" style={{ textAlign: "center" }}>
                <span className="badge badge-warn">{openCount(t.id)}</span>
              </td>
              <td data-label="סה״כ" style={{ textAlign: "center" }}>
                <span className="badge badge-info">{assignedCount(t.id)}</span>
              </td>
              <td data-label="פעולות" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button className="btn btn--light"
                        onClick={() => {
                          const name = prompt("שם חדש", t.name);
                          if (name) { updateTechnician(t.id, { name }); refresh(); }
                        }}>שינוי שם</button>
                <button className="btn btn--danger"
                        onClick={() => {
                          if (confirm(`למחוק את ${t.name}?`)) {
                            deleteTechnician(t.id); refresh();
                          }
                        }}>מחיקה</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
