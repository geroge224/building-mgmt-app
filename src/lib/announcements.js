/* Building announcements. */

const KEY = "bm_announcements_v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function write(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

export function listAnnouncements() {
  return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function announcementsForBuilding(buildingId) {
  return listAnnouncements().filter(
    (a) => !a.buildingId || a.buildingId === buildingId
  );
}

export function createAnnouncement({
  buildingId, title, message, priority, createdBy, createdByName,
}) {
  const a = {
    id: "a_" + Math.random().toString(36).slice(2, 10),
    buildingId: buildingId || "",
    title: (title || "").trim(),
    message: (message || "").trim(),
    priority: priority || "רגיל",
    createdBy: createdBy || "",
    createdByName: createdByName || "",
    createdAt: new Date().toISOString(),
  };
  const list = read();
  list.unshift(a);
  write(list);
  return a;
}

export function deleteAnnouncement(id) {
  write(read().filter((a) => a.id !== id));
}
