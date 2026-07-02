import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useT } from "../i18n";
import { completeUserOnboarding } from "../services/profileService";
import { toastSuccess, toastError } from "../lib/toast";

/**
 * One-time profile completion screen.
 * Shown by App.jsx whenever the signed-in user has profileCompleted=false.
 *
 * Required: fullName, phone, buildingAddress, apartmentNumber
 * Optional: city, floor, entrance, notes
 *
 * On submit:
 *   - writes ONLY tenant-allowed fields (services/profileService
 *     enforces the whitelist server-side too).
 *   - sets profileCompleted=true so the user can use the app.
 *   - sets profilePendingApproval=true so admins see them in the
 *     "Pending approval" filter and can link them to a real building.
 */
export default function UserOnboarding({ onDone, onLogout }) {
  const t = useT();
  const { currentUser, userProfile, refreshUserProfile } = useAuth();

  const [form, setForm] = useState({
    fullName:        userProfile?.fullName        || "",
    phone:           userProfile?.phone           || "",
    buildingAddress: userProfile?.buildingAddress || "",
    city:            userProfile?.city            || "",
    apartmentNumber: userProfile?.apartmentNumber || userProfile?.apartment || "",
    floor:           userProfile?.floor           || "",
    entrance:        userProfile?.entrance        || "",
    notes:           userProfile?.notes           || "",
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy]     = useState(false);
  const [done, setDone]     = useState(false);

  const up = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim())        e.fullName = t("ob.required");
    if (!form.phone.trim())           e.phone = t("ob.required");
    if (!form.buildingAddress.trim()) e.buildingAddress = t("ob.required");
    if (!form.apartmentNumber.toString().trim())
      e.apartmentNumber = t("ob.required");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    if (!currentUser?.uid) { toastError("not signed in"); return; }
    setBusy(true);
    try {
      const updated = await completeUserOnboarding(currentUser.uid, form);
      await refreshUserProfile();
      setDone(true);
      toastSuccess(t("ob.savedTitle"));
      // small delay so the user sees the success card, then route home
      setTimeout(() => onDone?.(updated), 1400);
    } catch (err) {
      console.error("[onboarding] save failed", err);
      toastError(err?.message || "save failed");
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="page" style={{ maxWidth: 520, margin: "0 auto" }}>
        <div className="card" style={{
          padding: 26, textAlign: "center", marginTop: 24,
        }}>
          <div style={{ fontSize: 44, marginBottom: 6 }}>✅</div>
          <h1 style={{
            margin: 0, color: "var(--t-light)",
            fontSize: 22, fontWeight: 800, letterSpacing: "-0.01em",
          }}>{t("ob.savedTitle")}</h1>
          <p style={{ marginTop: 8, color: "var(--t-light-2)", fontSize: 14 }}>
            {t("ob.savedBody")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page" style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="page__head" style={{ marginBottom: 8 }}>
        <div>
          <h1 className="page__title">{t("ob.title")}</h1>
          <p className="page__lede">{t("ob.subtitle")}</p>
        </div>
      </div>

      {userProfile?.adminMessage && (
        <div className="card" style={{
          padding: "12px 14px", marginBottom: 12,
          background: "rgba(245,158,11,0.10)",
          border: "1px solid rgba(245,158,11,0.32)",
          color: "var(--t-light)",
        }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#fde68a",
                        marginBottom: 4 }}>
            ⚠️ {t("ob.adminMessage")}
          </div>
          <div style={{ fontSize: 13.5 }}>{userProfile.adminMessage}</div>
        </div>
      )}

      <form className="card form-grid" onSubmit={submit}
            style={{ padding: 18 }} noValidate>
        <Field label={t("ob.fullName") + " *"} err={errors.fullName}>
          <input className="field-input" value={form.fullName}
                 onChange={(e) => up("fullName", e.target.value)} />
        </Field>
        <Field label={t("ob.phone") + " *"} err={errors.phone}>
          <input className="field-input" type="tel" value={form.phone}
                 onChange={(e) => up("phone", e.target.value)}
                 placeholder="050-1234567" />
        </Field>
        <Field label={t("ob.buildingAddress") + " *"} err={errors.buildingAddress}>
          <input className="field-input" value={form.buildingAddress}
                 onChange={(e) => up("buildingAddress", e.target.value)}
                 placeholder="הרצל 100" />
        </Field>
        <div className="form-row-2">
          <Field label={t("ob.city")}>
            <input className="field-input" value={form.city}
                   onChange={(e) => up("city", e.target.value)} />
          </Field>
          <Field label={t("ob.apartmentNumber") + " *"} err={errors.apartmentNumber}>
            <input className="field-input" value={form.apartmentNumber}
                   onChange={(e) => up("apartmentNumber", e.target.value)} />
          </Field>
        </div>
        <div className="form-row-2">
          <Field label={t("ob.floor")}>
            <input className="field-input" value={form.floor}
                   onChange={(e) => up("floor", e.target.value)} />
          </Field>
          <Field label={t("ob.entrance")}>
            <input className="field-input" value={form.entrance}
                   onChange={(e) => up("entrance", e.target.value)} />
          </Field>
        </div>
        <Field label={t("ob.notes")}>
          <textarea className="field-input" rows={3} value={form.notes}
                    onChange={(e) => up("notes", e.target.value)} />
        </Field>

        <div style={{ display: "flex", gap: 8, justifyContent: "space-between",
                      marginTop: 4, flexWrap: "wrap" }}>
          <button type="button" className="btn btn--light" onClick={onLogout}>
            {t("nav.logout")}
          </button>
          <button className="btn btn--primary" disabled={busy}
                  style={{ minWidth: 180 }}>
            {busy ? "..." : t("ob.save")}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, err, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {err && <p className="field-error">{err}</p>}
    </div>
  );
}
