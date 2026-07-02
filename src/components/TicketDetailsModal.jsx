import { useEffect, useMemo, useState } from "react";
import {
  STATUSES, STATUS_BADGE, PRIORITY_BADGE,
  CATEGORY_ICONS, TIMELINE_STAGES, ROLE_LABELS,
} from "../lib/constants";
import {
  updateTicket, appendTimeline, appendComment, assignTechnician, rateTicket,
} from "../lib/storage";
import { listTechnicians } from "../lib/technicians";
import { isUrgent, canManageTicket } from "../lib/permissions";
import { slaState, slaLabel } from "../lib/sla";
import { tStage } from "../i18n";
import { logActivity } from "../lib/activity";
import { createNotification } from "../lib/notifications";
import { toastSuccess, toastWarn } from "../lib/toast";

export default function TicketDetailsModal({ ticket, user, onClose, onChange }) {
  const [local, setLocal] = useState(ticket);
  const [status, setStatus] = useState(ticket.status);
  const [managerNotes, setManagerNotes] = useState(ticket.managerNotes || "");
  const [techs, setTechs] = useState([]);
  const [assignedId, setAssignedId] = useState(ticket.assignedTechnicianId || "");
  const [afterImage, setAfterImage] = useState(ticket.afterImageDataUrl || "");

  // chat composer
  const [msg, setMsg] = useState("");
  const [attach, setAttach] = useState("");

  // rating
  const [stars, setStars] = useState(ticket.rating?.stars || 0);
  const [ratingComment, setRatingComment] = useState(ticket.rating?.comment || "");

  useEffect(() => {
    setLocal(ticket);
    setStatus(ticket.status);
    setManagerNotes(ticket.managerNotes || "");
    setAssignedId(ticket.assignedTechnicianId || "");
    setAfterImage(ticket.afterImageDataUrl || "");
    setStars(ticket.rating?.stars || 0);
    setRatingComment(ticket.rating?.comment || "");
  }, [ticket]);

  useEffect(() => { setTechs(listTechnicians()); }, []);

  // Lock background scroll while the bottom-sheet/modal is open so
  // the page underneath doesn't chain-scroll or freeze on mobile.
  useEffect(() => {
    document.body.classList.add("modal-open");
    return () => document.body.classList.remove("modal-open");
  }, []);

  const canManage = useMemo(() => canManageTicket(user, local), [user, local]);
  const isAdmin = user?.role === "admin";
  const isTenantOwner = user?.role === "tenant" && user.id === local.userId;
  const urgent = isUrgent(local);
  const sla = slaState(local);

  const readAsDataURL = (file) =>
    new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });

  /* --- save status / notes / technician (admin/committee) --- */
  const save = async () => {
    let updated = local;
    const oldStatus = local.status;

    const patch = {};
    if (status !== oldStatus) patch.status = status;
    if (managerNotes !== (local.managerNotes || "")) patch.managerNotes = managerNotes;
    if (afterImage && afterImage !== (local.afterImageDataUrl || ""))
      patch.afterImageDataUrl = afterImage;

    if (Object.keys(patch).length) {
      updated = updateTicket(local.id, patch);
      if (patch.status) {
        updated = appendTimeline(local.id, {
          label: `סטטוס: ${patch.status}`,
          note: "",
          by: user.id, byName: user.fullName || user.email,
          byRole: user.role, at: new Date().toISOString(),
        });
        logActivity({ user, action: "שינוי סטטוס",
                      target: local.id, meta: { from: oldStatus, to: patch.status } });
        // Notify tenant on closure / cancellation
        if ((patch.status === "הושלם" || patch.status === "בוטל") && local.userId) {
          createNotification({
            userId: local.userId,
            ticketId: local.id,
            kind: patch.status === "הושלם" ? "closed" : "cancelled",
            message: `הקריאה מספר ${local.id} ${patch.status === "הושלם" ? "נסגרה" : "בוטלה"}`,
          });
        }
      }
      if (patch.managerNotes !== undefined) {
        logActivity({ user, action: "עדכון הערות מנהל", target: local.id });
      }
    }

    if (assignedId !== (local.assignedTechnicianId || "")) {
      const tech = techs.find((t) => t.id === assignedId) || null;
      updated = assignTechnician(local.id, tech);
      updated = appendTimeline(local.id, {
        label: tech ? "הועברה לטכנאי" : "שיוך הטכנאי בוטל",
        note: tech ? `${tech.name}${tech.specialty ? ` (${tech.specialty})` : ""}` : "",
        by: user.id, byName: user.fullName || user.email,
        byRole: user.role, at: new Date().toISOString(),
      });
      logActivity({ user, action: tech ? "שיוך טכנאי" : "ביטול שיוך טכנאי",
                    target: local.id, meta: { tech: tech?.name } });
    }

    toastSuccess("הקריאה עודכנה");
    onChange?.(updated);
    setLocal(updated);
  };

  /* --- timeline action --- */
  const addStage = (label) => {
    const updated = appendTimeline(local.id, {
      label, note: "",
      by: user.id, byName: user.fullName || user.email,
      byRole: user.role, at: new Date().toISOString(),
    });
    setLocal(updated);
    onChange?.(updated);
    logActivity({ user, action: `שלב מסלול: ${label}`, target: local.id });
  };

  /* --- chat --- */
  const handleAttach = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toastWarn("התמונה גדולה מדי (עד 5MB)"); return; }
    setAttach(await readAsDataURL(f));
  };
  const sendMsg = () => {
    const text = msg.trim();
    if (!text && !attach) return;
    const updated = appendComment(local.id, {
      by: user.id, byName: user.fullName || user.email, byRole: user.role,
      text, imageDataUrl: attach || "",
      at: new Date().toISOString(),
    });
    setLocal(updated);
    onChange?.(updated);
    setMsg(""); setAttach("");
    logActivity({ user, action: "הוספת הערה", target: local.id });
    // Notify tenant when not the author
    if (local.userId && local.userId !== user.id) {
      createNotification({
        userId: local.userId, ticketId: local.id, kind: "comment",
        message: `הודעה חדשה בקריאה ${local.id}`,
      });
    }
  };

  /* --- after-image (admin/technician close flow) --- */
  const handleAfter = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toastWarn("התמונה גדולה מדי (עד 5MB)"); return; }
    setAfterImage(await readAsDataURL(f));
  };

  /* --- rating (tenant after closure) --- */
  const submitRating = () => {
    if (!stars) { toastWarn("בחרו דירוג כוכבים"); return; }
    const updated = rateTicket(local.id, { stars, comment: ratingComment });
    setLocal(updated);
    onChange?.(updated);
    logActivity({ user, action: `דירוג ${stars}★`, target: local.id });
    toastSuccess("תודה על הדירוג!");
  };

  const closedOrCancelled = local.status === "הושלם" || local.status === "בוטל";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <div>
            <div style={{ fontSize: 12, color: "var(--t-light-3)", fontWeight: 600 }}>{local.id}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "var(--t-light)" }}>
              {local.fullName}
            </div>
          </div>
          <button className="btn btn--light" onClick={onClose}>סגירה</button>
        </div>

        <div className="modal__body">
          {urgent && (
            <div className="urgent-banner">
              🚨 קריאה דחופה — דורשת טיפול מיידי
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className={STATUS_BADGE[local.status]}>{local.status}</span>
            <span className={PRIORITY_BADGE[local.priority]}>{local.priority}</span>
            <span className="badge badge-soft">
              {CATEGORY_ICONS[local.category]} {local.category}
            </span>
            {local.assignedTechnicianName && (
              <span className="badge badge-info">🧰 {local.assignedTechnicianName}</span>
            )}
            <span className={`sla-pill sla-pill--${sla}`}>
              {slaLabel(sla)}
            </span>
          </div>

          <dl className="kv">
            <dt>טלפון</dt><dd>{local.phone}</dd>
            <dt>אימייל</dt><dd>{local.userEmail || "—"}</dd>
            <dt>דירה</dt><dd>{local.apartment}</dd>
            <dt>כתובת</dt><dd>{local.buildingAddress}</dd>
            <dt>נפתח</dt><dd>{new Date(local.createdAt).toLocaleString("he-IL")}</dd>
            {local.completedAt && (
              <><dt>נסגר ב</dt><dd>{new Date(local.completedAt).toLocaleString("he-IL")}</dd></>
            )}
          </dl>

          {local.notes && (
            <div>
              <div className="field-label">תיאור התקלה</div>
              <p style={{
                background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 12, padding: 12, whiteSpace: "pre-wrap", color: "var(--t-light-2)",
              }}>{local.notes}</p>
            </div>
          )}

          {/* Before / After images */}
          {(local.imageDataUrl || local.afterImageDataUrl || afterImage) && (
            <div>
              <div className="field-label">תיעוד חזותי</div>
              <div className="img-grid">
                <figure>
                  {local.imageDataUrl
                    ? <img src={local.imageDataUrl} alt="תקלה" />
                    : <div style={{ padding: 24, textAlign: "center", color: "var(--t-light-3)" }}>אין תמונה</div>}
                  <figcaption>תמונת התקלה</figcaption>
                </figure>
                <figure>
                  {(afterImage || local.afterImageDataUrl)
                    ? <img src={afterImage || local.afterImageDataUrl} alt="סיום טיפול" />
                    : <div style={{ padding: 24, textAlign: "center", color: "var(--t-light-3)" }}>טרם הועלתה</div>}
                  <figcaption>תמונת סיום טיפול</figcaption>
                </figure>
              </div>
            </div>
          )}

          {/* Timeline */}
          <div>
            <div className="field-label">מסלול הטיפול</div>
            <div className="timeline">
              {(local.timeline || []).map((tl) => (
                <div className="timeline__row" key={tl.id}>
                  <div>
                    <div className="timeline__label">{tStage(tl.label)}</div>
                    {tl.byName && (
                      <div className="timeline__meta">
                        {tl.byName} · {ROLE_LABELS[tl.byRole] || tl.byRole}
                      </div>
                    )}
                    {tl.note && <div className="timeline__note">{tl.note}</div>}
                  </div>
                  <div className="timeline__meta" style={{ textAlign: "end" }}>
                    {new Date(tl.at).toLocaleString("he-IL")}
                  </div>
                </div>
              ))}
            </div>
            {canManage && (
              <div className="timeline-actions" style={{ marginTop: 8 }}>
                {TIMELINE_STAGES.map((s) => (
                  <button key={s} type="button" onClick={() => addStage(s)}>+ {tStage(s)}</button>
                ))}
              </div>
            )}
          </div>

          {/* Admin controls */}
          {canManage && (
            <>
              <div>
                <div className="field-label">עדכון סטטוס</div>
                <select
                  className="field-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
              {isAdmin && (
                <div>
                  <div className="field-label">שיוך טכנאי</div>
                  <select className="field-select" value={assignedId}
                          onChange={(e) => setAssignedId(e.target.value)}>
                    <option value="">— ללא טכנאי —</option>
                    {techs.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}{t.specialty ? ` · ${t.specialty}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <div className="field-label">תמונת סיום טיפול (לפני סגירת הקריאה)</div>
                <label className="upload" style={{ padding: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--t-dark)" }}>
                    📷 העלאת תמונת "אחרי"
                  </div>
                  <div style={{ fontSize: 12, color: "var(--t-dark-3)", marginTop: 4 }}>
                    JPG / PNG עד 5MB
                  </div>
                  <input type="file" accept="image/*" capture="environment"
                         onChange={handleAfter} />
                </label>
              </div>
              <div>
                <div className="field-label">הערות פנימיות</div>
                <textarea
                  className="field-textarea"
                  value={managerNotes}
                  onChange={(e) => setManagerNotes(e.target.value)}
                  placeholder="הערות פנימיות לצוות הניהול..."
                />
              </div>
            </>
          )}

          {!canManage && local.managerNotes && (
            <div>
              <div className="field-label">הודעה מהניהול</div>
              <p style={{
                background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.10)",
                borderRadius: 12, padding: 12, whiteSpace: "pre-wrap", color: "var(--t-light-2)",
              }}>{local.managerNotes}</p>
            </div>
          )}

          {/* Tenant rating (after closure) */}
          {isTenantOwner && closedOrCancelled && (
            <div style={{
              border: "1px solid #fde68a", background: "#fffbeb",
              borderRadius: 14, padding: 16,
            }}>
              <div className="field-label" style={{ color: "#92400e" }}>
                איך היה השירות?
              </div>
              <div className={`stars ${local.rating ? "stars--readonly" : ""}`}>
                {[1,2,3,4,5].map((n) => (
                  <button
                    key={n}
                    className={n <= (local.rating?.stars || stars) ? "on" : ""}
                    onClick={() => !local.rating && setStars(n)}
                    aria-label={`${n} כוכבים`}
                  >★</button>
                ))}
              </div>
              {!local.rating ? (
                <>
                  <textarea
                    className="field-textarea"
                    style={{ marginTop: 10, minHeight: 70 }}
                    placeholder="תוספת הערה (אופציונלי)..."
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                  />
                  <button className="btn btn--gold" onClick={submitRating}
                          style={{ marginTop: 10 }}>שליחת דירוג</button>
                </>
              ) : (
                <p style={{ marginTop: 8, color: "#92400e", fontSize: 13 }}>
                  ✓ נשלח דירוג של {local.rating.stars} כוכבים. תודה!
                </p>
              )}
            </div>
          )}

          {/* Chat */}
          <div>
            <div className="field-label">תכתובת ({(local.comments || []).length})</div>
            <div className="chat">
              {(local.comments || []).length === 0 && (
                <div style={{ color: "var(--t-light-3)", fontSize: 13, textAlign: "center", padding: 8 }}>
                  אין הודעות עדיין. כתבו את ההודעה הראשונה.
                </div>
              )}
              {(local.comments || []).map((c) => {
                const mine = c.by === user.id;
                return (
                  <div key={c.id} className={`chat__msg ${mine ? "chat__msg--mine" : ""}`}>
                    <div className="chat__msg-head">
                      <strong>{c.byName}</strong>
                      <span>· {ROLE_LABELS[c.byRole] || c.byRole}</span>
                      <span>· {new Date(c.at).toLocaleString("he-IL")}</span>
                    </div>
                    {c.text && <div className="chat__msg-body">{c.text}</div>}
                    {c.imageDataUrl && <img src={c.imageDataUrl} alt="" />}
                  </div>
                );
              })}
            </div>
            <div className="chat__composer">
              <input className="field-input" value={msg}
                     onChange={(e) => setMsg(e.target.value)}
                     onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMsg()}
                     placeholder="כתבו הודעה..." />
              <label className="chat__attach-btn" title="צירוף תמונה">
                📎
                <input type="file" accept="image/*" onChange={handleAttach} />
              </label>
              <button className="btn btn--primary" onClick={sendMsg}>שליחה</button>
            </div>
            {attach && (
              <div className="chat__attach-preview">
                <img src={attach} alt="" />
                <span>תמונה תצורף להודעה</span>
                <button type="button" onClick={() => setAttach("")}
                        style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer" }}>
                  הסר
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="modal__foot">
          <button className="btn btn--light" onClick={onClose}>סגירה</button>
          {canManage && <button className="btn btn--primary" onClick={save}>שמירה</button>}
        </div>
      </div>
    </div>
  );
}
