import { useEffect, useMemo, useState } from "react";
import {
  getBuildings, createBuilding, updateBuilding, deleteBuilding, archiveBuilding,
} from "../services/buildingService";
import { getUsers } from "../services/userService";
import { getAllTicketsForAdmin } from "../services/ticketService";
import { useT, useLang, currentLanguage } from "../i18n";
import {
  BUILDING_SERVICE_TYPES, BUILDING_STATUSES, BUILDING_CONTRACT_STATUSES,
} from "../lib/constants";
import { toastSuccess, toastError } from "../lib/toast";

/** Buildings management page (admin). Firestore-backed.
 *  Triggers `onOpen(buildingId)` so the parent (App.jsx) can route
 *  to the building details dashboard. */
export default function Buildings({ onOpen }) {
  const t = useT();
  useLang(); // re-render on language change

  const [buildings, setBuildings] = useState([]);
  const [users, setUsers]         = useState([]);
  const [tickets, setTickets]     = useState([]);
  const [loading, setLoading]     = useState(true);

  const [search, setSearch]       = useState("");
  const [fCity, setFCity]         = useState("");
  const [fStatus, setFStatus]     = useState("");
  const [fService, setFService]   = useState("");
  const [fContract, setFContract] = useState("");

  const [editing, setEditing]     = useState(null);  // null | {} | building

  const refresh = async () => {
    setLoading(true);
    try {
      const [bs, us, ts] = await Promise.all([
        getBuildings(),
        getUsers().catch(() => []),
        getAllTicketsForAdmin().catch(() => []),
      ]);
      setBuildings(bs);
      setUsers(us);
      setTickets(ts);
    } catch (err) {
      console.error("[Buildings] load failed", err);
      toastError("שגיאה בטעינת בניינים");
    } finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, []);

  const cities = useMemo(
    () => Array.from(new Set(buildings.map((b) => b.city).filter(Boolean))).sort(),
    [buildings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buildings.filter((b) => {
      if (fCity     && b.city           !== fCity)     return false;
      if (fStatus   && b.status         !== fStatus)   return false;
      if (fService  && b.serviceType    !== fService)  return false;
      if (fContract && b.contractStatus !== fContract) return false;
      if (!q) return true;
      return [b.name, b.address, b.city, b.street].some(
        (v) => String(v || "").toLowerCase().includes(q));
    });
  }, [buildings, search, fCity, fStatus, fService, fContract]);

  const summary = useMemo(() => ({
    total:   buildings.length,
    active:  buildings.filter((b) => b.status === "active").length,
    setup:   buildings.filter((b) => b.status === "setup").length,
    before:  buildings.filter((b) => b.contractStatus === "before_contract").length,
    signed:  buildings.filter((b) => b.contractStatus === "signed").length,
  }), [buildings]);

  const stat = (b) => ({
    tenants:    users.filter((u) => u.buildingId === b.id && u.role === "tenant").length,
    committee:  (b.committeeUserIds || []).length,
    techs:      (b.technicianIds || []).length,
    openTix:    tickets.filter((t) =>
                  t.buildingId === b.id &&
                  (t.status === "פתוח" || t.status === "בטיפול")).length,
  });

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("bld.title")}</h1>
          <p className="page__lede">{t("bld.lede")}</p>
        </div>
        <button className="btn btn--primary" onClick={() => setEditing({})}>
          {t("bld.add")}
        </button>
      </div>

      {/* Summary cards */}
      <div className="stats" style={{ marginBottom: 14 }}>
        <SumStat icon="🏢" label={t("bld.sumTotal")}  value={summary.total} />
        <SumStat icon="🟢" label={t("bld.sumActive")} value={summary.active} />
        <SumStat icon="📝" label={t("bld.sumBefore")} value={summary.before} />
        <SumStat icon="✅" label={t("bld.sumSigned")} value={summary.signed} />
        <SumStat icon="🛠️" label={t("bld.sumSetup")}  value={summary.setup} />
      </div>

      {/* Filters — dark glass */}
      <div className="card" style={{ marginBottom: 16, padding: 14 }}>
        <div style={{ display: "grid", gap: 10,
                      gridTemplateColumns: "minmax(180px,1fr) 1fr 1fr 1fr 1fr" }}>
          <input className="field-input"
                 placeholder={t("bld.search")}
                 value={search}
                 onChange={(e) => setSearch(e.target.value)} />
          <select className="field-input" value={fCity}
                  onChange={(e) => setFCity(e.target.value)}>
            <option value="">{t("bld.filterCity")}</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="field-input" value={fStatus}
                  onChange={(e) => setFStatus(e.target.value)}>
            <option value="">{t("bld.filterStatus")}</option>
            {BUILDING_STATUSES.map((s) =>
              <option key={s.key} value={s.key}>{s[currentLanguage()] || s.he}</option>)}
          </select>
          <select className="field-input" value={fContract}
                  onChange={(e) => setFContract(e.target.value)}>
            <option value="">{t("bld.filterContract")}</option>
            {BUILDING_CONTRACT_STATUSES.map((s) =>
              <option key={s.key} value={s.key}>{s[currentLanguage()] || s.he}</option>)}
          </select>
          <select className="field-input" value={fService}
                  onChange={(e) => setFService(e.target.value)}>
            <option value="">{t("bld.filterService")}</option>
            {BUILDING_SERVICE_TYPES.map((s) =>
              <option key={s.key} value={s.key}>{s[currentLanguage()] || s.he}</option>)}
          </select>
        </div>
      </div>

      <div className="list-grid">
        {loading && <div className="empty" style={{ gridColumn: "1 / -1" }}>…</div>}

        {!loading && filtered.map((b) => {
          const s = stat(b);
          const svc = BUILDING_SERVICE_TYPES.find((x) => x.key === b.serviceType);
          const st  = BUILDING_STATUSES.find((x) => x.key === b.status);
          const ct  = BUILDING_CONTRACT_STATUSES.find((x) => x.key === b.contractStatus);
          const apt = b.apartmentCount || b.unitsCount;
          return (
            <div key={b.id} className="list-card">
              <div className="list-card__title">{b.name || b.address}</div>
              <div className="list-card__meta">
                📍 {b.address}{b.city ? `, ${b.city}` : ""}<br />
                {apt ? <>🏠 {apt} יח׳<br /></> : null}
                🛠️ {svc ? (svc[currentLanguage()] || svc.he) : b.serviceType}<br />
                👥 {s.tenants} · 🧑‍💼 {s.committee} · 🧰 {s.techs}
                {s.openTix > 0 && (
                  <>
                    <br />
                    <span style={{ color: s.openTix > 0 ? "#fde68a" : "var(--t-light-3)" }}>
                      📋 {s.openTix} {t("bld.openTickets")}
                    </span>
                  </>
                )}
              </div>
              <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className={`badge ${b.status === "active" ? "badge-success"
                  : b.status === "setup" ? "badge-info"
                  : b.status === "inactive" ? "badge-slate" : "badge-warn"}`}>
                  {st ? (st[currentLanguage()] || st.he) : b.status}
                </span>
                <span className={`badge ${b.contractStatus === "signed" ? "badge-success"
                  : b.contractStatus === "cancelled" ? "badge-danger"
                  : b.contractStatus === "pending_approval" ? "badge-warn" : "badge-soft"}`}>
                  📝 {ct ? (ct[currentLanguage()] || ct.he) : b.contractStatus}
                </span>
              </div>
              <div className="list-card__actions">
                <button className="btn btn--primary"
                        onClick={() => onOpen?.(b.id)}>
                  🏢 {t("bld.manage")}
                </button>
                <button className="btn btn--light" onClick={() => setEditing(b)}>
                  {t("bld.edit")}
                </button>
                <button className="btn btn--light"
                        onClick={async () => {
                          if (!confirm(`Archive "${b.name}"?`)) return;
                          await archiveBuilding(b.id); toastSuccess("✓"); refresh();
                        }}>
                  {t("bld.archive")}
                </button>
                <button className="btn btn--danger"
                        onClick={async () => {
                          if (!confirm(`Delete "${b.name}"? This cannot be undone.`)) return;
                          await deleteBuilding(b.id); toastSuccess("✓"); refresh();
                        }}>
                  {t("bld.delete")}
                </button>
              </div>
            </div>
          );
        })}

        {/* Zero buildings at all — prominent first-building CTA. */}
        {!loading && buildings.length === 0 && (
          <div className="card" style={{
            gridColumn: "1 / -1",
            padding: 26, textAlign: "center",
            background: "linear-gradient(135deg, rgba(217,176,106,0.12), rgba(11,31,91,0.42))",
            border: "1px solid rgba(217,176,106,0.40)",
          }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>🏗️</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "var(--t-light)" }}>
              {t("bld.emptyTitle")}
            </div>
            <p style={{ marginTop: 8, color: "var(--t-light-2)", fontSize: 14, lineHeight: 1.6 }}>
              {t("bld.emptyBody")}
            </p>
            <button className="btn btn--primary"
                    style={{ marginTop: 12, padding: "12px 22px", fontSize: 15 }}
                    onClick={() => setEditing({})}>
              🏢 {t("bld.createFirst")}
            </button>
          </div>
        )}

        {/* Filtered-empty (buildings exist, but search/filters return nothing). */}
        {!loading && buildings.length > 0 && filtered.length === 0 && (
          <div className="empty" style={{ gridColumn: "1 / -1" }}>
            <div className="empty__icon">🔎</div>
            <div style={{ fontWeight: 700 }}>{t("bld.noMatches")}</div>
          </div>
        )}
      </div>

      {editing && (
        <BuildingFormModal
          building={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh(); }}
        />
      )}
    </div>
  );
}

function SumStat({ icon, label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-card__label">
        <span className="stat-card__icon">{icon}</span>{label}
      </div>
      <div className="stat-card__value">{value}</div>
    </div>
  );
}

/* =============================================================
   Create / edit building modal
   ============================================================= */
function BuildingFormModal({ building, onClose, onSaved }) {
  const t = useT();
  const isNew = !building?.id;
  const [form, setForm] = useState({
    name:           building?.name           || "",
    address:        building?.address        || "",
    street:         building?.street         || "",
    houseNumber:    building?.houseNumber    || "",
    city:           building?.city           || "",
    entranceCount:  building?.entranceCount  || "",
    floors:         building?.floors         || "",
    apartmentCount: building?.apartmentCount || building?.unitsCount || "",
    serviceType:    building?.serviceType    || "full",
    status:         building?.status         || (isNew ? "setup" : "active"),
    contractStatus: building?.contractStatus || "before_contract",
    startDate:      building?.startDate || "",
    notes:          building?.notes || "",
  });
  const [busy, setBusy] = useState(false);
  const up = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() && !form.address.trim()) {
      toastError("שם או כתובת בניין הם שדה חובה"); return;
    }
    if (!form.serviceType || !form.contractStatus || !form.status) {
      toastError("יש לבחור סוג שירות, סטטוס וסטטוס חוזה"); return;
    }
    setBusy(true);
    try {
      if (isNew) await createBuilding(form);
      else       await updateBuilding(building.id, form);
      toastSuccess("✓");
      onSaved?.();
    } catch (err) {
      console.error("[Buildings] save failed", err);
      toastError(err?.message || "save failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t("bld.formTitle")}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>
        <form className="form-grid" onSubmit={submit} style={{ padding: 16 }}>
          <div>
            <label className="field-label">{t("bld.fName")} *</label>
            <input className="field-input" value={form.name}
                   onChange={(e) => up("name", e.target.value)}
                   placeholder="הרצל 100" />
          </div>
          <div>
            <label className="field-label">{t("bld.fAddress")} *</label>
            <input className="field-input" value={form.address}
                   onChange={(e) => up("address", e.target.value)} required />
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("bld.fStreet")}</label>
              <input className="field-input" value={form.street}
                     onChange={(e) => up("street", e.target.value)} />
            </div>
            <div>
              <label className="field-label">{t("bld.fHouseNumber")}</label>
              <input className="field-input" value={form.houseNumber}
                     onChange={(e) => up("houseNumber", e.target.value)} />
            </div>
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("bld.fCity")} *</label>
              <input className="field-input" value={form.city}
                     onChange={(e) => up("city", e.target.value)} required />
            </div>
            <div>
              <label className="field-label">{t("bld.fUnits")}</label>
              <input className="field-input" type="number" min="0"
                     value={form.apartmentCount}
                     onChange={(e) => up("apartmentCount", e.target.value)} />
            </div>
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("bld.fEntrances")}</label>
              <input className="field-input" type="number" min="0"
                     value={form.entranceCount}
                     onChange={(e) => up("entranceCount", e.target.value)} />
            </div>
            <div>
              <label className="field-label">{t("bld.fFloors")}</label>
              <input className="field-input" type="number" min="0"
                     value={form.floors}
                     onChange={(e) => up("floors", e.target.value)} />
            </div>
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("bld.fServiceType")} *</label>
              <select className="field-input" value={form.serviceType}
                      onChange={(e) => up("serviceType", e.target.value)} required>
                {BUILDING_SERVICE_TYPES.map((s) =>
                  <option key={s.key} value={s.key}>
                    {s[currentLanguage()] || s.he}
                  </option>)}
              </select>
            </div>
            <div>
              <label className="field-label">{t("bld.fStatus")} *</label>
              <select className="field-input" value={form.status}
                      onChange={(e) => up("status", e.target.value)} required>
                {BUILDING_STATUSES.map((s) =>
                  <option key={s.key} value={s.key}>
                    {s[currentLanguage()] || s.he}
                  </option>)}
              </select>
            </div>
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("bld.fContract")} *</label>
              <select className="field-input" value={form.contractStatus}
                      onChange={(e) => up("contractStatus", e.target.value)} required>
                {BUILDING_CONTRACT_STATUSES.map((s) =>
                  <option key={s.key} value={s.key}>
                    {s[currentLanguage()] || s.he}
                  </option>)}
              </select>
            </div>
            <div>
              <label className="field-label">{t("bld.fStartDate")}</label>
              <input className="field-input" type="date" value={form.startDate || ""}
                     onChange={(e) => up("startDate", e.target.value)} />
            </div>
          </div>
          <div>
            <label className="field-label">{t("bld.fNotes")}</label>
            <textarea className="field-input" rows={3} value={form.notes}
                      onChange={(e) => up("notes", e.target.value)} />
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn btn--light" onClick={onClose}>
              {t("bld.cancel")}
            </button>
            <button className="btn btn--primary" disabled={busy}>
              {t("bld.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
