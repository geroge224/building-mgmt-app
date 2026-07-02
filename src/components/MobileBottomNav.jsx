import { useEffect, useState } from "react";
import { useT } from "../i18n";
import { unreadCount } from "../lib/notifications";

const MAPS = {
  tenant: [
    { key: "tenant-dashboard", icon: "🏠", tk: "bn.home" },
    { key: "tenant-form",      icon: "✏️", tk: "bn.openTicket" },
    { key: "tenant-tickets",   icon: "📋", tk: "bn.myTickets" },
    { key: "notifications",    icon: "🔔", tk: "bn.notifications", badge: "notifications" },
    { key: "tenant-profile",   icon: "👤", tk: "bn.profile" },
  ],
  committee: [
    { key: "committee-dashboard", icon: "🏠", tk: "bn.dashboard" },
    { key: "committee-tickets",   icon: "📋", tk: "bn.tickets" },
    { key: "announcements",       icon: "📣", tk: "bn.announcements" },
    { key: "committee-tenants",   icon: "👥", tk: "bn.tenants" },
    { key: "tenant-profile",      icon: "👤", tk: "bn.profile" },
  ],
  technician: [
    { key: "tech-dashboard", icon: "🛠️", tk: "bn.tasks" },
    { key: "tenant-profile", icon: "👤", tk: "bn.profile" },
  ],
  // Mobile-curated main admin categories. Order intentionally matches
  // the spec list: משתמשים | בניינים | קריאות | בדיקות תקופתיות | דוחות.
  // Bottom nav is rendered RTL by the surrounding CSS, so we order LTR
  // here and the layout puts משתמשים on the right where Hebrew expects.
  admin: [
    { key: "admin-reports",     icon: "📈", tk: "bn.reports" },
    { key: "admin-inspections", icon: "🛠️", tk: "nav.admin.inspections" },
    { key: "admin-tickets",     icon: "📋", tk: "bn.tickets" },
    { key: "admin-buildings",   icon: "🏢", tk: "nav.admin.buildings" },
    { key: "admin-users",       icon: "👥", tk: "bn.users" },
  ],
};

export default function MobileBottomNav({ user, active, onNavigate }) {
  const t = useT();
  const items = MAPS[user?.role] || MAPS.tenant;
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    const tick = () => setUnread(unreadCount(user.id));
    tick();
    const i = setInterval(tick, 4000);
    const onStorage = () => tick();
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(i); window.removeEventListener("storage", onStorage); };
  }, [user?.id, active]);

  return (
    <nav className="bnav" aria-label="bottom navigation">
      {items.map((n) => {
        const isActive = active === n.key;
        const showBadge = n.badge === "notifications" && unread > 0;
        return (
          <button
            key={n.key}
            className={`bnav__item ${isActive ? "bnav__item--active" : ""}`}
            onClick={() => onNavigate(n.key)}
          >
            <span className="bnav__icon">
              {n.icon}
              {showBadge && <span className="bnav__badge">{unread}</span>}
            </span>
            <span className="bnav__label">{t(n.tk)}</span>
          </button>
        );
      })}
    </nav>
  );
}
