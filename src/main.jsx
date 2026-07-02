import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './marketing/marketing.css'
import MarketingSite from './marketing/MarketingSite.jsx'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

/* -------------------------------------------------------------
   Light path-based router: no react-router needed.
   /            → public marketing website (default)
   /app, /app/* → authenticated management app (unchanged)
   ------------------------------------------------------------- */
const path = (typeof window !== "undefined" && window.location.pathname) || "/";
const isApp = path === "/app" || path.startsWith("/app/");

const root = createRoot(document.getElementById('root'));

if (isApp) {
  // Existing app — Firebase Auth loads here only.
  root.render(
    <StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StrictMode>,
  );
} else {
  // Public marketing website — no Firebase overhead for anonymous visitors.
  root.render(
    <StrictMode>
      <MarketingSite />
    </StrictMode>,
  );
}
