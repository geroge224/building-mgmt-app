const KEY = "bm_activity_v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function write(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

/** Append an entry to the activity log. */
export function logActivity({ user, action, target, meta }) {
  const list = read();
  list.unshift({
    id: "ac_" + Math.random().toString(36).slice(2, 9),
    userId: user?.id || "",
    userName: user?.fullName || user?.email || "—",
    role: user?.role || "guest",
    action: action || "",
    target: target || "",
    meta: meta || null,
    at: new Date().toISOString(),
  });
  // keep size bounded
  if (list.length > 1000) list.length = 1000;
  write(list);
}

export function listActivity() { return read(); }
export function clearActivity() { write([]); }
