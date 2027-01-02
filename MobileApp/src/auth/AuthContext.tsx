import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { loginRequest, registerRequest } from "@/api/auth";
import { setUnauthorizedHandler } from "@/api/client";
import { clearSession, getToken, loadUser, saveSession } from "@/auth/session";
import { AuthUser, RegisterResponse } from "@/auth/types";
import { loadEntered, saveEntered } from "@/preferences";

type AuthStatus = "loading" | "signedIn" | "signedOut";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  /** Karşılama ekranı geçildi. Oturum süresi dolunca değişmez, yalnızca çıkışta sıfırlanır. */
  entered: boolean;
  enterAsGuest: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, surname: string, email: string, password: string) => Promise<RegisterResponse>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [entered, setEntered] = useState(false);

  const enter = useCallback((value: boolean) => {
    setEntered(value);
    saveEntered(value);
  }, []);
  const enterAsGuest = useCallback(() => enter(true), [enter]);

  const logout = useCallback(async () => {
    await clearSession();
    setUser(null);
    setStatus("signedOut");
    enter(false);
  }, [enter]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus("signedOut");
    });

    let active = true;
    async function restore() {
      const [storedUser, token, wasEntered] = await Promise.all([loadUser(), getToken(), loadEntered()]);
      if (!active) {
        return;
      }
      const signedIn = Boolean(token && storedUser);
      setEntered(wasEntered || signedIn);
      if (signedIn) {
        setUser(storedUser);
        setStatus("signedIn");
        return;
      }
      if (token || storedUser) {
        await clearSession();
      }
      setUser(null);
      setStatus("signedOut");
    }

    restore().catch(() => {
      if (active) {
        setUser(null);
        setStatus("signedOut");
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginRequest(email.trim(), password);
    await saveSession(result.token, result.user);
    setUser(result.user);
    setStatus("signedIn");
    enter(true);
  }, [enter]);

  const register = useCallback(async (name: string, surname: string, email: string, password: string) => {
    return registerRequest(name.trim(), surname.trim(), email.trim(), password);
  }, []);

  const value = useMemo(
    () => ({ status, user, entered, enterAsGuest, login, register, logout }),
    [status, user, entered, enterAsGuest, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth yalnızca AuthProvider içinde kullanılabilir.");
  }
  return value;
}
