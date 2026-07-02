import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useT, LANGUAGES, currentLanguage, setLanguage } from "../i18n";
import { getBuildingById } from "../services/buildingService";
import {
  updateUserProfile as updateProfileFS,
  markProfilePendingApproval,
} from "../services/profileService";
import { ROLE_LABELS, ROLES } from "../lib/constants";
import { toastSuccess, toastError } from "../lib/toast";

/**
 * Tenant / committee / technician self-service profile.
 *
 * - Reads ALL profile fields from the live Firestore userProfile
 *   (passed in via the `user` prop from App).
 * - Allows the user to edit ONLY: fullName, phone, language.
 *   Anything else (role / buildingId / apartmentId) is admin-managed.
 */
export default function UserProfile({ user, onUpdated }) {
  const t = useT();
  const { currentUser, refreshUserProfile } = useAuth();

  const [building, setBuilding] = useState(null);
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!user?.buildingId) { setBuilding(null); return; }
      try {
        const b = await getBuildingById(user.buildingId);
        if (!cancel) setBuilding(b);
      } catch (_) { /* ignore */ }
    })();
    return () => { cancel = true; };
  }, [user?.buildingId]);

  const [form, setForm] = useState({
    fullName:        user?.fullName        || "",
    phone:           user?.phone           || "",
    language:        user?.language        || currentLanguage() || "he",
    buildingAddress: user?.buildingAddress || "",
    city:            user?.city            || "",
    apartmentNumber: user?.apartmentNumber || user?.apartment || "",
    floor:           user?.floor           || "",
    entrance:        user?.entrance        || "",
    notes:           user?.notes           || "",
  });
  const [busy, setBusy] = useState(false);

  const up = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Compare submitted building/apt fields against the previously
  // stored values — if any changed, we set profilePendingApproval.
  const buildingFieldsChanged = () => {
    const keys = ["buildingAddress","city","apartmentNumber","floor","entrance"];
    return keys.some((k) => (form[k] || "").trim() !== (user?.[k] || "").trim());
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!currentUser?.uid) return;
    setBusy(true);
    try {
      const u = await updateProfileFS(currentUser.uid, {
        fullName:        form.fullName.trim(),
        phone:           form.phone.trim(),
        language:        form.language,
        buildingAddress: form.buildingAddress.trim(),
        city:            form.city.trim(),
        apartmentNumber: form.apartmentNumber.toString().trim(),
        floor:           form.floor.trim(),
        entrance:        form.entrance.trim(),
        notes:           form.notes,
      });
      if (buildingFieldsChanged()) {
        await markProfilePendingApproval(currentUser.uid);
      }
      if (form.language && form.language !== currentLanguage()) {
        setLanguage(form.language);
      }
      await refreshUserProfile?.();
      onUpdated?.(u);
      toastSuccess(t("prof.savedOk") || "✓");
    } catch (err) {
      console.error("[profile] save failed", err);
      toastError(err?.message || "save failed");
    } finally { setBusy(false); }
  };

  const isTenant = (user?.role || ROLES.TENANT) === ROLES.TENANT;

  const initial = (user?.fullName || user?.email || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("prof.title")}</h1>
          <p className="page__lede">{t("prof.helperReal")}</p>
        </div>
      </div>

      <div className="card" style={{ padding: 22 }}>
        {/* Identity header */}
        <div style={{
          display: "flex", alignItems: "center", gap: 14,
          paddingBottom: 16, marginBottom: 16,
          borderBottom: "1px solid rgba(255,255,255,0.10)",
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18,
            background: "linear-gradient(135deg, var(--gold-2), var(--gold-3))",
            color: "#061b3a", fontWeight: 900, fontSize: 26,
            display: "grid", placeItems: "center",
            boxShadow: "0 8px 24px rgba(217,176,106,0.30)",
          }}>{initial}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: "var(--t-light)" }}>
              {user?.fullName || user?.email}
            </div>
            <div style={{ fontSize: 13, color: "var(--t-light-3)" }}>
              {user?.email}
            </div>
            <div style={{ marginTop: 4 }}>
              <span className="badge badge-soft">
                {ROLE_LABELS[user?.role] || user?.role}
              </span>
              {user?.provider === "google" && (
                <span className="badge badge-info" style={{ marginInlineStart: 6 }}>
                  Google
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Editable: fullName / phone / language */}
        <form className="form-grid" onSubmit={submit}>
          <div>
            <label className="field-label">{t("auth.fullName")}</label>
            <input className="field-input" value={form.fullName}
                   onChange={(e) => up("fullName", e.target.value)} />
          </div>
          <div>
            <label className="field-label">{t("auth.phone")}</label>
            <input className="field-input" type="tel"
                   value={form.phone}
                   onChange={(e) => up("phone", e.target.value)}
                   placeholder="050-1234567" />
          </div>
          <div>
            <label className="field-label">{t("prof.languageLabel")}</label>
            <select className="field-input" value={form.language}
                    onChange={(e) => up("language", e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.flag} {l.label}</option>
              ))}
            </select>
          </div>
          {/* Building / apartment block — editable for tenant,
              changes trigger admin pending-approval. */}
          {isTenant ? (
            <>
              <div style={{
                marginTop: 6, padding: "6px 0",
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}>
                <div style={{
                  fontSize: 12, color: "var(--t-light-3)",
                  fontWeight: 700, margin: "12px 0 8px",
                  textTransform: "uppercase",
                }}>
                  {t("dash.myBuilding")}
                </div>
              </div>
              <div>
                <label className="field-label">{t("ob.buildingAddress")}</label>
                <input className="field-input" value={form.buildingAddress}
                       onChange={(e) => up("buildingAddress", e.target.value)} />
              </div>
              <div className="form-row-2">
                <div>
                  <label className="field-label">{t("ob.city")}</label>
                  <input className="field-input" value={form.city}
                         onChange={(e) => up("city", e.target.value)} />
                </div>
                <div>
                  <label className="field-label">{t("ob.apartmentNumber")}</label>
                  <input className="field-input" value={form.apartmentNumber}
                         onChange={(e) => up("apartmentNumber", e.target.value)} />
                </div>
              </div>
              <div className="form-row-2">
                <div>
                  <label className="field-label">{t("ob.floor")}</label>
                  <input className="field-input" value={form.floor}
                         onChange={(e) => up("floor", e.target.value)} />
                </div>
                <div>
                  <label className="field-label">{t("ob.entrance")}</label>
                  <input className="field-input" value={form.entrance}
                         onChange={(e) => up("entrance", e.target.value)} />
                </div>
              </div>
              <div>
                <label className="field-label">{t("ob.notes")}</label>
                <textarea className="field-input" rows={3} value={form.notes}
                          onChange={(e) => up("notes", e.target.value)} />
              </div>
              <p style={{
                fontSize: 12, color: "var(--t-light-3)", marginTop: -4,
              }}>
                ⓘ {t("ob.editChangeNote")}
              </p>
            </>
          ) : null}

          <button className="btn btn--primary btn--block" disabled={busy}>
            {t("prof.saveBtn")}
          </button>
        </form>

        {/* Read-only summary of admin-assigned linkage. */}
        <div style={{
          marginTop: 18, padding: "14px 16px",
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.10)",
          borderRadius: 14,
        }}>
          <div style={{ fontSize: 12, color: "var(--t-light-3)",
                        fontWeight: 700, marginBottom: 8, textTransform: "uppercase" }}>
            {t("dash.myBuilding")}
          </div>
          <dl style={{ display: "grid", rowGap: 6, margin: 0 }}>
            <RowKV k={t("auth.buildingAddress")}
                   v={building?.name || building?.address ||
                      user?.buildingAddress || "—"} />
            <RowKV k={t("auth.apartment")}
                   v={user?.apartmentNumber || user?.apartment || "—"} />
            <RowKV k={t("dash.mgmtCompany")} v="AR FAMILY GROUP" />
          </dl>
          <p style={{ marginTop: 10, marginBottom: 0,
                      fontSize: 12, color: "var(--t-light-3)" }}>
            🔒 {t("prof.cannotChange")}
          </p>
        </div>
      </div>
    </div>
  );
}

function RowKV({ k, v }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13.5 }}>
      <dt style={{ color: "var(--t-light-3)", margin: 0 }}>{k}</dt>
      <dd style={{ color: "var(--t-light)", margin: 0, fontWeight: 700 }}>{v}</dd>
    </div>
  );
}
