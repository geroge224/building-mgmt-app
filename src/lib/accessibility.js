/* =============================================================
   Accessibility preferences (persisted + applied to <html>).

   Storage key (spec):  ar_accessibility_settings
   Legacy key (read for backward compat): bm_accessibility_v1

   Shape:
     {
       textScale:        0.85 .. 1.4   (1 = default)
       highContrast:     bool
       readableMode:     bool   — bigger line-height, simpler surfaces
       reduceMotion:     bool   — disables transitions / animations
       highlightButtons: bool   — strong gold outline on every .btn
     }
   ============================================================= */

const KEY        = "ar_accessibility_settings";
const LEGACY_KEY = "bm_accessibility_v1";

const DEFAULTS = {
  textScale:        1,
  highContrast:     false,
  readableMode:     false,
  reduceMotion:     false,
  highlightButtons: false,
};

export const A11Y_LIMITS = { min: 0.85, max: 1.4, step: 0.1 };

function _read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) { /* fall through */ }
  // Migrate from the legacy key — keep textScale (was fontScale).
  try {
    const old = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
    if (old) {
      return {
        textScale:        old.fontScale     || old.textScale     || 1,
        highContrast:     !!old.highContrast,
        readableMode:     !!old.readableMode,
        reduceMotion:     !!old.reduceMotion,
        highlightButtons: !!(old.highlightLinks || old.highlightButtons),
      };
    }
  } catch (_) { /* ignore */ }
  return null;
}

export function loadA11y() {
  const raw = _read();
  return raw ? { ...DEFAULTS, ...raw } : { ...DEFAULTS };
}

export function saveA11y(state) {
  const clean = { ...DEFAULTS, ...state };
  // Clamp textScale defensively.
  clean.textScale = Math.max(A11Y_LIMITS.min,
                    Math.min(A11Y_LIMITS.max, Number(clean.textScale) || 1));
  try { localStorage.setItem(KEY, JSON.stringify(clean)); } catch (_) {}
  applyA11y(clean);
  return clean;
}

export function applyA11y(state = loadA11y()) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.style.setProperty("--a11y-scale", String(state.textScale || 1));
  html.classList.toggle("a11y-contrast",      !!state.highContrast);
  html.classList.toggle("a11y-readable",      !!state.readableMode);
  html.classList.toggle("a11y-reduce-motion", !!state.reduceMotion);
  html.classList.toggle("a11y-highlight",     !!state.highlightButtons);
  // Keep the legacy class names alive for any custom CSS that still relies
  // on them (we removed `highlightLinks` from the model, but the .a11y-links
  // rule is harmless when unused).
}

export function resetA11y() {
  return saveA11y({ ...DEFAULTS });
}

/** Helpers used by the FAB. */
export function bumpTextScale(s, dir) {
  const next = +(((s.textScale || 1) + dir * A11Y_LIMITS.step)).toFixed(2);
  return Math.max(A11Y_LIMITS.min, Math.min(A11Y_LIMITS.max, next));
}
