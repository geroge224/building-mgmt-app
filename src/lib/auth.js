/* =============================================================
   Authentication layer — localStorage demo mode
   -------------------------------------------------------------
   PRODUCTION NOTE: passwords are stored as a naive btoa hash
   purely for local demo use. Replace this whole module with
   Firebase / Supabase / your own backend for real deployments.
   ============================================================= */

import { upsertBuilding, getBuilding } from "./buildings";
import { logActivity } from "./activity";

const USERS_KEY   = "bm_users_v1";
const SESSION_KEY = "bm_current_user_v1";

const ADMIN_USER = {
  id: "admin",
  role: "admin",
  fullName: "מנהל מערכת",
  email: "admin",
};
const ADMIN_PASSWORD = "admin123";

/* ---------- storage helpers ---------- */
function _readUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
  catch { return []; }
}
function _writeUsers(list) { localStorage.setItem(USERS_KEY, JSON.stringify(list)); }
function _stripSecret(u)   { if (!u) return null; const { passwordHash, ...p } = u; return p; }
function _hash(pw) {
  try { return btoa(unescape(encodeURIComponent(pw))) + "::v1"; }
  catch { return String(pw) + "::v1"; }
}

/* ---------- public API ---------- */

export function listUsers() {
  return _readUsers().map(_stripSecret);
}

export function getUserById(id) {
  return _stripSecret(_readUsers().find((u) => u.id === id));
}

export function currentUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function setSession(user) {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else      localStorage.removeItem(SESSION_KEY);
}

export function logout() {
  const u = currentUser();
  if (u) logActivity({ user: u, action: "התנתקות" });
  setSession(null);
}

export function register({
  fullName, phone, email, password, apartment, buildingAddress,
}) {
  const e = {};
  if (!fullName?.trim())        e.fullName = "שדה חובה";
  if (!phone?.trim())           e.phone = "שדה חובה";
  if (!email?.trim())           e.email = "שדה חובה";
  else if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "כתובת אימייל לא תקינה";
  if (!password || password.length < 6) e.password = "סיסמה של 6 תווים לפחות";
  if (!apartment?.trim())       e.apartment = "שדה חובה";
  if (!buildingAddress?.trim()) e.buildingAddress = "שדה חובה";
  if (Object.keys(e).length) {
    const err = new Error("נתונים שגויים");
    err.fieldErrors = e;
    throw err;
  }

  const emailNorm = email.trim().toLowerCase();
  const users = _readUsers();
  if (users.some((u) => u.email === emailNorm))
    throw new Error("כתובת אימייל זו כבר רשומה במערכת");

  // Auto-create / find building from the address typed at registration.
  const building = upsertBuilding({
    name: buildingAddress.trim(),
    address: buildingAddress.trim(),
  });

  const user = {
    id: "u_" + Math.random().toString(36).slice(2, 10),
    role: "tenant",
    fullName: fullName.trim(),
    phone: phone.trim(),
    email: emailNorm,
    apartment: apartment.trim(),
    buildingAddress: building.address,
    buildingId: building.id,
    technicianId: null,
    passwordHash: _hash(password),
    provider: "email",
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  _writeUsers(users);

  const pub = _stripSecret(user);
  setSession(pub);
  logActivity({ user: pub, action: "הרשמה חדשה" });
  return pub;
}

export function login({ email, password }) {
  const raw = (email || "").trim();
  const emailNorm = raw.toLowerCase();

  if (raw === ADMIN_USER.email && password === ADMIN_PASSWORD) {
    setSession(ADMIN_USER);
    logActivity({ user: ADMIN_USER, action: "התחברות" });
    return ADMIN_USER;
  }
  const users = _readUsers();
  const u = users.find((x) => x.email === emailNorm);
  if (!u || u.passwordHash !== _hash(password))
    throw new Error("פרטי ההתחברות שגויים");
  const pub = _stripSecret(u);
  setSession(pub);
  logActivity({ user: pub, action: "התחברות" });
  return pub;
}

/* ---------- Google sign-in (demo fallback) ----------
   Production: swap with firebase/auth signInWithPopup using GoogleAuthProvider.
   See src/lib/firebase.js for the config placeholder.
*/
export async function signInWithGoogle() {
  const mockEmail = "demo@gmail.com";
  const users = _readUsers();
  let user = users.find((u) => u.email === mockEmail);
  if (!user) {
    const building = upsertBuilding({
      name: "בניין הדגמה",
      address: "בניין הדגמה - רחוב לדוגמה 1",
    });
    user = {
      id: "u_google_demo",
      role: "tenant",
      fullName: "משתמש Google (דמו)",
      email: mockEmail,
      phone: "", apartment: "1",
      buildingAddress: building.address,
      buildingId: building.id,
      technicianId: null,
      provider: "google",
      createdAt: new Date().toISOString(),
    };
    users.push(user); _writeUsers(users);
  }
  const pub = _stripSecret(user); setSession(pub); return pub;
}

/* ---------- profile + admin user management ---------- */
function _patchUser(id, patch) {
  const users = _readUsers().map((u) => (u.id === id ? { ...u, ...patch } : u));
  _writeUsers(users);
  return _stripSecret(users.find((u) => u.id === id));
}

export function updateProfile(patch) {
  const cur = currentUser();
  if (!cur || cur.role === "admin") return cur;
  // If the user changed their building address, re-resolve to a building.
  if (patch.buildingAddress && patch.buildingAddress !== cur.buildingAddress) {
    const b = upsertBuilding({
      name: patch.buildingAddress,
      address: patch.buildingAddress,
    });
    patch = { ...patch, buildingId: b.id, buildingAddress: b.address };
  }
  const updated = _patchUser(cur.id, patch);
  setSession(updated);
  return updated;
}

/** Admin-only: change a user's role / building / technician linkage. */
export function adminUpdateUser(id, patch) {
  return _patchUser(id, patch);
}

/** Look up the building a user is associated with (or null). */
export function userBuilding(user) {
  return user?.buildingId ? getBuilding(user.buildingId) : null;
}
