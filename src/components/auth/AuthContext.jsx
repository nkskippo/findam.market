import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const location = useLocation();
  const mountedRef = useRef(true);

  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  const refreshUser = useCallback(async () => {
    setIsLoadingAuth(true);
    setAuthError(null);

    try {
      const u = await base44.auth.me();
      if (!mountedRef.current) return;
      setUser(u || null);
    } catch (e) {
      if (!mountedRef.current) return;
      setUser(null);
      // Don't force auth_error here globally; we'll do it only for protected pages.
    } finally {
      if (!mountedRef.current) return;
      setIsLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    refreshUser();

    // Refresh on tab focus (helps when session changes)
    const onFocus = () => refreshUser();
    window.addEventListener("focus", onFocus);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshUser]);

  // Decide protected routes (keep browsing public)
  const isProtectedRoute = useMemo(() => {
    const path = location.pathname || "/";
    const protectedPrefixes = [
      "/Dashboard",
      "/EditProfile",
      "/PostAd",
      "/MyAds",
      "/Messages",
      "/SavedListings",
      "/SavedSearches",
      "/NotificationSettings",
      "/Referrals",
      "/Admin",
    ];
    return protectedPrefixes.some((p) => path.startsWith(p));
  }, [location.pathname]);

  // If user is missing on protected route => auth_required
  useEffect(() => {
    if (!isLoadingAuth && !user && isProtectedRoute) {
      setAuthError({ type: "auth_required" });
    }
  }, [isLoadingAuth, user, isProtectedRoute]);

  const navigateToLogin = useCallback(() => {
    const next = encodeURIComponent(location.pathname + location.search);
    // Base44 login redirect helper
    base44.auth.redirectToLogin(createPageUrl(`Dashboard?next=${next}`));
  }, [location.pathname, location.search]);

  const value = useMemo(
    () => ({
      user,
      setUser,
      isLoadingAuth,
      authError,
      setAuthError,
      refreshUser,
      navigateToLogin,
    }),
    [user, isLoadingAuth, authError, refreshUser, navigateToLogin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}