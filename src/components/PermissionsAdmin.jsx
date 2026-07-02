import { useState } from "react";
import {
  PERMISSION_KEYS, PERMISSION_ROLES,
  loadMatrix, setCell,
} from "../lib/permissions_store";
import { toastSuccess } from "../lib/toast";

export default function PermissionsAdmin() {
  const [m, setM] = useState(loadMatrix());

  const toggle = (role, perm, value) => {
    const next = setCell(role, perm, value);
    setM({ ...next });
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">ניהול הרשאות</h1>
          <p className="page__lede">
            מה כל תפקיד יכול לעשות במערכת. שינויים נשמרים אוטומטית.
          </p>
        </div>
        <button
          className="btn btn--light"
          onClick={() => { toastSuccess("ההרשאות עודכנו בהצלחה"); }}
        >שמירה</button>
      </div>

      <div className="card" style={{ padding: 18, overflowX: "auto" }}>
        <table className="perm-tbl">
          <thead>
            <tr>
              <th>הרשאה</th>
              {PERMISSION_ROLES.map((r) => (
                <th key={r.key}>{r.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_KEYS.map((p) => (
              <tr key={p.key}>
                <td>{p.label}</td>
                {PERMISSION_ROLES.map((r) => (
                  <td key={r.key}>
                    <input
                      type="checkbox"
                      checked={!!m[r.key]?.[p.key]}
                      disabled={r.fixed}
                      onChange={(e) => toggle(r.key, p.key, e.target.checked)}
                      title={r.fixed ? "מנהל ראשי תמיד מורשה" : ""}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ marginTop: 12, fontSize: 12.5, color: "var(--t-light-3)" }}>
        מטריצת ההרשאות נשמרת ב-localStorage תחת המפתח <code>bm_permissions_v1</code>.
        בעת חיבור למערכת ייצור, החליפו את <code>src/lib/permissions_store.js</code>
        בקריאות לשרת.
      </p>
    </div>
  );
}
