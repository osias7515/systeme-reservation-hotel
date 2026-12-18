import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, clearSession, getStoredUser, getToken, setSession } from '../lib/api';
import type { AuthUser, LoginResponse } from '../lib/types';

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser<AuthUser>());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const boot = async () => {
      if (!getToken()) {
        setReady(true);
        return;
      }
      try {
        const me = await api.get<AuthUser>('/auth/me');
        if (alive) {
          setUser(me);
          setSession(getToken()!, me);
        }
      } catch {
        clearSession();
        if (alive) setUser(null);
      } finally {
        if (alive) setReady(true);
      }
    };
    boot();
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<LoginResponse>('/auth/login', { email, password });
    setSession(res.token, res.user);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, logout }),
    [user, ready, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
