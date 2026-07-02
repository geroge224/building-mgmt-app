import { useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext";
import { ROLES } from "./lib/constants";
import { unreadCount } from "./lib/notifications";
import { toast } from "./lib/toast";
import { applyA11y } from "./lib/accessibility";
import { applyDocLang, t as tStatic } from "./i18n";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import AuthPage from "./components/AuthPage";
import UserOnboarding from "./components/UserOnboarding";

import TenantDashboard from "./components/TenantDashboard";
import TenantTicketForm from "./components/TenantTicketForm";
import TenantTickets from "./components/TenantTickets";
import TicketConfirmation from "./components/TicketConfirmation";
import UserProfile from "./components/UserProfile";
import Announcements from "./components/Announcements";
import Notifications from "./components/Notifications";
import Contact from "./components/Contact";

import AdminDashboard from "./components/AdminDashboard";
import UsersAdmin from "./components/UsersAdmin";
import Buildings from "./components/Buildings";
import BuildingDetails from "./components/BuildingDetails";
import Technicians from "./components/Technicians";
import AdminStats from "./components/AdminStats";
import Reports from "./components/Reports";
import ActivityLog from "./components/ActivityLog";
import PermissionsAdmin from "./components/PermissionsAdmin";
import Inspections from "./components/Inspections";
import MobileBottomNav from "./components/MobileBottomNav";

import TicketDetailsModal from "./components/TicketDetailsModal";
import FAB from "./components/FAB";
import WhatsAppFAB from "./components/WhatsAppFAB";
import AccessibilityFAB from "./components/AccessibilityFAB";
import ToastContainer from "./components/ToastContainer";

function defaultViewFor(role) {
  if (role === ROLES.ADMIN)      return "admin-dashboard";
  if (role === ROLES.COMMITTEE)  return "committee-dashboard";
  if (role === ROLES.TECHNICIAN) return "tech-dashboard";
  return "tenant-dashboard";
}

export default function App() {
  const {
    currentUser, userProfile, loading, logout, refreshUserProfile,
    profileError, retryProfile,
  } = useAuth();
  const user = userProfile;
  const [view, setView] = useState(defaultViewFor(user?.role));
  const [ticket, setTicket] = useState(null);
  const [quickOpen, setQuickOpen] = useState(null);
  const [openBuildingId, setOpenBuildingId] = useState(null);
  const [initialCategory, setInitialCategory] = useState("");

  // Whenever the signed-in user changes, snap the view to that role's home.
  useEffect(() => {
    setView(defaultViewFor(user?.role));
  }, [user?.id]);

  // Apply persisted accessibility + language settings on first load.
  // Tag <body> so mobile CSS can swap the legacy sidebar for the new bottom nav.
  useEffect(() => {
    applyA11y(); applyDocLang();
    document.body.classList.add("has-bottom-nav");
    return () => document.body.classList.remove("has-bottom-nav");
  }, []);

  // Toast tenants when they have unread notifications on login.
  useEffect(() => {
    if (user?.role === ROLES.TENANT) {
      const n = unreadCount(user.id);
      if (n > 0) toast(tStatic("notif.unreadToast", { n }), "info");
    }
  }, [user?.id]);

  const navigate = (key) => {
    setView(key);
    if (key !== "tenant-confirmation") setTicket(null);
  };

  // After AuthPage calls onAuthed the context's onAuthStateChanged
  // will have already updated `user`. We only need to clean transient state.
  const handleAuthed = () => {
    setTicket(null);
    setQuickOpen(null);
  };

  const handleLogout = async () => {
    try { await logout(); } catch (_) {}
    setTicket(null);
    setQuickOpen(null);
  };

  const goHome = () => {
    if (!user) return;
    navigate(defaultViewFor(user.role));
  };

  /* ---------- Loading splash while Firebase initialises ---------- */
  if (loading) return (
    <div style={{
      minHeight: "100dvh", display: "grid", placeItems: "center",
      color: "var(--t-light)", fontWeight: 700,
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <img src="/logo.jpg" alt="AR FAMILY GROUP"
             style={{ width: 84, height: 84, borderRadius: 18, background: "white", padding: 6,
                      boxShadow: "0 8px 24px rgba(199,154,75,.25)" }} />
        <div style={{ opacity: 0.7, fontSize: 13 }}>...</div>
      </div>
    </div>
  );

  /* ---------- Auth succeeded but Firestore profile failed (iOS edge) ---------- */
  if (currentUser && !user && profileError) {
    return (
      <div style={{
        minHeight: "100dvh", display: "grid", placeItems: "center",
        padding: "24px 16px",
      }}>
        <div style={{
          width: "100%", maxWidth: 380, textAlign: "center",
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(199,154,75,.32)",
          borderRadius: 22, padding: 24, color: "var(--t-light)",
          boxShadow: "0 16px 40px rgba(2,6,23,.55)",
        }}>
          <img src="/logo.jpg" alt="AR FAMILY GROUP"
               style={{ width: 64, height: 64, borderRadius: 14, background: "white",
                        padding: 5, marginBottom: 12 }} />
          <div style={{
            fontSize: 16, fontWeight: 800, lineHeight: 1.5, marginBottom: 8,
          }}>
            לא ניתן לטעון את פרופיל המשתמש באייפון.<br />נסו לרענן או להתחבר שוב.
          </div>
          <div style={{
            fontSize: 12, fontFamily: "ui-monospace, Consolas, monospace",
            color: "var(--t-light-3)", marginBottom: 16,
          }}>
            ⚠ {profileError?.code || profileError?.name || "profile-load-failed"}
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            <button className="btn btn--primary" onClick={retryProfile}>
              נסה שוב
            </button>
            <button className="btn btn--light" onClick={handleLogout}>
              {tStatic("nav.logout")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Guest ---------- */
  if (!user) return (
    <>
      <AuthPage onAuthed={handleAuthed} />
      <ToastContainer />
      <div className="fab-stack">
        <AccessibilityFAB />
        <WhatsAppFAB />
      </div>
    </>
  );

  /* ---------- Onboarding gate ----------
     Tenants who haven't completed their profile are routed to the
     premium completion screen. Admin / committee / technician bypass
     the gate so they're never locked out of the management UI. */
  const needsOnboarding =
    user.role === ROLES.TENANT && user.profileCompleted !== true;
  if (needsOnboarding) {
    return (
      <>
        <UserOnboarding
          onDone={() => { refreshUserProfile?.(); setView(defaultViewFor(user.role)); }}
          onLogout={handleLogout}
        />
        <ToastContainer />
        <div className="fab-stack">
          <AccessibilityFAB />
        </div>
      </>
    );
  }

  /* ---------- Authed shell ---------- */
  const activeSidebar = view === "tenant-confirmation" ? "tenant-form" : view;
  const role = user.role;
  const showTenantFAB = role === ROLES.TENANT && view !== "tenant-form";
  const showWhatsApp  = role === ROLES.TENANT; // per spec: tenant + auth pages

  return (
    <div className="app-shell">
      <Sidebar user={user} active={activeSidebar}
               onNavigate={navigate} onLogout={handleLogout}
               onLogoHome={goHome} />
      <div className="main">
        <Topbar user={user} onLogout={handleLogout} onNavigate={navigate}
                onLogoHome={goHome} />

        {/* Tenant */}
        {role === ROLES.TENANT && (
          <>
            {view === "tenant-dashboard" && (
              <TenantDashboard
                user={user}
                onOpenForm={(opts) => {
                  setInitialCategory(opts?.initialCategory || "");
                  navigate("tenant-form");
                }}
                onOpenMine={() => navigate("tenant-tickets")}
                onOpenTicket={setQuickOpen}
                onOpenAnnouncements={() => navigate("announcements")}
              />
            )}
            {view === "tenant-form" && (
              <TenantTicketForm user={user}
                initialCategory={initialCategory}
                onSubmitted={(t) => {
                  setInitialCategory("");
                  setTicket(t); setView("tenant-confirmation");
                }} />
            )}
            {view === "tenant-confirmation" && ticket && (
              <TicketConfirmation
                ticket={ticket}
                onNew={() => navigate("tenant-form")}
                onMine={() => navigate("tenant-tickets")}
                onHome={() => navigate("tenant-dashboard")}
                onView={(tk) => { setQuickOpen(tk); navigate("tenant-tickets"); }}
              />
            )}
            {view === "tenant-tickets" && (
              <TenantTickets user={user} onOpenForm={() => navigate("tenant-form")} />
            )}
            {view === "notifications" && <Notifications user={user} />}
            {view === "tenant-profile" && <UserProfile user={user} onUpdated={refreshUserProfile} />}
            {view === "announcements" && <Announcements user={user} />}
            {view === "contact" && <Contact />}
          </>
        )}

        {/* Committee */}
        {role === ROLES.COMMITTEE && (
          <>
            {(view === "committee-dashboard" || view === "committee-tickets") && (
              <AdminDashboard user={user} titleMode="committee" />
            )}
            {view === "committee-tenants" && (
              <UsersAdmin scope="building" scopeBuildingId={user.buildingId} />
            )}
            {view === "announcements" && <Announcements user={user} />}
            {view === "tenant-profile" && <UserProfile user={user} onUpdated={refreshUserProfile} />}
          </>
        )}

        {/* Technician */}
        {role === ROLES.TECHNICIAN && (
          <>
            {view === "tech-dashboard" && (
              <AdminDashboard user={user} titleMode="technician" />
            )}
            {view === "tenant-profile" && <UserProfile user={user} onUpdated={refreshUserProfile} />}
          </>
        )}

        {/* Admin */}
        {role === ROLES.ADMIN && (
          <>
            {view === "admin-dashboard" && <AdminDashboard user={user} titleMode="dashboard" />}
            {view === "admin-tickets"   && <AdminDashboard user={user} titleMode="tickets" />}
            {view === "admin-users"     && (
              <UsersAdmin onGotoBuildings={() => navigate("admin-buildings")} />
            )}
            {view === "admin-buildings" && !openBuildingId && (
              <Buildings onOpen={(id) => {
                setOpenBuildingId(id);
                setView("admin-building-details");
              }} />
            )}
            {view === "admin-building-details" && openBuildingId && (
              <BuildingDetails
                buildingId={openBuildingId}
                onBack={() => {
                  setOpenBuildingId(null);
                  setView("admin-buildings");
                }} />
            )}
            {view === "admin-techs"     && <Technicians />}
            {view === "announcements"   && <Announcements user={user} />}
            {view === "admin-inspections" && <Inspections user={user} />}
            {view === "admin-reports"   && <Reports />}
            {view === "admin-activity"  && <ActivityLog />}
            {view === "admin-perms"     && <PermissionsAdmin />}
            {view === "admin-stats"     && <AdminStats />}
          </>
        )}

        {quickOpen && (
          <TicketDetailsModal
            ticket={quickOpen}
            user={user}
            onClose={() => setQuickOpen(null)}
            onChange={(updated) => setQuickOpen(updated)}
          />
        )}

        {showTenantFAB && (
          <FAB onClick={() => navigate("tenant-form")} label="פתיחת קריאה" />
        )}
      </div>

      {/* Mobile bottom navigation (curated 5 per role) */}
      <MobileBottomNav user={user} active={activeSidebar} onNavigate={navigate} />

      {/* Global UI overlays */}
      <ToastContainer />
      <div className="fab-stack">
        <AccessibilityFAB />
        {showWhatsApp && <WhatsAppFAB />}
      </div>
    </div>
  );
}
