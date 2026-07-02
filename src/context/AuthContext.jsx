/* =============================================================
   AuthContext — wraps Firebase Auth + the Firestore profile doc
   so the rest of the app sees a single `userProfile` object that
   matches the shape the legacy code already expected
   (id, fullName, email, phone, apartment, buildingAddress,
    buildingId, role, provider).

   Profile collection: users/{uid}
   ============================================================= */

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  sendPasswordResetEmail,
  updateProfile as fbUpdateProfile,
} from "firebase/auth";
import {
  doc, getDoc, setDoc, serverTimestamp,
} from "firebase/firestore";

import { auth, db, googleProvider } from "../firebase";
import { logActivity } from "../lib/activity";

/* =============================================================
   REMINDER: every domain the app is served from must be added
   to Firebase Console → Authentication → Settings → Authorized
   domains. Currently expected:
     - localhost
     - ar-family-group.firebaseapp.com
     - jtmzzgp9-5173.euw.devtunnels.ms       (current DevTunnel)
   Missing the current domain is what triggers the
   "The requested action is invalid." screen during the redirect.
   ============================================================= */

/** True for any iOS device (incl. iPadOS reporting as Mac). */
function isIOS() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes("Mac") && typeof document !== "undefined" && "ontouchend" in document);
}

/** True if the app is running as an installed PWA. */
function isStandalonePWA() {
  if (typeof window === "undefined") return false;
  return window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
}

/** True for phones / tablets / PWAs where popups are unreliable. */
function isMobileEnv() {
  if (typeof window === "undefined") return false;
  if (isIOS() || isStandalonePWA()) return true;
  const ua = window.navigator.userAgent || "";
  if (/Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
  return Math.min(window.innerWidth || 0, window.innerHeight || 0) < 600;
}

/** Errors that mean "popup didn't work — use redirect instead". */
function isPopupFallbackError(err) {
  const code = err?.code || "";
  return code === "auth/popup-blocked" ||
         code === "auth/popup-closed-by-user" ||
         code === "auth/cancelled-popup-request" ||
         code === "auth/operation-not-supported-in-this-environment" ||
         code === "auth/web-storage-unsupported";
}

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Build the canonical user-profile shape from a Firestore snapshot. */
function shape(snapData, uid) {
  if (!snapData) return null;
  return {
    id:               uid,                                  // legacy alias used across the app
    uid,
    fullName:         snapData.fullName || "",
    email:            snapData.email || "",
    phone:            snapData.phone || "",
    apartment:        snapData.apartmentNumber || snapData.apartment || "",
    apartmentNumber:  snapData.apartmentNumber || snapData.apartment || "",
    buildingAddress:  snapData.buildingAddress || "",
    buildingId:       snapData.buildingId || "",
    buildingIds:      Array.isArray(snapData.buildingIds) ? snapData.buildingIds : [],
    apartmentId:      snapData.apartmentId || "",
    city:             snapData.city || "",
    floor:            snapData.floor || "",
    entrance:         snapData.entrance || "",
    notes:            snapData.notes || "",
    profileCompleted:       snapData.profileCompleted === true,
    profilePendingApproval: snapData.profilePendingApproval === true,
    adminMessage:           snapData.adminMessage || "",
    role:             snapData.role || "tenant",
    language:         snapData.language || "he",
    isActive:         snapData.isActive !== false,
    provider:         snapData.provider || "email",
    technicianId:     snapData.technicianId || null,
  };
}

async function ensureProfile(fbUser, extra = {}) {
  const ref  = doc(db, "users", fbUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    // touch updatedAt + last login
    await setDoc(ref, { updatedAt: serverTimestamp() }, { merge: true });
    return shape(snap.data(), fbUser.uid);
  }
  const provider = fbUser.providerData?.[0]?.providerId?.includes("google")
    ? "google" : "email";
  // Did registration already include the required building/apartment?
  const initBA = extra.buildingAddress || "";
  const initApt = extra.apartment || extra.apartmentNumber || "";
  const initName  = extra.fullName || fbUser.displayName || (fbUser.email || "").split("@")[0];
  const initPhone = extra.phone || fbUser.phoneNumber || "";
  const reqOk = !!(initName && initPhone && initBA && initApt);

  const profile = {
    uid:              fbUser.uid,
    fullName:         initName,
    email:            (fbUser.email || "").toLowerCase(),
    phone:            initPhone,
    role:             "tenant",
    buildingId:       extra.buildingId || "",
    buildingAddress:  initBA,
    apartmentNumber:  initApt,
    city:             extra.city || "",
    floor:            extra.floor || "",
    entrance:         extra.entrance || "",
    notes:            extra.notes || "",
    profileCompleted:        reqOk,            // email/password flow fills these
    profilePendingApproval:  reqOk,            // admin still needs to assign building
    adminMessage:            "",
    language:         (typeof localStorage !== "undefined"
                       && localStorage.getItem("bm_language_v1")) || "he",
    isActive:         true,
    provider,
    createdAt:        serverTimestamp(),
    updatedAt:        serverTimestamp(),
  };
  await setDoc(ref, profile);
  return shape(profile, fbUser.uid);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [loading, setLoading]         = useState(true);

  // ---- Load (or retry) the Firestore profile for the current Firebase user.
  const loadProfileFor = async (fbUser) => {
    setProfileError(null);
    try {
      const prof = await ensureProfile(fbUser);
      setUserProfile(prof);
      return prof;
    } catch (err) {
      console.error("[FB] iOS auth/profile error", err?.code, err?.message);
      setProfileError(err);
      setUserProfile(null);
      return null;
    }
  };

  const retryProfile = useCallback(async () => {
    if (!auth.currentUser) return null;
    setLoading(true);
    const p = await loadProfileFor(auth.currentUser);
    setLoading(false);
    return p;
  }, []);

  useEffect(() => {
    console.log("[iOS] isIOS",
      isIOS(),
      "isStandalonePWA",
      typeof window !== "undefined" ? !!window.navigator.standalone : false);
    console.log("[FB] AuthProvider mounted; project:", auth?.app?.options?.projectId);

    // Resolve any pending Google redirect FIRST.
    getRedirectResult(auth)
      .then(async (result) => {
        console.log("[FB] redirect result", result?.user?.uid || "(none)");
        if (result?.user) {
          const prof = await loadProfileFor(result.user);
          if (prof) logActivity({ user: prof, action: "התחברות (Google)" });
        }
      })
      .catch((err) => {
        console.warn("[FB] getRedirectResult error", err?.code, err?.message);
      });

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      console.log("[FB] auth state", fbUser?.uid || "(signed out)");
      if (fbUser) {
        setCurrentUser(fbUser);
        await loadProfileFor(fbUser);
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setProfileError(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const register = useCallback(async ({
    fullName, phone, email, password, apartment, buildingAddress,
  }) => {
    console.log("[FB] register clicked:", email);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      console.log("[FB] register success uid:", cred.user.uid);
      if (fullName) {
        try { await fbUpdateProfile(cred.user, { displayName: fullName }); }
        catch (e) { console.warn("[FB] displayName update failed", e); }
      }
      const prof = await ensureProfile(cred.user, {
        fullName, phone, apartment, buildingAddress,
      });
      setUserProfile(prof);
      logActivity({ user: prof, action: "הרשמה חדשה" });
      console.log("[FB] register profile written:", prof.uid);
      return prof;
    } catch (err) {
      console.error("[FB] register FAILED:", err?.code, err?.message, err);
      throw err;
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    console.log("[FB] login clicked:", email);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      console.log("[FB] login success uid:", cred.user.uid);
      const prof = await ensureProfile(cred.user);
      setUserProfile(prof);
      logActivity({ user: prof, action: "התחברות" });
      return prof;
    } catch (err) {
      console.error("[FB] login FAILED:", err?.code, err?.message, err);
      throw err;
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    console.log("[FB] google login clicked; mobileEnv=", isMobileEnv());
    if (isMobileEnv()) {
      try {
        await signInWithRedirect(auth, googleProvider);
        console.log("[FB] google: redirect dispatched");
        return null;
      } catch (err) {
        console.error("[FB] google redirect FAILED:", err?.code, err?.message, err);
        throw err;
      }
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      console.log("[FB] google popup success uid:", cred.user.uid);
      const prof = await ensureProfile(cred.user);
      setUserProfile(prof);
      logActivity({ user: prof, action: "התחברות (Google)" });
      return prof;
    } catch (err) {
      console.warn("[FB] google popup error:", err?.code, err?.message);
      if (isPopupFallbackError(err)) {
        console.log("[FB] google: falling back to redirect");
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (e2) {
          console.error("[FB] google redirect FAILED:", e2?.code, e2?.message, e2);
          throw e2;
        }
      }
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    if (userProfile) logActivity({ user: userProfile, action: "התנתקות" });
    await signOut(auth);
    setUserProfile(null);
  }, [userProfile]);

  const resetPassword = useCallback((email) =>
    sendPasswordResetEmail(auth, (email || "").trim()), []);

  const refreshUserProfile = useCallback(async () => {
    if (!auth.currentUser) return null;
    const snap = await getDoc(doc(db, "users", auth.currentUser.uid));
    const prof = snap.exists() ? shape(snap.data(), auth.currentUser.uid) : null;
    setUserProfile(prof);
    return prof;
  }, []);

  /** Patch the Firestore profile and update local state. */
  const updateUserProfile = useCallback(async (patch) => {
    if (!auth.currentUser) return null;
    const ref = doc(db, "users", auth.currentUser.uid);
    // Map legacy aliases to canonical Firestore field names
    const fsPatch = { ...patch, updatedAt: serverTimestamp() };
    if (patch.apartment && !patch.apartmentNumber) fsPatch.apartmentNumber = patch.apartment;
    await setDoc(ref, fsPatch, { merge: true });
    return refreshUserProfile();
  }, [refreshUserProfile]);

  return (
    <AuthContext.Provider value={{
      currentUser, userProfile, loading,
      profileError, retryProfile,
      register, login, loginWithGoogle, logout, resetPassword,
      refreshUserProfile, updateUserProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
