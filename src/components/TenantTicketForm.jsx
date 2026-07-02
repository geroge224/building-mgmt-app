import { useState } from "react";
import { CATEGORIES, CATEGORY_ICONS } from "../lib/constants";
import { addTicket, nextTicketId } from "../lib/storage";
import { upsertBuilding } from "../lib/buildings";
import { logActivity } from "../lib/activity";
import { toastSuccess, toastWarn } from "../lib/toast";
import { useT, tCategory, tPriority } from "../i18n";

const PHONE_RE = /^0\d{1,2}-?\d{7}$/;
const URGENCY = [
  { key: "רגיל",  icon: "🟢", chipClass: "urg-chip--normal"    },
  { key: "דחוף",  icon: "🟠", chipClass: "urg-chip--urgent"    },
  { key: "חירום", icon: "🚨", chipClass: "urg-chip--emergency" },
];
const TOTAL = 6;

export default function TenantTicketForm({ user, onSubmitted, initialCategory = "" }) {
  const t = useT();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    apartment: user?.apartment || user?.apartmentNumber || "",
    buildingAddress: user?.buildingAddress || "",
    category: initialCategory || "",
    priority: "רגיל",
    notes: "",
    imageDataUrl: "",
  });
  const [errors, setErrors] = useState({});
  const [imagePreview, setImagePreview] = useState("");

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toastWarn(t("form.errImageTooBig"));
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      update("imageDataUrl", r.result);
      setImagePreview(r.result);
    };
    r.readAsDataURL(file);
  };

  const canAdvance = () => {
    if (step === 0) return !!form.category;
    if (step === 4) {
      const e = {};
      if (!form.fullName.trim()) e.fullName = t("form.errRequired");
      if (!form.phone.trim()) e.phone = t("form.errRequired");
      else if (!PHONE_RE.test(form.phone.trim())) e.phone = t("form.errPhone");
      if (!form.apartment.trim()) e.apartment = t("form.errRequired");
      if (!form.buildingAddress.trim()) e.buildingAddress = t("form.errRequired");
      setErrors(e);
      return Object.keys(e).length === 0;
    }
    return true;
  };

  const next = () => {
    if (!canAdvance()) return;
    if (step < TOTAL - 1) setStep(step + 1);
  };
  const back = () => setStep(Math.max(0, step - 1));

  const handleSubmit = (ev) => {
    ev?.preventDefault?.();
    if (!canAdvance()) return;
    const building = upsertBuilding({
      name: form.buildingAddress,
      address: form.buildingAddress,
    });
    // If admin hasn't linked this tenant to a real building yet,
    // mark the ticket for admin building-assignment so it shows up
    // in the admin pending queue instead of attaching to a fake id.
    const adminLinkedBId = user?.buildingId || "";
    const pendingBuildingAssignment = !adminLinkedBId;
    const ticket = {
      id: nextTicketId(),
      createdAt: new Date().toISOString(),
      status: "פתוח",
      managerNotes: "",
      userId: user?.id || null,
      userEmail: user?.email || "",
      buildingId: adminLinkedBId || building?.id || null,
      pendingBuildingAssignment,
      assignedTechnicianId: null,
      assignedTechnicianName: "",
      assignedTechnicianEmail: "",
      ...form,
    };
    addTicket(ticket);
    logActivity({ user, action: "ticket created", target: ticket.id,
                  meta: { category: ticket.category, priority: ticket.priority } });
    toastSuccess(t("form.openedToast"));
    onSubmitted(ticket);
  };

  const titles = [
    [t("wiz.s1Title"), t("wiz.s1Lede")],
    [t("wiz.s2Title"), t("wiz.s2Lede")],
    [t("wiz.s3Title"), t("wiz.s3Lede")],
    [t("wiz.s4Title"), t("wiz.s4Lede")],
    [t("wiz.s5Title"), t("wiz.s5Lede")],
    [t("wiz.s6Title"), t("wiz.s6Lede")],
  ];
  const [h, lede] = titles[step];

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{h}</h1>
          <p className="page__lede">{lede}</p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="wiz-steps" aria-label={t("wiz.step", { n: step + 1, total: TOTAL })}>
        {Array.from({ length: TOTAL }).map((_, i) => (
          <span key={i} className={`wiz-dot ${i === step ? "is-active" : ""} ${i < step ? "is-done" : ""}`} />
        ))}
      </div>
      <div className="wiz-step-text">{t("wiz.step", { n: step + 1, total: TOTAL })}</div>

      <div className="card wiz-card">
        {step === 0 && (
          <>
            <div className="cat-grid">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c}
                  className={`cat-chip ${form.category === c ? "cat-chip--active" : ""}`}
                  onClick={() => update("category", c)}
                  aria-pressed={form.category === c}
                >
                  <span className="cat-chip__icon">{CATEGORY_ICONS[c]}</span>
                  <span className="cat-chip__lbl">{tCategory(c)}</span>
                  {form.category === c && (
                    <span className="cat-chip__check" aria-hidden="true">✓</span>
                  )}
                </button>
              ))}
            </div>
            {!form.category && (
              <p style={{
                marginTop: 12, color: "var(--t-dark-3)",
                fontSize: 13, textAlign: "center", fontWeight: 600,
              }}>{t("wiz.pickCategoryFirst")}</p>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <div className="urg-grid">
              {URGENCY.map((u) => (
                <button
                  type="button"
                  key={u.key}
                  className={`urg-chip ${u.chipClass} ${form.priority === u.key ? "urg-chip--active" : ""}`}
                  onClick={() => update("priority", u.key)}
                >
                  <span className="urg-chip__icon">{u.icon}</span>
                  <span>{tPriority(u.key)}</span>
                </button>
              ))}
            </div>
            {form.priority === "חירום" && (
              <div className="emergency-banner" role="alert">
                <span className="emergency-banner__icon">🚨</span>
                <span>{t("wiz.emergency")}</span>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <div>
            <textarea
              className="field-textarea"
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder={t("form.placeholders.notes")}
              style={{ minHeight: 160 }}
              autoFocus
            />
          </div>
        )}

        {step === 3 && (
          <div>
            <label className="upload">
              <div className="upload__icon">📷</div>
              <div className="upload__title">{t("form.uploadTitle")}</div>
              <div className="upload__hint">{t("form.uploadHint")}</div>
              <input type="file" accept="image/*" capture="environment" onChange={handleImage} />
            </label>
            {imagePreview && (
              <div className="upload-preview">
                <img src={imagePreview} alt="" />
              </div>
            )}
            {!imagePreview && (
              <p style={{ textAlign: "center", color: "var(--t-dark-3)",
                          marginTop: 10, fontSize: 13 }}>
                {t("wiz.s4Skip")}
              </p>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="form-grid">
            <dl className="kv">
              <dt>{t("form.category")}</dt>
              <dd>{CATEGORY_ICONS[form.category]} {tCategory(form.category)}</dd>
              <dt>{t("form.priority")}</dt>
              <dd>{tPriority(form.priority)}</dd>
              {form.notes && (<><dt>{t("form.notes")}</dt><dd style={{ whiteSpace: "pre-wrap" }}>{form.notes}</dd></>)}
              <dt>{t("auth.fullName")}</dt><dd>{form.fullName}</dd>
              <dt>{t("auth.phone")}</dt><dd>{form.phone}</dd>
              <dt>{t("auth.apartment")}</dt><dd>{form.apartment}</dd>
              <dt>{t("auth.buildingAddress")}</dt><dd>{form.buildingAddress}</dd>
            </dl>
            {imagePreview && (
              <div className="upload-preview">
                <img src={imagePreview} alt="" />
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="form-grid">
            <div>
              <label className="field-label">{t("auth.fullName")} *</label>
              <input className="field-input" value={form.fullName}
                     onChange={(e) => update("fullName", e.target.value)} />
              {errors.fullName && <p className="field-error">{errors.fullName}</p>}
            </div>
            <div className="form-row-2">
              <div>
                <label className="field-label">{t("auth.phone")} *</label>
                <input className="field-input" type="tel" inputMode="tel"
                       placeholder={t("form.placeholders.phone")}
                       value={form.phone}
                       onChange={(e) => update("phone", e.target.value)} />
                {errors.phone && <p className="field-error">{errors.phone}</p>}
              </div>
              <div>
                <label className="field-label">{t("auth.apartment")} *</label>
                <input className="field-input" value={form.apartment}
                       onChange={(e) => update("apartment", e.target.value)} />
                {errors.apartment && <p className="field-error">{errors.apartment}</p>}
              </div>
            </div>
            <div>
              <label className="field-label">{t("auth.buildingAddress")} *</label>
              <input className="field-input"
                     placeholder={t("form.placeholders.address")}
                     value={form.buildingAddress}
                     onChange={(e) => update("buildingAddress", e.target.value)} />
              {errors.buildingAddress && <p className="field-error">{errors.buildingAddress}</p>}
            </div>
          </div>
        )}
      </div>

      <div className="wiz-actions">
        <button
          type="button"
          className="btn btn--light"
          onClick={back}
          disabled={step === 0}
        >← {t("wiz.back")}</button>

        {step < TOTAL - 1 ? (
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={next}
            disabled={!form.category && step === 0}
          >{t("wiz.next")} →</button>
        ) : (
          <button
            type="button"
            className="btn btn--primary btn--block btn--xl"
            onClick={handleSubmit}
          >{t("wiz.confirmSubmit")} ✓</button>
        )}
      </div>
    </div>
  );
}
