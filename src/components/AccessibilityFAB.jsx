import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  loadA11y, saveA11y, resetA11y, applyA11y, bumpTextScale, A11Y_LIMITS,
} from "../lib/accessibility";
import { useT, useLang } from "../i18n";

/**
 * Floating Accessibility button + premium bottom-sheet settings panel.
 *
 * - Mobile-first bottom sheet using the existing `.modal-backdrop / .modal`
 *   styling so it inherits the navy/gold glass look automatically.
 * - ESC closes on desktop, focus returns to the FAB, no focus trap library
 *   needed (we just keep focus inside the sheet on TAB cycle).
 * - aria-label, aria-haspopup, aria-expanded on the launcher.
 * - aria-pressed on the toggle rows so screen readers announce ON/OFF.
 */
export default function AccessibilityFAB() {
  const t = useT();
  useLang();

  const [open, setOpen] = useState(false);
  const [s, setS]       = useState(loadA11y());
  const btnRef          = useRef(null);
  const sheetRef        = useRef(null);

  // Apply persisted settings once on first mount.
  useEffect(() => { applyA11y(s); /* eslint-disable-line */ }, []);

  // ESC to close + focus restore + focus trap (light).
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    // Move focus inside the sheet on open.
    const focusFirst = () => {
      const el = sheetRef.current?.querySelector(
        "button, [href], input, [tabindex]:not([tabindex='-1'])");
      el?.focus?.();
    };
    setTimeout(focusFirst, 30);

    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
      else if (e.key === "Tab") {
        const focusables = sheetRef.current?.querySelectorAll(
          "button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])");
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last  = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
      // Return focus to the FAB.
      if (prev && typeof prev.focus === "function") prev.focus();
      else btnRef.current?.focus?.();
    };
  }, [open]);

  const update = (patch) => setS(saveA11y({ ...s, ...patch }));
  const reset  = () => setS(resetA11y());

  return (
    <>
      <button ref={btnRef}
              className="fab-btn fab-btn--a11y"
              type="button"
              title={t("a11y.aria")}
              aria-label={t("a11y.aria")}
              aria-haspopup="dialog"
              aria-expanded={open ? "true" : "false"}
              onClick={() => setOpen((o) => !o)}>
        <AccessibilityGlyph />
      </button>

      {open && createPortal((
        <div className="modal-backdrop a11y-sheet-backdrop"
             onClick={() => setOpen(false)}>
          <div className="modal a11y-sheet"
               role="dialog"
               aria-modal="true"
               aria-labelledby="a11y-sheet-title"
               ref={sheetRef}
               onClick={(e) => e.stopPropagation()}>
            <div className="modal__head">
              <div>
                <h2 id="a11y-sheet-title" className="modal__title">
                  {t("a11y.title")}
                </h2>
                <p style={{
                  margin: "4px 0 0", fontSize: 13,
                  color: "var(--t-light-3)", fontWeight: 500,
                }}>
                  {t("a11y.subtitle")}
                </p>
              </div>
              <button className="btn btn--light"
                      onClick={() => setOpen(false)}
                      aria-label={t("a11y.close")}
                      style={{ padding: "6px 12px", minWidth: 0 }}>
                ✕
              </button>
            </div>

            <div className="a11y-sheet__body">
              {/* Text size: −/+ paired buttons sharing one row. */}
              <RowAction
                icon="🔠"
                label={t("a11y.fontSize")}
                hint={`${Math.round(s.textScale * 100)}%`}>
                <div className="a11y-step">
                  <button type="button"
                          aria-label={t("a11y.smaller")}
                          disabled={s.textScale <= A11Y_LIMITS.min + 0.001}
                          onClick={() => update({ textScale: bumpTextScale(s, -1) })}>
                    A−
                  </button>
                  <button type="button"
                          aria-label={t("a11y.larger")}
                          disabled={s.textScale >= A11Y_LIMITS.max - 0.001}
                          onClick={() => update({ textScale: bumpTextScale(s, +1) })}>
                    A+
                  </button>
                </div>
              </RowAction>

              <RowToggle icon="🌗" label={t("a11y.contrast")}
                         pressed={s.highContrast}
                         onToggle={() => update({ highContrast: !s.highContrast })} />

              <RowToggle icon="📖" label={t("a11y.readable")}
                         pressed={s.readableMode}
                         onToggle={() => update({ readableMode: !s.readableMode })} />

              <RowToggle icon="🐢" label={t("a11y.reduceMotion")}
                         pressed={s.reduceMotion}
                         onToggle={() => update({ reduceMotion: !s.reduceMotion })} />

              <RowToggle icon="🔘" label={t("a11y.highlight")}
                         pressed={s.highlightButtons}
                         onToggle={() => update({ highlightButtons: !s.highlightButtons })} />
            </div>

            <div className="modal__foot a11y-sheet__foot">
              <button className="btn btn--light" onClick={reset}>
                ↺ {t("a11y.reset")}
              </button>
              <button className="btn btn--primary" onClick={() => setOpen(false)}>
                {t("a11y.done")}
              </button>
            </div>
          </div>
        </div>
      ), document.body)}
    </>
  );
}

/* ----- Row primitives ----- */

function RowAction({ icon, label, hint, children }) {
  return (
    <div className="a11y-row">
      <div className="a11y-row__head">
        <span className="a11y-row__icon" aria-hidden="true">{icon}</span>
        <span className="a11y-row__label">{label}</span>
        {hint && <span className="a11y-row__hint">{hint}</span>}
      </div>
      <div className="a11y-row__ctrl">{children}</div>
    </div>
  );
}

function RowToggle({ icon, label, pressed, onToggle }) {
  return (
    <button type="button"
            className={`a11y-row a11y-row--toggle ${pressed ? "is-on" : ""}`}
            aria-pressed={pressed ? "true" : "false"}
            onClick={onToggle}>
      <span className="a11y-row__icon" aria-hidden="true">{icon}</span>
      <span className="a11y-row__label">{label}</span>
      <span className={`a11y-switch ${pressed ? "is-on" : ""}`} aria-hidden="true">
        <span className="a11y-switch__dot" />
      </span>
    </button>
  );
}

/** Universal-access glyph (a person inside a ring). */
function AccessibilityGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.5"/>
      <circle cx="12" cy="4.5" r="1.8" fill="#fff"/>
      <path d="M5 8.5h14M8.5 8.5l1 12M15.5 8.5l-1 12M9.5 14h5l-.7 6.5"
            fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"
            strokeLinejoin="round"/>
    </svg>
  );
}
