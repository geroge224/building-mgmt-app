import { useEffect, useMemo, useState } from "react";
import {
  getUsers, getUsersByBuilding, updateUserRole, assignUserToBuilding,
  assignUserToApartment, setUserActive, invitePendingUser, patchUser,
} from "../services/userService";
import {
  getBuildings, createBuilding,
  assignUserToBuilding as assignUserToBuildingUnified,
  removeUserFromBuilding,
} from "../services/buildingService";
import {
  approveUserProfile, requestProfileCorrection, suggestBuildingsForUser,
} from "../services/profileService";
import { useT, useLang } from "../i18n";
import { ROLE_OPTIONS } from "../lib/constants";
import { toastSuccess, toastError } from "../lib/toast";

/**
 * Users & Permissions admin page.
 * - Firestore-backed.
 * - Admin can set role / building / apartment / active status.
 * - Admin can invite by email (pending profile, picked up on register).
 *
 * Props:
 *   scope             "all" | "building"
 *   scopeBuildingId   When scope === "building", limits to that building.
 */
export default function UsersAdmin({
  scope = "all", scopeBuildingId = "", onGotoBuildings,
}) {
  const t = useT();
  useLang();

  const [users, setUsers]         = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading]     = useState(true);

  const [query, setQuery]         = useState("");
  const [fRole, setFRole]         = useState("");
  const [fBuilding, setFBuilding] = useState(scopeBuildingId);
  const [fActive, setFActive]     = useState("");
  const [fPending, setFPending]   = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [reviewUser, setReviewUser] = useState(null);
  const [assignUser, setAssignUser] = useState(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const [us, bs] = await Promise.all([
        scope === "building" ? getUsersByBuilding(scopeBuildingId) : getUsers(),
        getBuildings(),
      ]);
      setUsers(us);
      setBuildings(bs);
    } catch (err) {
      console.error("[Users] load failed", err);
      toastError("שגיאה בטעינת משתמשים");
    } finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, [scope, scopeBuildingId]);

  const buildingName  = (id) => buildings.find((b) => b.id === id)?.name || "—";
  const buildingLabel = (b) => {
    if (!b) return "—";
    const head = b.name || b.address || "—";
    const tail = [b.address && b.address !== b.name ? b.address : null,
                  b.city].filter(Boolean).join(", ");
    return tail ? `${head} — ${tail}` : head;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (fPending && !u.profilePendingApproval) return false;
      if (fRole     && u.role !== fRole) return false;
      if (fBuilding && u.buildingId !== fBuilding) return false;
      if (fActive === "active"   && !u.isActive) return false;
      if (fActive === "inactive" &&  u.isActive) return false;
      if (!q) return true;
      return [u.fullName, u.email, u.phone, u.apartmentNumber,
              u.buildingAddress, buildingName(u.buildingId)]
        .some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [users, query, fRole, fBuilding, fActive, fPending, buildings]);

  const pendingCount = useMemo(
    () => users.filter((u) => u.profilePendingApproval).length, [users]);

  /* ------- mutations ------- */
  const onRole = async (uid, role) => {
    const u = users.find((x) => x.id === uid);
    if (u?.role === "admin" && role !== "admin") {
      if (!confirm(`להוריד למשתמש "${u.fullName || u.email}" את הרשאות מנהל המערכת?`))
        return;
    }
    try { await updateUserRole(uid, role); toastSuccess("✓"); refresh(); }
    catch (err) { toastError(err?.message); }
  };
  const onBuilding = async (uid, bid) => {
    try {
      // Find the user we're patching to derive their current role.
      const u = users.find((x) => x.id === uid);
      const oldBid = u?.buildingId || "";
      // 1) unlink from previous building if it had one.
      if (oldBid && oldBid !== bid) {
        try { await removeUserFromBuilding(oldBid, uid); } catch (_) {}
      }
      // 2) link to the new building under the user's existing role.
      if (bid) {
        const role = u?.role || "tenant";
        await assignUserToBuildingUnified(bid, uid, role,
          role === "tenant"
            ? { apartmentNumber: u?.apartmentNumber || "",
                floor: u?.floor || "", entrance: u?.entrance || "" }
            : {});
      } else {
        await assignUserToBuilding(uid, ""); // legacy clear
      }
      toastSuccess("✓"); refresh();
    } catch (err) { toastError(err?.message); }
  };
  const onApartment = async (uid, num) => {
    try { await assignUserToApartment(uid, "", num); toastSuccess("✓"); refresh(); }
    catch (err) { toastError(err?.message); }
  };
  const onActive = async (uid, active) => {
    try { await setUserActive(uid, active); toastSuccess("✓"); refresh(); }
    catch (err) { toastError(err?.message); }
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">
            {scope === "building" ? t("bld.tabs.tenants") : t("users.title")}
          </h1>
          <p className="page__lede">
            {filtered.length} / {users.length} · {t("users.lede")}
          </p>
        </div>
        {scope !== "building" && (
          <button className="btn btn--primary" onClick={() => setInviteOpen(true)}>
            {t("users.invite")}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16, padding: 14 }}>
        <div style={{ display: "grid", gap: 10,
                      gridTemplateColumns: "minmax(180px,1fr) 1fr 1fr 1fr" }}>
          <input className="field-input"
                 placeholder="🔍 חיפוש לפי שם, אימייל, טלפון..."
                 value={query}
                 onChange={(e) => setQuery(e.target.value)} />
          <select className="field-input" value={fRole}
                  onChange={(e) => setFRole(e.target.value)}>
            <option value="">{t("users.filterRole")}</option>
            {ROLE_OPTIONS.map((o) =>
              <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select className="field-input" value={fBuilding}
                  disabled={scope === "building"}
                  onChange={(e) => setFBuilding(e.target.value)}>
            <option value="">{t("users.filterBuilding")}</option>
            {buildings.map((b) =>
              <option key={b.id} value={b.id}>{b.name || b.address}</option>)}
          </select>
          <select className="field-input" value={fActive}
                  onChange={(e) => setFActive(e.target.value)}>
            <option value="">{t("users.filterActive")}</option>
            <option value="active">{t("users.active")}</option>
            <option value="inactive">{t("users.inactive")}</option>
          </select>
        </div>
        <div style={{ marginTop: 10 }}>
          <button type="button"
                  onClick={() => setFPending((v) => !v)}
                  className={`btn ${fPending ? "btn--primary" : "btn--light"}`}
                  style={{ padding: "8px 14px", fontSize: 13 }}>
            🕓 {t("admUsr.pendingFilter")} {pendingCount > 0 && `(${pendingCount})`}
          </button>
        </div>
      </div>

      {/* Table on desktop, cards on mobile */}
      <table className="tbl">
        <thead>
          <tr>
            <th>שם</th>
            <th>אימייל</th>
            <th>טלפון</th>
            <th>{t("users.role")}</th>
            <th>{t("users.assignBuilding")}</th>
            <th>{t("users.active")}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr><td colSpan={7} style={{ textAlign: "center", padding: 24 }}>…</td></tr>
          )}
          {!loading && filtered.map((u) => {
            const b = buildings.find((x) => x.id === u.buildingId);
            return (
            <tr key={u.id} style={!u.isActive ? { opacity: 0.55 } : null}>
              <td data-label="שם" style={{ fontWeight: 700 }}>
                {u.fullName}
                {!u.isActive && <span className="badge badge-slate"
                                      style={{ marginInlineStart: 6 }}>
                  {t("users.inactive")}</span>}
                {u.profilePendingApproval && (
                  <span className="badge badge-warn"
                        style={{ marginInlineStart: 6 }}>
                    🕓 {t("admUsr.pendingFilter")}
                  </span>
                )}
              </td>
              <td data-label="אימייל">{u.email}</td>
              <td data-label="טלפון">{u.phone || "—"}</td>
              <td data-label={t("users.role")}>
                <select className="field-input" style={{ padding: "6px 10px", fontSize: 13 }}
                        value={u.role || "tenant"}
                        onChange={(e) => onRole(u.id, e.target.value)}>
                  {ROLE_OPTIONS.map((o) =>
                    <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </td>
              <td data-label={t("users.assignBuilding")}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6,
                              alignItems: "stretch" }}>
                  {b ? (
                    <div style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.10)",
                      borderRadius: 12, padding: "8px 10px",
                      color: "var(--t-light)", fontSize: 13,
                    }}>
                      🏢 <b>{b.name || b.address}</b>
                      {b.city ? <span style={{ color: "var(--t-light-3)" }}>{" — "}{b.city}</span> : null}
                      {u.apartmentNumber && (
                        <div style={{ fontSize: 12, color: "var(--t-light-3)", marginTop: 2 }}>
                          🚪 דירה {u.apartmentNumber}
                          {u.floor    ? ` · קומה ${u.floor}` : ""}
                          {u.entrance ? ` · כניסה ${u.entrance}` : ""}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span style={{ color: "var(--t-light-3)", fontSize: 12.5 }}>
                      🏚 {t("admUsr.noBuilding")}
                    </span>
                  )}
                  <button className="btn btn--light"
                          style={{ padding: "6px 10px", fontSize: 12 }}
                          onClick={() => setAssignUser(u)}>
                    {b ? "✎ " + t("admUsr.changeBuilding")
                       : "🏢 " + t("users.assignBuilding")}
                  </button>
                </div>
              </td>
              <td data-label={t("users.active")}>
                <span className={`badge ${u.isActive ? "badge-success" : "badge-slate"}`}>
                  {u.isActive ? t("users.active") : t("users.inactive")}
                </span>
              </td>
              <td>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {u.profilePendingApproval && (
                    <button className="btn btn--primary"
                            style={{ padding: "6px 10px", fontSize: 12 }}
                            onClick={() => setReviewUser(u)}>
                      🕓 {t("admUsr.approve")}
                    </button>
                  )}
                  <button className="btn btn--light"
                          style={{ padding: "6px 10px", fontSize: 12 }}
                          onClick={() => onActive(u.id, !u.isActive)}>
                    {u.isActive ? t("users.deactivate") : t("users.activate")}
                  </button>
                </div>
              </td>
            </tr>
            );
          })}
          {!loading && filtered.length === 0 && (
            <tr><td colSpan={7} style={{ textAlign: "center",
                                          color: "var(--t-light-3)", padding: 24 }}>
              לא נמצאו משתמשים
            </td></tr>
          )}
        </tbody>
      </table>

      {inviteOpen && (
        <InviteUserModal
          buildings={buildings}
          onClose={() => setInviteOpen(false)}
          onSaved={() => { setInviteOpen(false); refresh(); }}
        />
      )}

      {reviewUser && (
        <ReviewUserModal
          user={reviewUser}
          buildings={buildings}
          onClose={() => setReviewUser(null)}
          onDone={() => { setReviewUser(null); refresh(); }}
        />
      )}

      {assignUser && (
        <AssignBuildingModal
          user={assignUser}
          buildings={buildings}
          onGotoBuildings={onGotoBuildings}
          onClose={() => setAssignUser(null)}
          onDone={() => { setAssignUser(null); refresh(); }}
        />
      )}
    </div>
  );
}

/* =============================================================
   AssignBuildingModal — focused, mobile-first flow:
   pick a building (formatted "name — address, city"), choose role,
   add apartment fields if tenant, save in a single batch.
   Shows a clear empty state with a "create your first building"
   CTA when no buildings exist yet.
   ============================================================= */
function AssignBuildingModal({ user, buildings, onGotoBuildings, onClose, onDone }) {
  const t = useT();
  const [buildingId, setBuildingId] = useState(user.buildingId || "");
  const [role, setRole]             = useState(
    user.role === "admin" ? "admin"
  : user.role === "committee" ? "committee"
  : user.role === "technician" ? "technician" : "tenant");
  const [apartmentNumber, setAptNum] = useState(user.apartmentNumber || "");
  const [floor, setFloor]            = useState(user.floor || "");
  const [entrance, setEntrance]      = useState(user.entrance || "");
  const [busy, setBusy]              = useState(false);

  const noBuildings = buildings.length === 0;

  const submit = async () => {
    if (!buildingId) { toastError(t("admUsr.errNoBuilding")); return; }
    if (role === "tenant" && !apartmentNumber.trim()) {
      toastError(t("ob.apartmentNumber") + " *"); return;
    }
    if (user.role === "admin" && role !== "admin") {
      if (!confirm(`להוריד למשתמש "${user.fullName || user.email}" את הרשאות מנהל המערכת?`))
        return;
    }
    setBusy(true);
    try {
      // Unlink from previous building (if changing buildings).
      if (user.buildingId && user.buildingId !== buildingId) {
        try { await removeUserFromBuilding(user.buildingId, user.id); } catch (_) {}
      }
      if (role === "admin") {
        // Admin: don't touch role; just attach building.
        await assignUserToBuildingUnified(buildingId, user.id, "tenant", {}, {});
      } else {
        await assignUserToBuildingUnified(buildingId, user.id, role,
          role === "tenant"
            ? { apartmentNumber, floor, entrance }
            : {});
      }
      toastSuccess(t("admUsr.assignedOk"));
      onDone?.();
    } catch (err) {
      console.error("[Users] assign failed", err);
      toastError(t("admUsr.assignedErr"));
    } finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t("users.assignBuilding")}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>
        <div style={{ padding: 16, display: "grid", gap: 14 }}>
          {/* User summary */}
          <div className="list-card" style={{ padding: 12 }}>
            <div style={{ fontWeight: 800, color: "var(--t-light)" }}>
              {user.fullName || user.email}
            </div>
            <div style={{ fontSize: 12, color: "var(--t-light-3)" }}>
              {user.email} · {user.phone || "—"}
            </div>
          </div>

          {noBuildings ? (
            /* Empty state — no buildings yet */
            <div className="card" style={{
              padding: 18, textAlign: "center",
              background: "rgba(217,176,106,0.10)",
              border: "1px solid rgba(217,176,106,0.32)",
            }}>
              <div style={{ fontSize: 32, marginBottom: 6 }}>🏗️</div>
              <div style={{ fontWeight: 800, color: "var(--t-light)" }}>
                {t("admUsr.emptyBldTitle")}
              </div>
              <p style={{ marginTop: 6, color: "var(--t-light-2)", fontSize: 13.5 }}>
                {t("admUsr.emptyBldBody")}
              </p>
              <button className="btn btn--primary"
                      style={{ marginTop: 8 }}
                      onClick={() => { onClose?.(); onGotoBuildings?.(); }}>
                🏢 {t("admUsr.createFirstBld")}
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="field-label">{t("users.assignBuilding")} *</label>
                <select className="field-input" value={buildingId}
                        onChange={(e) => setBuildingId(e.target.value)}>
                  <option value="">—</option>
                  {buildings.map((b) => {
                    const tail = [b.address && b.address !== b.name ? b.address : null,
                                  b.city].filter(Boolean).join(", ");
                    return (
                      <option key={b.id} value={b.id}>
                        {(b.name || b.address || "—")}{tail ? ` — ${tail}` : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="field-label">{t("bld.roleInBuilding")}</label>
                <select className="field-input" value={role}
                        onChange={(e) => setRole(e.target.value)}>
                  <option value="tenant">דייר</option>
                  <option value="committee">ועד בית</option>
                  <option value="technician">טכנאי</option>
                  <option value="admin">מנהל מערכת</option>
                </select>
              </div>

              {role === "tenant" && (
                <>
                  <div className="form-row-2">
                    <div>
                      <label className="field-label">{t("ob.apartmentNumber")} *</label>
                      <input className="field-input" value={apartmentNumber}
                             onChange={(e) => setAptNum(e.target.value)} />
                    </div>
                    <div>
                      <label className="field-label">{t("ob.floor")}</label>
                      <input className="field-input" value={floor}
                             onChange={(e) => setFloor(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="field-label">{t("ob.entrance")}</label>
                    <input className="field-input" value={entrance}
                           onChange={(e) => setEntrance(e.target.value)} />
                  </div>
                </>
              )}

              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button className="btn btn--light" onClick={onClose}>
                  {t("bld.cancel")}
                </button>
                <button className="btn btn--primary"
                        disabled={busy || !buildingId
                          || (role === "tenant" && !apartmentNumber.trim())}
                        onClick={submit}>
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
   Review / approve a pending user.
   Suggests building matches based on the address they typed,
   lets admin link to one, create a new building from the address,
   or send a correction request back to the user.
   ============================================================= */
function ReviewUserModal({ user, buildings, onClose, onDone }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [aptNumber, setAptNumber] = useState(user.apartmentNumber || "");
  const [chosenBId, setChosenBId] = useState(user.buildingId || "");
  const [corrMsg, setCorrMsg]     = useState("");

  const suggestions = useMemo(
    () => suggestBuildingsForUser(user, buildings), [user, buildings]);

  const approveWith = async (buildingId) => {
    setBusy(true);
    try {
      await approveUserProfile(user.id, {
        buildingId: buildingId || "",
        apartmentNumber: aptNumber || "",
      });
      if (buildingId) {
        // also flip the user's denormalized buildingId field
        try { await assignUserToBuilding(user.id, buildingId); } catch (_) {}
      }
      toastSuccess(t("admUsr.markedApproved"));
      onDone?.();
    } catch (err) { toastError(err?.message || "approve failed"); }
    finally { setBusy(false); }
  };

  const createAndLink = async () => {
    if (!user.buildingAddress?.trim()) {
      toastError("user has no buildingAddress"); return;
    }
    setBusy(true);
    try {
      const b = await createBuilding({
        name: user.buildingAddress,
        address: user.buildingAddress,
        city: user.city || "",
      });
      await approveWith(b.id);
    } catch (err) { toastError(err?.message || "create failed"); }
    finally { setBusy(false); }
  };

  const sendCorrection = async () => {
    setBusy(true);
    try {
      await requestProfileCorrection(user.id, corrMsg);
      toastSuccess(t("admUsr.markedCorr"));
      onDone?.();
    } catch (err) { toastError(err?.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t("admUsr.reviewTitle")}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>

        <div style={{ padding: 16, display: "grid", gap: 14 }}>
          <p style={{ margin: 0, color: "var(--t-light-2)" }}>
            {t("admUsr.reviewSub")}
          </p>

          {/* User detail card */}
          <div className="list-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 800, color: "var(--t-light)" }}>
              {user.fullName || user.email}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--t-light-3)" }}>
              {user.email} · {user.phone || "—"}
            </div>
            <div style={{ marginTop: 6, fontSize: 13, color: "var(--t-light)" }}>
              📍 {user.buildingAddress || "—"}
              {user.city ? `, ${user.city}` : ""}
            </div>
            <div style={{ fontSize: 13, color: "var(--t-light-2)" }}>
              🚪 דירה {user.apartmentNumber || "—"}
              {user.floor    ? ` · קומה ${user.floor}` : ""}
              {user.entrance ? ` · כניסה ${user.entrance}` : ""}
            </div>
            {user.notes && (
              <p style={{ marginTop: 6, marginBottom: 0,
                          color: "var(--t-light-2)", fontSize: 13 }}>
                📝 {user.notes}
              </p>
            )}
          </div>

          {/* Apartment number override */}
          <div>
            <label className="field-label">{t("ob.apartmentNumber")}</label>
            <input className="field-input" value={aptNumber}
                   onChange={(e) => setAptNumber(e.target.value)} />
          </div>

          {/* Suggestions */}
          <div>
            <div style={{ fontSize: 12, color: "var(--t-light-3)",
                          fontWeight: 700, textTransform: "uppercase",
                          marginBottom: 6 }}>
              {t("admUsr.suggestBuilding")}
            </div>
            {suggestions.length === 0 ? (
              <p style={{ margin: 0, color: "var(--t-light-3)", fontSize: 13 }}>
                {t("admUsr.noSuggestions")}
              </p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {suggestions.map((s) => (
                  <div key={s.building.id} className="list-card"
                       style={{ padding: 12, display: "flex", gap: 10,
                                alignItems: "center" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, color: "var(--t-light)" }}>
                        {s.building.name || s.building.address}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--t-light-3)" }}>
                        {s.building.address}{s.building.city ? `, ${s.building.city}` : ""}
                        {" · "}{Math.round(s.score * 100)}%
                      </div>
                    </div>
                    <button className="btn btn--primary"
                            style={{ padding: "6px 12px", fontSize: 12 }}
                            disabled={busy}
                            onClick={() => approveWith(s.building.id)}>
                      {t("admUsr.linkBuilding")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Manual building dropdown */}
          <div>
            <label className="field-label">{t("users.assignBuilding")}</label>
            <select className="field-input" value={chosenBId}
                    onChange={(e) => setChosenBId(e.target.value)}>
              <option value="">—</option>
              {buildings.map((b) =>
                <option key={b.id} value={b.id}>{b.name || b.address}</option>)}
            </select>
          </div>

          {/* Correction message */}
          <div>
            <label className="field-label">{t("admUsr.corrPrompt")}</label>
            <textarea className="field-input" rows={2} value={corrMsg}
                      onChange={(e) => setCorrMsg(e.target.value)} />
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap",
                        justifyContent: "space-between" }}>
            <button className="btn btn--danger" disabled={busy}
                    onClick={sendCorrection}>
              ✋ {t("admUsr.requestCorr")}
            </button>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn--light" disabled={busy}
                      onClick={createAndLink}>
                ➕ {t("admUsr.createBuilding")}
              </button>
              <button className="btn btn--primary" disabled={busy}
                      onClick={() => approveWith(chosenBId)}>
                ✓ {t("admUsr.approve")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Inline editor for apartment # — saves on blur / Enter. */
function ApartmentInline({ value, onSave }) {
  const [v, setV] = useState(value || "");
  useEffect(() => setV(value || ""), [value]);
  return (
    <input className="field-input" style={{ padding: "6px 10px", fontSize: 13, width: 80 }}
           value={v}
           onChange={(e) => setV(e.target.value)}
           onBlur={() => { if (v !== value) onSave(v); }}
           onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
  );
}

function InviteUserModal({ buildings, onClose, onSaved }) {
  const t = useT();
  const [form, setForm] = useState({
    email: "", fullName: "", phone: "",
    role: "tenant", buildingId: "", apartmentNumber: "",
  });
  const [busy, setBusy] = useState(false);
  const up = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) { toastError("Email required"); return; }
    setBusy(true);
    try { await invitePendingUser(form); toastSuccess("✓"); onSaved?.(); }
    catch (err) { toastError(err?.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t("users.inviteTitle")}</h2>
          <button className="btn btn--light" onClick={onClose}
                  style={{ padding: "6px 12px" }}>✕</button>
        </div>
        <form className="form-grid" onSubmit={submit} style={{ padding: 16 }}>
          <p style={{ fontSize: 12.5, color: "var(--t-light-3)", marginTop: -4 }}>
            {t("users.inviteNote")}
          </p>
          <div>
            <label className="field-label">אימייל *</label>
            <input className="field-input" type="email" required
                   value={form.email}
                   onChange={(e) => up("email", e.target.value)} />
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">שם מלא</label>
              <input className="field-input" value={form.fullName}
                     onChange={(e) => up("fullName", e.target.value)} />
            </div>
            <div>
              <label className="field-label">טלפון</label>
              <input className="field-input" value={form.phone}
                     onChange={(e) => up("phone", e.target.value)} />
            </div>
          </div>
          <div className="form-row-2">
            <div>
              <label className="field-label">{t("users.role")}</label>
              <select className="field-input" value={form.role}
                      onChange={(e) => up("role", e.target.value)}>
                {ROLE_OPTIONS.map((o) =>
                  <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">{t("users.assignBuilding")}</label>
              <select className="field-input" value={form.buildingId}
                      onChange={(e) => up("buildingId", e.target.value)}>
                <option value="">—</option>
                {buildings.map((b) =>
                  <option key={b.id} value={b.id}>{b.name || b.address}</option>)}
              </select>
            </div>
          </div>
          {form.role === "tenant" && (
            <div>
              <label className="field-label">{t("users.assignApartment")}</label>
              <input className="field-input" value={form.apartmentNumber}
                     onChange={(e) => up("apartmentNumber", e.target.value)} />
            </div>
          )}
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
