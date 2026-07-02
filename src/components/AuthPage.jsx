import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useT } from "../i18n";
import LanguageSwitcher from "./LanguageSwitcher";
import { toastSuccess, toastError } from "../lib/toast";

export default function AuthPage({ onAuthed }) {
  const t = useT();
  const { login, register, loginWithGoogle, resetPassword } = useAuth();

  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [topError, setTopError] = useState("");
  const [topErrorCode, setTopErrorCode] = useState("");
  const [fieldErr, setFieldErr] = useState({});

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [regForm, setRegForm] = useState({
    fullName: "", phone: "", email: "", password: "",
    apartment: "", buildingAddress: "",
  });

  const upL = (k, v) => setLoginForm((f) => ({ ...f, [k]: v }));
  const upR = (k, v) => setRegForm((f) => ({ ...f, [k]: v }));

  const friendlyError = (err) => {
    const code = err?.code || "";
    if (code === "auth/argument-error" ||
        code === "auth/internal-error")          return t("auth.errInternal");
    if (code.includes("popup")        || code.includes("cancelled-popup") ||
        code.includes("operation-not-supported") ||
        code.includes("web-storage-unsupported")) return t("auth.errGoogle");
    if (code.includes("invalid-credential") || code.includes("wrong-password") ||
        code.includes("user-not-found"))         return t("auth.errBadCreds");
    if (code.includes("email-already-in-use"))   return t("auth.errEmailExists");
    if (code.includes("weak-password"))          return t("auth.minPass");
    if (code.includes("invalid-email"))          return t("auth.errBadCreds");
    return err?.message || t("auth.errBadCreds");
  };

  const showErr = (err) => {
    setTopError(friendlyError(err));
    setTopErrorCode(err?.code || err?.name || "");
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    setBusy(true); setTopError(""); setTopErrorCode(""); setFieldErr({});
    try {
      const u = await login(loginForm);
      onAuthed?.(u);
    } catch (err) { showErr(err); }
    finally { setBusy(false); }
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    setBusy(true); setTopError(""); setTopErrorCode(""); setFieldErr({});

    // local pre-validation
    const fe = {};
    if (!regForm.fullName.trim())        fe.fullName = t("form.errRequired");
    if (!regForm.phone.trim())           fe.phone = t("form.errRequired");
    if (!regForm.email.trim())           fe.email = t("form.errRequired");
    if (!regForm.password || regForm.password.length < 6)
      fe.password = t("auth.minPass");
    if (!regForm.apartment.trim())       fe.apartment = t("form.errRequired");
    if (!regForm.buildingAddress.trim()) fe.buildingAddress = t("form.errRequired");
    if (Object.keys(fe).length) { setFieldErr(fe); setBusy(false); return; }

    try {
      const u = await register(regForm);
      onAuthed?.(u);
    } catch (err) { showErr(err); }
    finally { setBusy(false); }
  };

  const doGoogle = async () => {
    setBusy(true); setTopError(""); setTopErrorCode("");
    try {
      const u = await loginWithGoogle();
      // loginWithGoogle returns null when it dispatched a redirect —
      // the page will navigate away to accounts.google.com and back.
      if (u) onAuthed?.(u);
    } catch (err) {
      showErr(err);
      toastError(friendlyError(err));
    } finally { setBusy(false); }
  };

  const doReset = async () => {
    setTopError("");
    const email = (loginForm.email || regForm.email || "").trim();
    if (!email) { setTopError(t("form.errRequired")); return; }
    try {
      await resetPassword(email);
      toastSuccess(t("auth.resetSent"));
    } catch (err) { setTopError(friendlyError(err)); }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-side">
        <div className="auth-side__brand">
          <img src="/logo.jpg" alt="AR Family Group - ניהול ואחזקת מבנים"
               className="brand-logo brand-logo--full" />
        </div>

        <div className="auth-side__hero">
          <h2>{t("auth.welcome")}</h2>
          <span className="brand-rule" />
          <p>{t("auth.welcomeSub")}</p>
          <ul className="auth-side__bullets">
            <li><b>✓</b> {t("auth.bullet1")}</li>
            <li><b>✓</b> {t("auth.bullet2")}</li>
            <li><b>✓</b> {t("auth.bullet3")}</li>
            <li><b>✓</b> {t("auth.bullet4")}</li>
          </ul>
        </div>

        <div style={{ color: "var(--t-light-3)", fontSize: 12 }}>
          © {new Date().getFullYear()} AR FAMILY GROUP
        </div>
      </aside>

      <div className="auth-form-pane">
        <div className="auth-card">
          <img src="/logo.jpg" alt="AR Family Group"
               className="brand-logo brand-logo--full-card" />
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
            <LanguageSwitcher />
          </div>

          <div className="auth-tabs">
            <button type="button"
                    className={`auth-tab ${mode === "login" ? "auth-tab--active" : ""}`}
                    onClick={() => { setMode("login"); setTopError(""); }}>
              {t("auth.login")}
            </button>
            <button type="button"
                    className={`auth-tab ${mode === "register" ? "auth-tab--active" : ""}`}
                    onClick={() => { setMode("register"); setTopError(""); }}>
              {t("auth.register")}
            </button>
          </div>

          <button type="button" className="btn btn--google" onClick={doGoogle} disabled={busy}>
            <GoogleIcon /> {t("auth.signInGoogle")}
          </button>

          <div className="auth-divider">{t("auth.orEmail")}</div>

          {topError && (
            <div style={{
              background: "rgba(239,68,68,0.14)",
              border: "1px solid rgba(239,68,68,0.40)",
              color: "#fecaca", padding: "12px 14px",
              borderRadius: 14, fontSize: 13.5, fontWeight: 600,
              marginBottom: 12,
              boxShadow: "0 8px 24px rgba(2,6,23,0.42)",
            }}>
              {topError}
              {topErrorCode && (
                <div style={{
                  marginTop: 6, fontSize: 11, opacity: 0.85,
                  fontFamily: "ui-monospace, Consolas, monospace",
                  fontWeight: 600,
                }}>
                  ⚠ {topErrorCode}
                </div>
              )}
            </div>
          )}

          {mode === "login" ? (
            <form className="form-grid" onSubmit={submitLogin} noValidate>
              <div>
                <label className="field-label">{t("auth.email")}</label>
                <input className="field-input"
                       value={loginForm.email}
                       onChange={(e) => upL("email", e.target.value)}
                       placeholder="you@example.com"
                       autoComplete="username" autoFocus />
              </div>
              <div>
                <label className="field-label">{t("auth.password")}</label>
                <input className="field-input" type="password"
                       value={loginForm.password}
                       onChange={(e) => upL("password", e.target.value)}
                       placeholder="••••••••"
                       autoComplete="current-password" />
              </div>
              <button className="btn btn--primary btn--block" disabled={busy}>
                {busy ? t("auth.loggingIn") : t("auth.loginBtn")}
              </button>
              <button
                type="button"
                onClick={doReset}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "var(--gold-3)", fontWeight: 700, fontSize: 13,
                  padding: "4px 0", textAlign: "center",
                }}
              >
                {t("auth.forgotPassword")}
              </button>
            </form>
          ) : (
            <form className="form-grid" onSubmit={submitRegister} noValidate>
              <div>
                <label className="field-label">{t("auth.fullName")} *</label>
                <input className="field-input" value={regForm.fullName}
                       onChange={(e) => upR("fullName", e.target.value)} />
                {fieldErr.fullName && <p className="field-error">{fieldErr.fullName}</p>}
              </div>
              <div className="form-row-2">
                <div>
                  <label className="field-label">{t("auth.phone")} *</label>
                  <input className="field-input" type="tel"
                         value={regForm.phone}
                         onChange={(e) => upR("phone", e.target.value)}
                         placeholder="050-1234567" />
                  {fieldErr.phone && <p className="field-error">{fieldErr.phone}</p>}
                </div>
                <div>
                  <label className="field-label">{t("auth.apartment")} *</label>
                  <input className="field-input" value={regForm.apartment}
                         onChange={(e) => upR("apartment", e.target.value)} />
                  {fieldErr.apartment && <p className="field-error">{fieldErr.apartment}</p>}
                </div>
              </div>
              <div>
                <label className="field-label">{t("auth.buildingAddress")} *</label>
                <input className="field-input" value={regForm.buildingAddress}
                       onChange={(e) => upR("buildingAddress", e.target.value)}
                       placeholder={t("form.placeholders.address")} />
                {fieldErr.buildingAddress && <p className="field-error">{fieldErr.buildingAddress}</p>}
              </div>
              <div>
                <label className="field-label">{t("auth.email")} *</label>
                <input className="field-input" type="email"
                       value={regForm.email}
                       onChange={(e) => upR("email", e.target.value)}
                       placeholder="you@example.com"
                       autoComplete="email" />
                {fieldErr.email && <p className="field-error">{fieldErr.email}</p>}
              </div>
              <div>
                <label className="field-label">{t("auth.password")} *</label>
                <input className="field-input" type="password"
                       value={regForm.password}
                       onChange={(e) => upR("password", e.target.value)}
                       placeholder={t("auth.minPass")}
                       autoComplete="new-password" />
                {fieldErr.password && <p className="field-error">{fieldErr.password}</p>}
              </div>
              <button className="btn btn--primary btn--block" disabled={busy}>
                {busy ? t("auth.registering") : t("auth.registerBtn")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path fill="#EA4335" d="M9 3.48c1.69 0 2.84.73 3.5 1.34l2.55-2.49C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.96l2.96 2.3C4.62 5.07 6.62 3.48 9 3.48z"/>
      <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.49h4.84a4.14 4.14 0 0 1-1.79 2.72l2.89 2.24c1.69-1.56 2.7-3.85 2.7-6.61z"/>
      <path fill="#FBBC05" d="M3.92 10.74A5.39 5.39 0 0 1 3.62 9c0-.6.1-1.19.27-1.74L.96 4.96A8.99 8.99 0 0 0 0 9c0 1.45.35 2.83.96 4.04l2.96-2.3z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.89-2.24c-.8.54-1.83.86-3.07.86-2.38 0-4.38-1.59-5.08-3.79L.96 13.04C2.45 15.98 5.48 18 9 18z"/>
    </svg>
  );
}
