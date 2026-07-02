export const CATEGORIES = [
  "חשמל",
  "אינסטלציה",
  "מעלית",
  "ניקיון",
  "גינון",
  "דלת / שער",
  "מצלמות / אינטרקום",
  "הצפה",
  "מים",
  "אחר",
];

export const CATEGORY_ICONS = {
  "חשמל": "⚡",
  "אינסטלציה": "🚰",
  "מעלית": "🛗",
  "ניקיון": "🧹",
  "גינון": "🌿",
  "דלת / שער": "🚪",
  "מצלמות / אינטרקום": "📷",
  "הצפה": "🌊",
  "מים": "💧",
  "אחר": "🛠️",
};

/** Categories that automatically mark a ticket as urgent. */
export const URGENT_CATEGORIES = new Set(["מעלית", "חשמל", "הצפה", "מים"]);

export const STATUSES = ["פתוח", "בטיפול", "הושלם", "בוטל"];
export const PRIORITIES = ["רגיל", "דחוף", "חירום"];

export const STATUS_BADGE = {
  "פתוח":   "badge badge-info",
  "בטיפול": "badge badge-warn",
  "הושלם":  "badge badge-success",
  "בוטל":   "badge badge-slate",
};

export const PRIORITY_BADGE = {
  "רגיל": "badge badge-soft",
  "דחוף": "badge badge-warn",
  "חירום": "badge badge-danger",
};

export const STAT_ICONS = {
  "פתוח":   "🆕",
  "בטיפול": "🛠️",
  "הושלם":  "✅",
  "בוטל":   "⛔",
};

/* ---------- Roles ----------
   "committee" is the canonical legacy string used everywhere in
   localStorage / tickets. The new spec uses "buildingCommittee".
   We accept either via normalizeRole() in permissionService. */
export const ROLES = {
  TENANT:              "tenant",
  COMMITTEE:           "committee",
  BUILDING_COMMITTEE:  "committee",   // alias to canonical
  TECHNICIAN:          "technician",
  ADMIN:               "admin",
};

export const ROLE_LABELS = {
  tenant:            "דייר",
  committee:         "ועד בית",
  buildingCommittee: "ועד בית",
  technician:        "טכנאי",
  admin:             "מנהל מערכת",
};

export const ROLE_OPTIONS = [
  { value: "tenant",     label: "דייר" },
  { value: "committee",  label: "ועד בית" },
  { value: "technician", label: "טכנאי" },
  { value: "admin",      label: "מנהל מערכת" },
];

/* ---------- Building service types ---------- */
export const BUILDING_SERVICE_TYPES = [
  { key: "full",         he: "ניהול מלא",            en: "Full management",          ru: "Полное управление"           },
  { key: "maintenance",  he: "אחזקה בלבד",           en: "Maintenance only",         ru: "Только обслуживание"         },
  { key: "cleaning",     he: "ניקיון בלבד",          en: "Cleaning only",            ru: "Только уборка"               },
  { key: "mgmt_maint",   he: "ניהול ואחזקה",         en: "Management and maintenance", ru: "Управление и обслуживание" },
  { key: "custom",       he: "שירות מותאם אישית",    en: "Custom service",           ru: "Индивидуальная услуга"       },
];

export const BUILDING_STATUSES = [
  { key: "active",    he: "פעיל",     en: "Active",    ru: "Активный"   },
  { key: "setup",     he: "בהקמה",    en: "Setup",     ru: "В настройке" },
  { key: "inactive",  he: "לא פעיל",  en: "Inactive",  ru: "Неактивный" },
  { key: "archived",  he: "בארכיון",  en: "Archived",  ru: "В архиве"   },
];

/* ---------- Building contract states ---------- */
export const BUILDING_CONTRACT_STATUSES = [
  { key: "before_contract",  he: "לפני חתימה",     en: "Before contract",  ru: "До договора"         },
  { key: "contract_sent",    he: "נשלח חוזה",      en: "Contract sent",    ru: "Договор отправлен"   },
  { key: "signed",           he: "חתום",           en: "Signed",           ru: "Подписан"            },
  { key: "pending_approval", he: "ממתין לאישור",   en: "Pending approval", ru: "Ожидает подтверждения" },
  { key: "cancelled",        he: "מבוטל",          en: "Cancelled",        ru: "Отменён"             },
];

/* ---------- Timeline stages (canonical Hebrew strings) ---------- */
export const TIMELINE_STAGES = [
  "הקריאה נפתחה",
  "נבדקת על ידי חברת הניהול",
  "הועברה לטכנאי",
  "בטיפול",
  "הושלמה",
  "נסגרה",
];

/* ---------- Admin auth credentials (kept for compat) ---------- */
export const ADMIN_USER = "admin";
export const ADMIN_PASS = "admin123";

/** Replace with your real WhatsApp number when going to production.
 *  Format: country code + number, NO leading "+", NO spaces. */
export const WHATSAPP_NUMBER = "972522010132";
export const COMPANY_PHONE   = "03-1234567";
export const COMPANY_EMAIL   = "info@arfamilygroup.co.il";

/* ---------- Navigation per role ---------- */
export const TENANT_NAV = [
  { key: "tenant-dashboard",   label: "לוח ראשי",       icon: "🏠" },
  { key: "tenant-form",        label: "פתיחת קריאה",    icon: "✏️" },
  { key: "tenant-tickets",     label: "הקריאות שלי",    icon: "📋" },
  { key: "notifications",      label: "התראות",         icon: "🔔" },
  { key: "announcements",      label: "לוח מודעות",     icon: "📣" },
  { key: "tenant-profile",     label: "הפרופיל שלי",    icon: "👤" },
  { key: "logout",             label: "התנתקות",        icon: "🚪" },
];

export const COMMITTEE_NAV = [
  { key: "committee-dashboard", label: "לוח ראשי",        icon: "🏠" },
  { key: "committee-tickets",   label: "קריאות בבניין",  icon: "📋" },
  { key: "announcements",       label: "לוח מודעות",      icon: "📣" },
  { key: "committee-tenants",   label: "דיירים בבניין",   icon: "👥" },
  { key: "tenant-profile",      label: "הפרופיל שלי",     icon: "👤" },
  { key: "logout",              label: "התנתקות",         icon: "🚪" },
];

export const TECHNICIAN_NAV = [
  { key: "tech-dashboard",  label: "המשימות שלי",   icon: "🛠️" },
  { key: "tenant-profile",  label: "הפרופיל שלי",   icon: "👤" },
  { key: "logout",          label: "התנתקות",       icon: "🚪" },
];

export const ADMIN_NAV = [
  { key: "admin-dashboard",  label: "לוח ניהול",     icon: "🏢" },
  { key: "admin-tickets",    label: "כל הקריאות",    icon: "📋" },
  { key: "admin-users",      label: "משתמשים",       icon: "👥" },
  { key: "admin-buildings",  label: "בניינים",       icon: "🏢" },
  { key: "admin-techs",      label: "טכנאים וספקים", icon: "🧰" },
  { key: "announcements",    label: "לוח מודעות",    icon: "📣" },
  { key: "admin-inspections", label: "בדיקות תקופתיות", icon: "🛠️" },
  { key: "admin-reports",    label: "דוחות",         icon: "📈" },
  { key: "admin-activity",   label: "יומן פעילות",   icon: "📜" },
  { key: "admin-perms",      label: "ניהול הרשאות",  icon: "🛡️" },
  { key: "admin-stats",      label: "סטטיסטיקות",    icon: "📊" },
  { key: "logout",           label: "התנתקות",       icon: "🚪" },
];
