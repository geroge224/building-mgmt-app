/* Building registry (localStorage).
   Each ticket and tenant references a building by id. The building record
   is the canonical source of truth for `buildingAddress` strings. */

const KEY = "bm_buildings_v1";

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function write(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

const _norm = (s) => (s || "").trim().replace(/\s+/g, " ").toLowerCase();

export function listBuildings() {
  return read().sort((a, b) => a.name.localeCompare(b.name, "he"));
}

export function getBuilding(id) {
  return read().find((b) => b.id === id) || null;
}

export function findBuildingByAddress(address) {
  const key = _norm(address);
  if (!key) return null;
  return read().find((b) => _norm(b.address) === key) || null;
}

/** Upsert a building by normalized address. Returns the record. */
export function upsertBuilding({ name, address, units }) {
  const list = read();
  const key = _norm(address);
  const existing = list.find((b) => _norm(b.address) === key);
  if (existing) {
    if (name && !existing.name) existing.name = name;
    if (units && !existing.units) existing.units = units;
    write(list);
    return existing;
  }
  const building = {
    id: "b_" + Math.random().toString(36).slice(2, 10),
    name: (name || address || "בניין ללא שם").trim(),
    address: (address || "").trim(),
    units: units || "",
    createdAt: new Date().toISOString(),
  };
  list.push(building);
  write(list);
  return building;
}

export function updateBuilding(id, patch) {
  const list = read().map((b) => (b.id === id ? { ...b, ...patch } : b));
  write(list);
  return list.find((b) => b.id === id);
}

export function deleteBuilding(id) {
  write(read().filter((b) => b.id !== id));
}
