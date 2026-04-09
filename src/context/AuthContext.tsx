import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from "react";
import type { User } from "@/types";
import { authAPI } from "@/api/client";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  logout: () => void;
  loginWithToken: (token: string) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  error: null,
  refetch: () => { },
  logout: () => { },
  loginWithToken: () => { },
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialLoadDone = useRef(false);

  const fetchSession = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const session = await authAPI.getSession();
      setUser(session.user);
      setError(null);
    } catch (e) {
      setUser(null);
      const hasToken = !!localStorage.getItem("streakforge_token");
      if (hasToken) {
        localStorage.removeItem("streakforge_token");
        if (!silent) setError("Session expired. Please sign in again.");
      } else {
        if (!silent) setError(null);
      }
    } finally {
      setLoading(false);
      initialLoadDone.current = true;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authAPI.signOut();
    } catch {
      // Ignore signout errors
    }
    localStorage.removeItem("streakforge_token");
    setUser(null);
  }, []);

  const loginWithToken = useCallback((token: string) => {
    localStorage.setItem("streakforge_token", token);
    fetchSession();
  }, [fetchSession]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    // Exchange auth code for JWT (OAuth callback)
    const authCode = params.get("code");
    if (authCode) {
      window.history.replaceState({}, "", window.location.pathname);
      authAPI.exchangeCode(authCode)
        .then((data) => {
          localStorage.setItem("streakforge_token", data.token);
          fetchSession();
        })
        .catch(() => {
          setError("Login failed. Please try again.");
          setLoading(false);
        });
      return;
    }

    // Legacy: direct token in URL
    const tokenFromUrl = params.get("token");
    if (tokenFromUrl) {
      localStorage.setItem("streakforge_token", tokenFromUrl);
      window.history.replaceState({}, "", window.location.pathname);
    }

    fetchSession();
  }, [fetchSession]);

  // Silent refresh on window focus — no loading flash, preserves UI state
  useEffect(() => {
    const onFocus = () => {
      if (!initialLoadDone.current) return;
      const hasToken = !!localStorage.getItem("streakforge_token");
      if (hasToken) fetchSession(true); // silent = true
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchSession]);

  return (
    <AuthContext.Provider value={{ user, loading, error, refetch: fetchSession, logout, loginWithToken }}>
      {children}
    </AuthContext.Provider>
  );
}
