import { useEffect, useState } from "react";
import {
  INSP_CATEGORIES, INSP_FREQUENCIES, saveInspection, frequencyDays,
} from "../lib/inspections";
import { listBuildings } from "../lib/buildings";
import { listTechnicians } from "../lib/technicians";
import { toastSuccess } from "../lib/toast";
import { useT } from "../i18n";

const DAY_MS = 86_400_000;
const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");

export default function InspectionFormModal({ user, inspection, onClose, onSaved }) {
  const t = useT();
  const isEdit = !!inspection;
  const [buildings, setBuildings] = useState([]);
  const [techs, setTechs]         = useState([]);
  const [form, setForm] = useState({
    name:        inspection?.name        || "",
    buildingId:  inspection?.buildingId  || "",
    category:    inspection?.category    || "elevator",
    description: inspection?.description || "",
    frequency:   inspection?.frequency   || "monthly",
    customDays:  inspection?.customDays  || 0,
    nextDate:    toDateInput(inspection?.nextDate) ||
                 toDateInput(new Date(Date.now() + 30 * DAY_MS).toISOString()),
    responsibleId:   inspection?.responsibleId   || "",
    responsibleName: inspection?.responsibleName || "",
    notes:       inspection?.notes       || "",
  });

  useEffect(() => {
    setBuildings(listBuildings());
    setTechs(listTechnicians());
  }, []);

  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onFreqChange = (freq) => {
    const days = frequencyDays(freq, form.customDays);
    const next = new Date(Date.now() + days * DAY_MS).toISOString();
    setForm((f) => ({ ...f, frequency: freq, nextDate: toDateInput(next) }));
  };

  const submit = (e) => {
    e.preventDefault();
    const tech = techs.find((x) => x.id === form.responsibleId);
    const payload = {
      id: inspection?.id,
      ...form,
      nextDate: form.nextDate ? new Date(form.nextDate).toISOString() : null,
      responsibleName: tech?.name || form.responsibleName,
    };
    const saved = saveInspection(payload, user);
    toastSuccess(t("insp.savedToast"));
    onSaved?.(saved);
    onClose?.();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <div>
            <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
              {t("insp.title")}
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              {isEdit ? t("insp.editBtn") : t("insp.addBtn")}
            </div>
          </div>
          <button className="btn btn--light" onClick={onClose}>{t("common.close")}</button>
        </div>

        <form className="modal__body" onSubmit={submit}>
          <div>
            <label className="field-label">{t("insp.field.name")} *</label>
            <input
              className="field-input"
              value={form.name}
              onChange={(e) => upd("name", e.target.value)}
              required
            />
          </div>

          <div className="form-row-2">
            <div>
              <label className="field-label">{t("insp.field.building")}</label>
              <select className="field-select"
                      value={form.buildingId}
                      onChange={(e) => upd("buildingId", e.target.value)}>
                <option value="">—</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">{t("insp.field.category")}</label>
              <select className="field-select"
                      value={form.category}
                      onChange={(e) => upd("category", e.target.value)}>
                {INSP_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.icon} {t(`insp.cat.${c.key}`)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">{t("insp.field.description")}</label>
            <textarea className="field-textarea"
                      value={form.description}
                      onChange={(e) => upd("description", e.target.value)} />
          </div>

          <div className="form-row-2">
            <div>
              <label className="field-label">{t("insp.field.frequency")}</label>
              <select className="field-select"
                      value={form.frequency}
                      onChange={(e) => onFreqChange(e.target.value)}>
                {INSP_FREQUENCIES.map((f) => (
                  <option key={f.key} value={f.key}>{t(`insp.freq.${f.key}`)}</option>
                ))}
              </select>
            </div>
            {form.frequency === "custom" && (
              <div>
                <label className="field-label">{t("insp.field.customDays")}</label>
                <input className="field-input" type="number" min="1"
                       value={form.customDays}
                       onChange={(e) => upd("customDays", e.target.value)} />
              </div>
            )}
            {form.frequency !== "custom" && (
              <div>
                <label className="field-label">{t("insp.field.nextDate")}</label>
                <input className="field-input" type="date"
                       value={form.nextDate}
                       onChange={(e) => upd("nextDate", e.target.value)} />
              </div>
            )}
          </div>

          {form.frequency === "custom" && (
            <div>
              <label className="field-label">{t("insp.field.nextDate")}</label>
              <input className="field-input" type="date"
                     value={form.nextDate}
                     onChange={(e) => upd("nextDate", e.target.value)} />
            </div>
          )}

          <div>
            <label className="field-label">{t("insp.field.responsible")}</label>
            <select className="field-select"
                    value={form.responsibleId}
                    onChange={(e) => upd("responsibleId", e.target.value)}>
              <option value="">{t("insp.field.responsibleNone")}</option>
              {techs.map((t2) => (
                <option key={t2.id} value={t2.id}>
                  {t2.name}{t2.specialty ? ` · ${t2.specialty}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label">{t("insp.field.notes")}</label>
            <textarea className="field-textarea"
                      value={form.notes}
                      onChange={(e) => upd("notes", e.target.value)} />
          </div>

          <div className="modal__foot" style={{ padding: 0, borderTop: 0, marginTop: 8 }}>
            <button type="button" className="btn btn--light" onClick={onClose}>
              {t("common.cancel")}
            </button>
            <button type="submit" className="btn btn--primary">
              {t("common.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
