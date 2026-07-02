/* Technicians / vendors registry (localStorage). */

const KEY = "bm_technicians_v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function write(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

export function listTechnicians() {
  return read().sort((a, b) => a.name.localeCompare(b.name, "he"));
}

export function getTechnician(id) {
  return read().find((t) => t.id === id) || null;
}

export function createTechnician({ name, phone, specialty, email }) {
  const tech = {
    id: "t_" + Math.random().toString(36).slice(2, 10),
    name: (name || "").trim(),
    phone: (phone || "").trim(),
    specialty: (specialty || "").trim(),
    email: (email || "").trim().toLowerCase(),
    createdAt: new Date().toISOString(),
  };
  const list = read();
  list.push(tech);
  write(list);
  return tech;
}

export function updateTechnician(id, patch) {
  const list = read().map((t) => (t.id === id ? { ...t, ...patch } : t));
  write(list);
  return list.find((t) => t.id === id);
}

export function deleteTechnician(id) {
  write(read().filter((t) => t.id !== id));
}

/** Seed a few demo technicians on first run so the dropdown isn't empty. */
export function seedTechnicians() {
  if (read().length) return;
  const seeds = [
    { name: "אלי כהן", phone: "050-1111111", specialty: "חשמל",      email: "" },
    { name: "משה לוי", phone: "050-2222222", specialty: "אינסטלציה", email: "" },
    { name: "דני שמש", phone: "050-3333333", specialty: "מעליות",    email: "" },
  ];
  seeds.forEach(createTechnician);
}
