import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { restoreSession, signIn, signOut, subscribeSessionExpired, TeamUser } from "../services/auth";

type AuthStatus = "restoring" | "signedOut" | "signedIn";

interface AuthContextValue {
  status: AuthStatus;
  user: TeamUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("restoring");
  const [user, setUser] = useState<TeamUser | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeSessionExpired(() => {
      setUser(null);
      setStatus("signedOut");
    });
    void restoreSession()
      .then((restoredUser) => {
        setUser(restoredUser);
        setStatus(restoredUser ? "signedIn" : "signedOut");
      })
      .catch(() => {
        setUser(null);
        setStatus("signedOut");
      });
    return unsubscribe;
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const authenticatedUser = await signIn(username, password);
    setUser(authenticatedUser);
    setStatus("signedIn");
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut();
    } finally {
      setUser(null);
      setStatus("signedOut");
    }
  }, []);

  const value = useMemo(() => ({ status, user, login, logout }), [status, user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
