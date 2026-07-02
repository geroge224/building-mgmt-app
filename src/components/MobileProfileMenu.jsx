import { useEffect, useRef, useState } from "react";
import { LANGUAGES, currentLanguage, setLanguage, useT, useLang, tRole } from "../i18n";

const ICONS = {
  profile:  "👤",
  tickets:  "📋",
  notifs:   "🔔",
  contact:  "📞",
  logout:   "🚪",
};

export default function MobileProfileMenu({ user, onLogout, onNavigate }) {
  const t = useT();
  useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  if (!user) return null;
  const initial = (user.fullName || user.email || "?").trim().charAt(0).toUpperCase();
  const curLang = currentLanguage();
  const isTenant = user.role === "tenant";

  const go = (key) => { setOpen(false); onNavigate?.(key); };

  return (
    <div className="profile-menu" ref={ref}>
      <button
        type="button"
        className="profile-menu__trigger"
        aria-label={t("pm.profile")}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="profile-menu__avatar">{initial}</span>
      </button>

      {open && (
        <div className="profile-menu__sheet" role="menu">
          <div className="profile-menu__head">
            <span className="profile-menu__avatar profile-menu__avatar--lg">{initial}</span>
            <div style={{ minWidth: 0 }}>
              <div className="profile-menu__name">{user.fullName || user.email}</div>
              <div className="profile-menu__sub">{user.email}</div>
              <div className="profile-menu__role" style={{ marginTop: 2 }}>
                {tRole(user.role)}
              </div>
            </div>
          </div>

          <div className="profile-menu__links">
            {isTenant && (
              <>
                <button className="pm-link" onClick={() => go("tenant-profile")}>
                  <span>{ICONS.profile}</span> {t("pm.profile")}
                </button>
                <button className="pm-link" onClick={() => go("tenant-tickets")}>
                  <span>{ICONS.tickets}</span> {t("pm.tickets")}
                </button>
                <button className="pm-link" onClick={() => go("notifications")}>
                  <span>{ICONS.notifs}</span> {t("pm.notifs")}
                </button>
                <button className="pm-link" onClick={() => go("contact")}>
                  <span>{ICONS.contact}</span> {t("pm.contact")}
                </button>
              </>
            )}
          </div>

          <div className="profile-menu__row profile-menu__row--col">
            <span className="profile-menu__lbl">{t("pm.lang")}</span>
            <div className="profile-menu__langs">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className={`profile-menu__lang ${l.code === curLang ? "is-active" : ""}`}
                  onClick={() => setLanguage(l.code)}
                >
                  <span style={{ fontSize: 16 }}>{l.flag}</span> {l.code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="profile-menu__logout"
            onClick={() => { setOpen(false); onLogout(); }}
          >
            {ICONS.logout} {t("pm.logout")}
          </button>
        </div>
      )}
    </div>
  );
}
