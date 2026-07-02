import { useT, tRole } from "../i18n";
import LanguageSwitcher from "./LanguageSwitcher";
import MobileProfileMenu from "./MobileProfileMenu";

export default function Topbar({ user, onLogout, onNavigate, onLogoHome }) {
  const t = useT();
  const initial = user
    ? (user.fullName || user.email || "?").trim().charAt(0).toUpperCase()
    : null;
  return (
    <div className="topbar">
      {/* Brand lockup — clickable, returns to the user's home screen */}
      <button
        type="button"
        className="mobile-brand mobile-brand--btn"
        onClick={onLogoHome}
        aria-label={t("brand.home")}
        title={t("brand.home")}
      >
        <div className="mobile-brand-logo-card">
          <img
            src="/logo.jpg"
            alt="AR Family Group - ניהול ואחזקת מבנים"
            className="mobile-brand-logo logo-img"
          />
        </div>
        <div className="mobile-brand-text">
          <span className="mobile-brand-title">AR FAMILY GROUP</span>
          <span className="mobile-brand-subtitle">{t("app.brand")}</span>
        </div>
      </button>

      <div className="topbar__right">
        <LanguageSwitcher />
        <div className="status-pill topbar__status">
          <span className="status-pill__dot" />
          {t("topbar.status.active")}
        </div>
        {user && (
          <div className="user-chip topbar__user">
            <div className="user-chip__avatar">{initial}</div>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
              <span className="user-chip__name">{user.fullName || user.email}</span>
              <span className="user-chip__role">{tRole(user.role)}</span>
            </div>
            <button
              onClick={onLogout}
              title={t("nav.logout")}
              aria-label={t("nav.logout")}
              className="topbar__logout-btn"
            >{t("topbar.logoutShort")}</button>
          </div>
        )}
        {/* Mobile-only profile menu (logout / user / lang / status) */}
        <MobileProfileMenu user={user} onLogout={onLogout} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
