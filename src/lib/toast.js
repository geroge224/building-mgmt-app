/* Tiny app-wide toast bus. */
const listeners = new Set();
let id = 0;

export function toast(text, kind = "info") {
  const t = { id: ++id, text, kind };
  listeners.forEach((l) => l(t));
  return t;
}
export const toastSuccess = (t) => toast(t, "success");
export const toastWarn    = (t) => toast(t, "warn");
export const toastError   = (t) => toast(t, "error");

export function subscribeToasts(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
