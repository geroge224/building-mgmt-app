import { useState } from "react";
import { completeInspection } from "../lib/inspections";
import { toastSuccess, toastWarn } from "../lib/toast";
import { useT } from "../i18n";

export default function InspectionCompleteModal({ user, inspection, onClose, onCompleted }) {
  const t = useT();
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState("");

  const handlePhoto = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toastWarn(t("modal.errBigImage")); return; }
    const r = new FileReader();
    r.onload = () => setPhoto(r.result);
    r.readAsDataURL(f);
  };

  const submit = () => {
    const saved = completeInspection(inspection.id, {
      notes, photoDataUrl: photo, user,
    });
    toastSuccess(t("insp.completedToast"));
    onCompleted?.(saved);
    onClose?.();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <div>
            <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
              {inspection.name}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              {t("insp.markCompletedTitle")}
            </div>
          </div>
          <button className="btn btn--light" onClick={onClose}>{t("common.close")}</button>
        </div>

        <div className="modal__body">
          <div>
            <label className="field-label">{t("insp.completionNotes")}</label>
            <textarea className="field-textarea"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div>
            <label className="field-label">{t("insp.completionPhoto")}</label>
            <label className="upload">
              <div className="upload__icon">📷</div>
              <div className="upload__title">{t("form.uploadTitle")}</div>
              <div className="upload__hint">{t("form.uploadHint")}</div>
              <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} />
            </label>
            {photo && (
              <div className="upload-preview">
                <img src={photo} alt="" />
              </div>
            )}
          </div>
        </div>

        <div className="modal__foot">
          <button className="btn btn--light" onClick={onClose}>{t("common.cancel")}</button>
          <button className="btn btn--primary" onClick={submit}>
            {t("insp.completeBtn")}
          </button>
        </div>
      </div>
    </div>
  );
}
