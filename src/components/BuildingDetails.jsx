import { useEffect, useMemo, useState } from "react";
import {
  getBuildingById, removeCommitteeMember, removeTechnician,
  assignUserToBuilding as assignUserToBuildingUnified,
  removeUserFromBuilding,
} from "../services/buildingService";
import {
  getApartmentsByBuilding, createApartment, updateApartment, deleteApartment,
} from "../services/apartmentService";
import { getUsers, getUsersByBuilding } from "../services/userService";
import { getTicketsByBuilding } from "../services/ticketService";
import { getInspectionsByBuilding } from "../services/inspectionService";
import { getActivityByBuilding } from "../services/activityLogService";
import { getBuildingDocuments, createBuildingDocument, deleteBuildingDocument } from "../services/documentService";
import { useT, useLang, currentLanguage } from "../i18n";
import {
  BUILDING_SERVICE_TYPES, BUILDING_STATUSES, BUILDING_CONTRACT_STATUSES,
} from "../lib/constants";
import { toastSuccess, toastError } from "../lib/toast";

const TABS = [
  "overview", "apartments", "tenants", "committee",
  "technicians", "tickets", "inspections", "documents", "activity",
];

export default function BuildingDetails({ buildingId, onBack }) {
  const t = useT();
  useLang();

  const [building, setBuilding]   = useState(null);
  const [apartments, setApts]     = useState([]);
  const [tenants, setTenants]     = useState([]);
  const [allUsers, setAllUsers]   = useState([]);
  const [tickets, setTickets]     = useState([]);
  const [inspections, setInsp]    = useState([]);
  const [activity, setActivity]   = useState([]);
  const [tab, setTab]             = useState("overview");
  const [loading, setLoading]     = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      const [b, apts, ts, allU, ti, ins, act] = await Promise.all([
        getBuildingById(buildingId),
        getApartmentsByBuilding(buildingId),
        getUsersByBuilding(buildingId),
        getUsers().catch(() => []),
        getTicketsByBuilding(buildingId).catch(() => []),
        getInspectionsByBuilding(buildingId).catch(() => []),
        getActivityByBuilding(buildingId, 50).catch(() => []),
      ]);
      setBuilding(b);
      setApts(apts);
      setTenants(ts);
      setAllUsers(allU);
      setTickets(ti);
      setInsp(ins);
      setActivity(act);
    } catch (err) {
      console.error("[BuildingDetails] load failed", err);
      toastError("טעינה נכשלה");
    } finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, [buildingId]);

  const counts = useMemo(() => ({
    open:    tickets.filter((x) => x.status === "פתוח").length,
    inProg:  tickets.filter((x) => x.status === "בטיפול").length,
    done:    tickets.filter((x) => x.status === "הושלם").length,
    urgent:  tickets.filter((x) =>
              (x.urgency === "חירום" || x.urgency === "דחוף")).length,
    inspDue: inspections.filter((x) => {
              if (!x.nextInspectionDate) return false;
              const d = new Date(x.nextInspectionDate).getTime() - Date.now();
              return d <= 30 * 86_400_000;
            }).length,
    inspOverdue: inspections.filter((x) => {
              if (!x.nextInspectionDate) return false;
              return new Date(x.nextInspectionDate).getTime() < Date.now();
            }).length,
  }), [tickets, inspections]);

  if (loading || !building) {
    return <div className="page"><div className="empty">…</div></div>;
  }

  const svc = BUILDING_SERVICE_TYPES.find((x) => x.key === building.serviceType);
  const st  = BUILDING_STATUSES.find((x) => x.key === building.status);
  const ct  = BUILDING_CONTRACT_STATUSES.find((x) => x.key === building.contractStatus);

  return (
    <div className="page">
      <button className="btn btn--light" onClick={onBack}
              style={{ marginBottom: 12 }}>← {t("bld.back")}</button>

      <div className="page__head">
        <div>
          <h1 className="page__title">{building.name || building.address}</h1>
          <p className="page__lede">
            📍 {building.address}{building.city ? `, ${building.city}` : ""} ·{" "}
            🛠️ {svc ? (svc[currentLanguage()] || svc.he) : building.serviceType}
          </p>
          <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span className={`badge ${building.status === "active" ? "badge-success"
              : building.status === "setup" ? "badge-info"
              : building.status === "inactive" ? "badge-slate" : "badge-warn"}`}>
              {st ? (st[currentLanguage()] || st.he) : building.status}
            </span>
            <span className={`badge ${building.contractStatus === "signed" ? "badge-success"
              : building.contractStatus === "cancelled" ? "badge-danger"
              : building.contractStatus === "pending_approval" ? "badge-warn" : "badge-soft"}`}>
              📝 {ct ? (ct[currentLanguage()] || ct.he) : building.contractStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card" style={{ padding: 0, marginBottom: 16, overflow: "hidden" }}>
        <div style={{
          display: "flex", overflowX: "auto", gap: 4, padding: 6,
        }}>
          {TABS.map((k) => (
            <button key={k}
              onClick={() => setTab(k)}
              className={`btn ${tab === k ? "btn--primary" : "btn--light"}`}
              style={{ padding: "8px 14px", fontSize: 13, flex: "0 0 auto" }}>
              {t(`bld.tabs.${k}`)}
            </button>
          ))}
        </div>
      </div>

      {tab === "overview" && (
        <Overview building={building} apartments={apartments} tenants={tenants}
                  tickets={tickets} inspections={inspections} counts={counts} />
      )}

      {tab === "apartments" && (
        <ApartmentsTab buildingId={buildingId} apartments={apartments}
                       tenants={tenants} refresh={refresh} />
      )}

      {tab === "tenants" && (
        <TenantsTab buildingId={buildingId} tenants={tenants}
                    apartments={apartments} allUsers={allUsers} refresh={refresh} />
      )}

      {tab === "committee" && (
        <CommitteeTab building={building} allUsers={allUsers} refresh={refresh} />
      )}

      {tab === "technicians" && (
        <TechniciansTab building={building} allUsers={allUsers} refresh={refresh} />
      )}

      {tab === "tickets" && <TicketsTab tickets={tickets} />}

      {tab === "inspections" && <InspectionsTab inspections={inspections} />}

      {tab === "documents" && <DocumentsTab buildingId={buildingId} />}

      {tab === "activity" && <ActivityTab activity={activity} />}
    </div>
  );
}

/* ============================================================
   Sub-views
   ============================================================ */

function Overview({ building, apartments, tenants, tickets, inspections, counts }) {
  return (
    <div className="stat-grid">
      <Stat icon="🏠" label="דירות"            value={apartments.length || building.unitsCount || 0} />
      <Stat icon="👥" label="דיירים"           value={tenants.length} />
      <Stat icon="📋" label="קריאות פתוחות"    value={counts.open} />
      <Stat icon="🛠️" label="בטיפול"           value={counts.inProg} />
      <Stat icon="✅" label="הושלמו"           value={counts.done} />
      <Stat icon="🚨" label="קריאות דחופות"    value={counts.urgent} />
      <Stat icon="🛗" label="בדיקות פתוחות"   value={counts.inspDue} />
      <Stat icon="🚨" label="בדיקות באיחור"   value={counts.inspOverdue} />
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="card stat-card">
      <div className="stat-card__icon">{icon}</div>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
    </div>
  );
}

function ApartmentsTab({ buildingId, apartments, tenants, refresh }) {
  const t = useT();
  const [form, setForm] = useState(null);
  const tenantsByApt = useMemo(() => {
    const m = {};
    tenants.forEach((u) => {
      const k = (u.apartmentNumber || "").toString();
      if (!k) return;
      m[k] = m[k] || [];
      m[k].push(u);
    });
    return m;
  }, [tenants]);

  const onDelete = async (id) => {
    if (!confirm("מחיקת דירה?")) return;
    try { await deleteApartment(id); toastSuccess("✓"); refresh(); }
    catch (err) { toastError(err?.message); }
  };

  return (
    <div>
      <button className="btn btn--primary"
              onClick={() => setForm({})} style={{ marginBottom: 12 }}>
        {t("bld.apartment.add")}
      </button>

      <table className="tbl">
        <thead>
          <tr>
            <th>{t("bld.apartment.number")}</th>
            <th>{t("bld.apartment.floor")}</th>
            <th>{t("bld.apartment.owner")}</th>
            <th>{t("bld.apartment.phone")}</th>
            <th>{t("bld.apartment.tenants")}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {apartments.map((a) => (
            <tr key={a.id}>
              <td data-label="#">{a.apartmentNumber}</td>
              <td>{a.floor || "—"}</td>
              <td>{a.ownerName || "—"}</td>
              <td>{a.phone || "—"}</td>
              <td>
                {(tenantsByApt[String(a.apartmentNumber)] || [])
                  .map((u) => u.fullName).join(", ") || "—"}
              </td>
              <td>
                <button className="btn btn--light" style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={() => setForm(a)}>עריכה</button>
                <button className="btn btn--danger" style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={() => onDelete(a.id)}>מחיקה</button>
              </td>
            </tr>
          ))}
          {apartments.length === 0 && (
            <tr><td colSpan={6} style={{ textAlign: "center",
                                          color: "var(--t-light-3)", padding: 24 }}>
              אין דירות רשומות
            </td></tr>
          )}
        </tbody>
      </table>

      {form && (
        <ApartmentFormModal apartment={form} buildingId={buildingId}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); refresh(); }} />
      )}
    </div>
  );
}

function ApartmentFormModal({ apartment, buildingId, onClose, onSaved }) {
  const isNew = !apartment?.id;
  const [form, setForm] = useState({
    apartmentNumber: apartment?.apartmentNumber || "",
    floor:           apartment?.floor || "",
    ownerName:       apartment?.ownerName || "",
    phone:           apartment?.phone || "",
    notes:           apartment?.notes || "",
  });
  const [busy, setBusy] = useState(false);
  const up = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.apartmentNumber.toString().trim()) {
      toastError("מספר דירה הוא שדה חובה"); return;
    }
    setBusy(true);
    try {
      if (isNew) await createApartment({ ...form, buildingId });
      else       await updateApartment(apartment.id, form);
      toastSuccess("✓"); onSaved?.();
    } catch (err) { toastError(err?.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{isNew ? "דירה חדשה" : "עריכת דירה"}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>
        <form className="form-grid" onSubmit={submit} style={{ padding: 16 }}>
          <div className="form-row-2">
            <div>
              <label className="field-label">מס׳ דירה *</label>
              <input className="field-input" value={form.apartmentNumber}
                     onChange={(e) => up("apartmentNumber", e.target.value)} required />
            </div>
            <div>
              <label className="field-label">קומה</label>
              <input className="field-input" value={form.floor}
                     onChange={(e) => up("floor", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="field-label">בעלים</label>
            <input className="field-input" value={form.ownerName}
                   onChange={(e) => up("ownerName", e.target.value)} />
          </div>
          <div>
            <label className="field-label">טלפון</label>
            <input className="field-input" value={form.phone}
                   onChange={(e) => up("phone", e.target.value)} />
          </div>
          <div>
            <label className="field-label">הערות</label>
            <textarea className="field-input" rows={2} value={form.notes}
                      onChange={(e) => up("notes", e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn btn--light" onClick={onClose}>ביטול</button>
            <button className="btn btn--primary" disabled={busy}>שמירה</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TenantsTab({ buildingId, tenants, allUsers, refresh }) {
  const t = useT();
  const [picker, setPicker] = useState(false);

  const onUnlink = async (uid) => {
    if (!confirm("להסיר את המשתמש מהבניין?")) return;
    try { await removeUserFromBuilding(buildingId, uid);
          toastSuccess("✓"); refresh(); }
    catch (err) { toastError(err?.message); }
  };

  return (
    <div>
      <button className="btn btn--primary"
              onClick={() => setPicker(true)} style={{ marginBottom: 12 }}>
        + {t("bld.assignUser")}
      </button>

      <table className="tbl">
        <thead>
          <tr><th>שם</th><th>אימייל</th><th>טלפון</th><th>דירה</th><th>תפקיד</th><th></th></tr>
        </thead>
        <tbody>
          {tenants.map((u) => (
            <tr key={u.id}>
              <td data-label="שם" style={{ fontWeight: 700 }}>{u.fullName}</td>
              <td>{u.email}</td>
              <td>{u.phone || "—"}</td>
              <td>{u.apartmentNumber || "—"}</td>
              <td>{u.role}</td>
              <td>
                <button className="btn btn--danger"
                        style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={() => onUnlink(u.id)}>
                  {t("bld.unlink")}
                </button>
              </td>
            </tr>
          ))}
          {tenants.length === 0 && (
            <tr><td colSpan={6} style={{ textAlign: "center",
                                          color: "var(--t-light-3)", padding: 24 }}>
              אין דיירים משויכים
            </td></tr>
          )}
        </tbody>
      </table>

      {picker && (
        <AssignUserModal
          buildingId={buildingId}
          defaultRole="tenant"
          users={allUsers.filter((u) =>
            u.role !== "admin" && !(u.buildingIds || []).includes(buildingId))}
          onClose={() => setPicker(false)}
          onDone={() => { setPicker(false); refresh(); }} />
      )}
    </div>
  );
}

function CommitteeTab({ building, allUsers, refresh }) {
  const t = useT();
  const [picker, setPicker] = useState(false);
  const members = (building.committeeUserIds || [])
    .map((id) => allUsers.find((u) => u.id === id))
    .filter(Boolean);

  return (
    <div>
      <button className="btn btn--primary" onClick={() => setPicker(true)}
              style={{ marginBottom: 12 }}>
        {t("bld.committeeAdd")}
      </button>

      <table className="tbl">
        <thead><tr><th>שם</th><th>אימייל</th><th>תפקיד</th><th></th></tr></thead>
        <tbody>
          {members.map((u) => (
            <tr key={u.id}>
              <td data-label="שם" style={{ fontWeight: 700 }}>{u.fullName}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>
                <button className="btn btn--danger" style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={async () => {
                          await removeCommitteeMember(building.id, u.id);
                          toastSuccess("✓"); refresh();
                        }}>הסרה</button>
              </td>
            </tr>
          ))}
          {members.length === 0 && (
            <tr><td colSpan={4} style={{ textAlign: "center",
                                          color: "var(--t-light-3)", padding: 24 }}>
              אין חברי ועד
            </td></tr>
          )}
        </tbody>
      </table>

      {picker && (
        <AssignUserModal
          buildingId={building.id}
          defaultRole="committee"
          users={allUsers.filter((u) =>
            u.role !== "admin" &&
            !(building.committeeUserIds || []).includes(u.id))}
          onClose={() => setPicker(false)}
          onDone={() => { setPicker(false); refresh(); }} />
      )}
    </div>
  );
}

function TechniciansTab({ building, allUsers, refresh }) {
  const t = useT();
  const [picker, setPicker] = useState(false);
  const techs = (building.technicianIds || [])
    .map((id) => allUsers.find((u) => u.id === id))
    .filter(Boolean);

  return (
    <div>
      <button className="btn btn--primary" onClick={() => setPicker(true)}
              style={{ marginBottom: 12 }}>
        {t("bld.technicianAdd")}
      </button>
      <table className="tbl">
        <thead><tr><th>שם</th><th>אימייל</th><th>טלפון</th><th></th></tr></thead>
        <tbody>
          {techs.map((u) => (
            <tr key={u.id}>
              <td data-label="שם" style={{ fontWeight: 700 }}>{u.fullName}</td>
              <td>{u.email}</td>
              <td>{u.phone || "—"}</td>
              <td>
                <button className="btn btn--danger" style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={async () => {
                          await removeTechnician(building.id, u.id);
                          toastSuccess("✓"); refresh();
                        }}>הסרה</button>
              </td>
            </tr>
          ))}
          {techs.length === 0 && (
            <tr><td colSpan={4} style={{ textAlign: "center",
                                          color: "var(--t-light-3)", padding: 24 }}>
              אין טכנאים משויכים
            </td></tr>
          )}
        </tbody>
      </table>

      {picker && (
        <AssignUserModal
          buildingId={building.id}
          defaultRole="technician"
          users={allUsers.filter((u) =>
            u.role !== "admin" &&
            !(building.technicianIds || []).includes(u.id))}
          onClose={() => setPicker(false)}
          onDone={() => { setPicker(false); refresh(); }} />
      )}
    </div>
  );
}

function TicketsTab({ tickets }) {
  if (!tickets.length) return <div className="empty">אין קריאות בבניין זה.</div>;
  return (
    <table className="tbl">
      <thead><tr><th>#</th><th>תאריך</th><th>קטגוריה</th><th>דחיפות</th><th>סטטוס</th><th>פותח</th></tr></thead>
      <tbody>
        {tickets.map((t) => (
          <tr key={t.id}>
            <td>{t.ticketNumber || t.id.slice(0, 6)}</td>
            <td>{t.createdAt?.toDate
                  ? t.createdAt.toDate().toLocaleDateString("he-IL") : "—"}</td>
            <td>{t.category}</td>
            <td>{t.urgency}</td>
            <td>{t.status}</td>
            <td>{t.tenantName}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function InspectionsTab({ inspections }) {
  if (!inspections.length) return <div className="empty">אין בדיקות בבניין זה.</div>;
  return (
    <table className="tbl">
      <thead><tr><th>שם</th><th>סוג</th><th>תדירות</th><th>הבדיקה הבאה</th><th>סטטוס</th></tr></thead>
      <tbody>
        {inspections.map((i) => (
          <tr key={i.id}>
            <td>{i.name}</td><td>{i.category}</td><td>{i.frequency}</td>
            <td>{i.nextInspectionDate
                  ? new Date(i.nextInspectionDate).toLocaleDateString("he-IL")
                  : "—"}</td>
            <td>{i.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ActivityTab({ activity }) {
  if (!activity.length) return <div className="empty">אין פעילות לאחרונה.</div>;
  return (
    <table className="tbl">
      <thead><tr><th>מתי</th><th>משתמש</th><th>פעולה</th></tr></thead>
      <tbody>
        {activity.map((a) => (
          <tr key={a.id}>
            <td>{a.createdAt?.toDate
                  ? a.createdAt.toDate().toLocaleString("he-IL") : "—"}</td>
            <td>{a.userName}</td>
            <td>{a.action}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* =============================================================
   AssignUserModal — single entry point used by Tenants / Committee
   / Technicians tabs. Lets the admin pick a user, choose the role
   in this building, and (if tenant) set apartmentNumber + floor +
   entrance. Persists via the unified buildingService action so both
   the user doc and the building doc are updated atomically.
   ============================================================= */
function AssignUserModal({ buildingId, defaultRole = "tenant", users, onClose, onDone }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [pick, setPick] = useState(null);
  const [role, setRole] = useState(defaultRole);
  const [apt, setApt]   = useState({
    apartmentNumber: "", floor: "", entrance: "",
  });
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return users;
    return users.filter((u) =>
      [u.fullName, u.email, u.phone].some(
        (v) => String(v || "").toLowerCase().includes(s)));
  }, [users, q]);

  const save = async () => {
    if (!pick) return;
    setBusy(true);
    try {
      await assignUserToBuildingUnified(buildingId, pick.id, role,
        role === "tenant" ? apt : {});
      toastSuccess("✓"); onDone?.();
    } catch (err) { toastError(err?.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t("bld.assignUser")}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>
        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          {!pick ? (
            <>
              <input className="field-input" placeholder="🔍 חיפוש משתמש…"
                     value={q} onChange={(e) => setQ(e.target.value)} />
              <div style={{ maxHeight: 320, overflowY: "auto", display: "grid", gap: 6 }}>
                {filtered.map((u) => (
                  <button key={u.id} type="button" className="list-card"
                          style={{
                            display: "block", width: "100%", textAlign: "right",
                            padding: 10, cursor: "pointer",
                          }}
                          onClick={() => setPick(u)}>
                    <div style={{ fontWeight: 700 }}>{u.fullName || u.email}</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>
                      {u.email} · {u.role}
                    </div>
                  </button>
                ))}
                {filtered.length === 0 && (
                  <div className="empty">לא נמצאו משתמשים</div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="list-card" style={{ padding: 12 }}>
                <div style={{ fontWeight: 800 }}>{pick.fullName || pick.email}</div>
                <div style={{ fontSize: 12, color: "var(--t-light-3)" }}>
                  {pick.email} · {pick.phone || "—"}
                </div>
              </div>
              <div>
                <label className="field-label">{t("bld.roleInBuilding")}</label>
                <select className="field-input" value={role}
                        onChange={(e) => setRole(e.target.value)}>
                  <option value="tenant">דייר / Tenant</option>
                  <option value="committee">ועד בית / Committee</option>
                  <option value="technician">טכנאי / Technician</option>
                </select>
              </div>
              {role === "tenant" && (
                <>
                  <div className="form-row-2">
                    <div>
                      <label className="field-label">{t("ob.apartmentNumber")} *</label>
                      <input className="field-input" value={apt.apartmentNumber}
                             onChange={(e) => setApt({ ...apt, apartmentNumber: e.target.value })} />
                    </div>
                    <div>
                      <label className="field-label">{t("ob.floor")}</label>
                      <input className="field-input" value={apt.floor}
                             onChange={(e) => setApt({ ...apt, floor: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="field-label">{t("ob.entrance")}</label>
                    <input className="field-input" value={apt.entrance}
                           onChange={(e) => setApt({ ...apt, entrance: e.target.value })} />
                  </div>
                </>
              )}
              <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
                <button className="btn btn--light" onClick={() => setPick(null)}>← חזרה</button>
                <button className="btn btn--primary" disabled={busy ||
                          (role === "tenant" && !apt.apartmentNumber.trim())}
                        onClick={save}>
                  {t("bld.save")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* =============================================================
   Documents tab — admin can upload (URL) and delete docs
   visible to tenants.
   ============================================================= */
function DocumentsTab({ buildingId }) {
  const t = useT();
  const [docs, setDocs]   = useState([]);
  const [load, setLoad]   = useState(true);
  const [form, setForm]   = useState({
    title: "", type: "other", fileUrl: "", visibleToTenants: true,
  });
  const [busy, setBusy]   = useState(false);

  const refresh = async () => {
    setLoad(true);
    try { setDocs(await getBuildingDocuments(buildingId)); }
    finally { setLoad(false); }
  };
  useEffect(() => { refresh(); /* eslint-disable-line */ }, [buildingId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.fileUrl.trim()) {
      toastError("כותרת + קישור הם שדה חובה"); return;
    }
    setBusy(true);
    try {
      await createBuildingDocument({ ...form, buildingId });
      setForm({ title: "", type: "other", fileUrl: "", visibleToTenants: true });
      toastSuccess("✓"); refresh();
    } catch (err) { toastError(err?.message); }
    finally { setBusy(false); }
  };

  const onDel = async (id) => {
    if (!confirm("למחוק את המסמך?")) return;
    try { await deleteBuildingDocument(id); refresh(); }
    catch (err) { toastError(err?.message); }
  };

  return (
    <div>
      {/* Upload form */}
      <div className="card" style={{ padding: 14, marginBottom: 14 }}>
        <h3 className="card__title" style={{ margin: 0, marginBottom: 8 }}>
          {t("bld.docsAdd")}
        </h3>
        <form className="form-grid" onSubmit={submit}>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("bld.docsTitle")} *</label>
              <input className="field-input" value={form.title}
                     onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="field-label">{t("bld.docsType")}</label>
              <input className="field-input" value={form.type}
                     onChange={(e) => setForm({ ...form, type: e.target.value })}
                     placeholder="elevator / fire / water…" />
            </div>
          </div>
          <div>
            <label className="field-label">{t("bld.docsUrl")} *</label>
            <input className="field-input" value={form.fileUrl}
                   onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
                   placeholder="https://…" />
          </div>
          <label style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 14px",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.10)",
            borderRadius: 12, fontWeight: 600, color: "var(--t-light)",
          }}>
            <input type="checkbox" checked={form.visibleToTenants}
                   onChange={(e) => setForm({ ...form, visibleToTenants: e.target.checked })}
                   style={{ width: 18, height: 18, accentColor: "#d9b06a" }} />
            👀 {t("bld.docsVisibleTenants")}
          </label>
          <button className="btn btn--primary" disabled={busy}>{t("bld.save")}</button>
        </form>
      </div>

      {/* List */}
      {load ? (
        <div className="empty">…</div>
      ) : docs.length === 0 ? (
        <div className="empty">אין מסמכים</div>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {docs.map((d) => (
            <div key={d.id} className="list-card"
                 style={{ padding: 12, display: "flex",
                          alignItems: "center", gap: 10 }}>
              <div style={{ fontSize: 22 }}>📄</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>
                  <a href={d.fileUrl} target="_blank" rel="noreferrer"
                     style={{ color: "var(--gold-2)", textDecoration: "none" }}>
                    {d.title}
                  </a>
                </div>
                <div style={{ fontSize: 12, color: "var(--t-light-3)" }}>
                  {d.type || "—"} · {d.visibleToTenants ? "👀" : "🔒"}
                </div>
              </div>
              <button className="btn btn--danger" style={{ padding: "4px 10px", fontSize: 12 }}
                      onClick={() => onDel(d.id)}>
                {t("bld.delete")}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* Generic user picker modal (kept for legacy callers, if any) */
function UserPickerModal({ title, users, onClose, onPick }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return users;
    return users.filter((u) =>
      [u.fullName, u.email, u.phone].some(
        (v) => String(v || "").toLowerCase().includes(s)));
  }, [users, q]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{title}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>
        <div style={{ padding: 16, display: "grid", gap: 10 }}>
          <input className="field-input" placeholder="🔍 חיפוש…"
                 value={q} onChange={(e) => setQ(e.target.value)} />
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {filtered.map((u) => (
              <button key={u.id} type="button"
                      className="list-card"
                      style={{
                        display: "block", width: "100%", textAlign: "right",
                        marginBottom: 6, padding: 10, cursor: "pointer",
                      }}
                      onClick={() => onPick(u)}>
                <div style={{ fontWeight: 700 }}>{u.fullName}</div>
                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  {u.email} · {u.role}
                </div>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="empty">לא נמצאו משתמשים</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
