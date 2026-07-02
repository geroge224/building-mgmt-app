const KEY = "bm_notifications_v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function write(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

export function createNotification({ userId, ticketId, message, kind }) {
  if (!userId) return null;
  const n = {
    id: "n_" + Math.random().toString(36).slice(2, 9),
    userId,
    ticketId: ticketId || "",
    message: message || "",
    kind: kind || "info",
    read: false,
    at: new Date().toISOString(),
  };
  const list = read();
  list.unshift(n);
  write(list);
  return n;
}

export function listForUser(userId) {
  return read().filter((n) => n.userId === userId);
}

export function unreadCount(userId) {
  return read().filter((n) => n.userId === userId && !n.read).length;
}

export function markAllRead(userId) {
  write(read().map((n) => (n.userId === userId ? { ...n, read: true } : n)));
}

export function markRead(id) {
  write(read().map((n) => (n.id === id ? { ...n, read: true } : n)));
}
