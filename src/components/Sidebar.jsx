import { useEffect, useState } from "react";
import { unreadCount } from "../lib/notifications";
import { useT, tRole } from "../i18n";

/* Nav as data tied to translation keys, so the labels follow the language. */
const NAVS = {
  tenant: [
    { key: "tenant-dashboard",    tk: "nav.tenant.dashboard",     icon: "🏠" },
    { key: "tenant-form",         tk: "nav.tenant.openTicket",    icon: "✏️" },
    { key: "tenant-tickets",      tk: "nav.tenant.myTickets",     icon: "📋" },
    { key: "notifications",       tk: "nav.tenant.notifications", icon: "🔔" },
    { key: "announcements",       tk: "nav.tenant.announcements", icon: "📣" },
    { key: "tenant-profile",      tk: "nav.tenant.profile",       icon: "👤" },
    { key: "logout",              tk: "nav.logout",               icon: "🚪" },
  ],
  committee: [
    { key: "committee-dashboard", tk: "nav.committee.dashboard",  icon: "🏠" },
    { key: "committee-tickets",   tk: "nav.committee.tickets",    icon: "📋" },
    { key: "announcements",       tk: "nav.tenant.announcements", icon: "📣" },
    { key: "committee-tenants",   tk: "nav.committee.tenants",    icon: "👥" },
    { key: "tenant-profile",      tk: "nav.tenant.profile",       icon: "👤" },
    { key: "logout",              tk: "nav.logout",               icon: "🚪" },
  ],
  technician: [
    { key: "tech-dashboard",      tk: "nav.tech.dashboard",       icon: "🛠️" },
    { key: "tenant-profile",      tk: "nav.tenant.profile",       icon: "👤" },
    { key: "logout",              tk: "nav.logout",               icon: "🚪" },
  ],
  admin: [
    { key: "admin-dashboard",     tk: "nav.admin.dashboard",      icon: "🏠" },
    { key: "admin-tickets",       tk: "nav.admin.tickets",        icon: "📋" },
    { key: "admin-users",         tk: "nav.admin.users",          icon: "👥" },
    { key: "admin-buildings",     tk: "nav.admin.buildings",      icon: "🏢" },
    { key: "admin-techs",         tk: "nav.admin.techs",          icon: "🧰" },
    { key: "announcements",       tk: "nav.tenant.announcements", icon: "📣" },
    { key: "admin-inspections",   tk: "nav.admin.inspections",    icon: "🛠️" },
    { key: "admin-reports",       tk: "nav.admin.reports",        icon: "📈" },
    { key: "admin-activity",      tk: "nav.admin.activity",       icon: "📜" },
    { key: "admin-perms",         tk: "nav.admin.perms",          icon: "🛡️" },
    { key: "admin-stats",         tk: "nav.admin.stats",          icon: "📊" },
    { key: "logout",              tk: "nav.logout",               icon: "🚪" },
  ],
};

export default function Sidebar({ user, active, onNavigate, onLogout, onLogoHome }) {
  const t = useT();
  const nav = NAVS[user?.role] || NAVS.tenant;

  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const tick = () => setUnread(user?.id ? unreadCount(user.id) : 0);
    tick();
    const i = setInterval(tick, 4000);
    const onStorage = () => tick();
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(i); window.removeEventListener("storage", onStorage); };
  }, [user?.id, active]);

  const initial = (user?.fullName || user?.email || "?").trim().charAt(0).toUpperCase();
  const handle = (n) => (n.key === "logout" ? onLogout() : onNavigate(n.key));

  return (
    <aside className="sidebar">
      <button
        type="button"
        className="sidebar__brand sidebar__brand--btn"
        onClick={onLogoHome}
        aria-label={t("brand.home")}
        title={t("brand.home")}
      >
        <img
          src="/logo.jpg"
          alt="AR Family Group"
          className="brand-logo brand-logo--mark"
        />
        <div>
          <div className="sidebar__title">AR FAMILY GROUP</div>
          <div className="sidebar__subtitle">{t("app.brand")}</div>
        </div>
      </button>

      {user && (
        <div className="sidebar__me">
          <div className="user-chip__avatar">{initial}</div>
          <div style={{ minWidth: 0 }}>
            <strong>{user.fullName || user.email}</strong>
            <span>{tRole(user.role)}</span>
          </div>
        </div>
      )}

      <div className="sidebar__section">{t("nav.section")}</div>
      {nav.map((n) => {
        const showBadge = n.key === "notifications" && unread > 0;
        return (
          <button
            key={n.key}
            className={`nav-item ${active === n.key ? "nav-item--active" : ""}`}
            onClick={() => handle(n)}
          >
            <span className="nav-icon">{n.icon}</span>
            <span>{t(n.tk)}</span>
            {showBadge && <span className="nav-badge">{unread}</span>}
          </button>
        );
      })}

      <div className="sidebar__footer">
        {t("footer.copy", { year: new Date().getFullYear() })}
      </div>
    </aside>
  );
}
