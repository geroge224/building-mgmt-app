import { useEffect, useRef, useState } from "react";
import { LANGUAGES, currentLanguage, setLanguage, useLang, useT } from "../i18n";

export default function LanguageSwitcher() {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const active = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <div className="lang-switch" ref={ref}>
      <button
        type="button"
        className="lang-switch__btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={t("topbar.language")}
        title={t("topbar.language")}
      >
        <span className="lang-switch__flag">{active.flag}</span>
        <span className="lang-switch__code">{active.code.toUpperCase()}</span>
        <span className="lang-switch__caret">▾</span>
      </button>
      {open && (
        <div className="lang-switch__menu" role="menu">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="menuitem"
              className={`lang-switch__item ${l.code === lang ? "is-active" : ""}`}
              onClick={() => { setLanguage(l.code); setOpen(false); }}
            >
              <span style={{ fontSize: 18 }}>{l.flag}</span>
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* Convenience for tests / boot. */
export { currentLanguage };
