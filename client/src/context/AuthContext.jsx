import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, TOKEN_KEY } from '../lib/api.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return undefined;
    }
    let alive = true;
    api('/auth/me', { auth: true })
      .then((r) => {
        if (!alive) return;
        if (r?.admin) {
          setAdmin(r.admin);
        } else {
          setToken(null);
          setAdmin(null);
        }
      })
      .catch(() => {
        if (!alive) return;
        setToken(null);
        setAdmin(null);
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onLogout = () => {
      setToken(null);
      setAdmin(null);
    };
    const onStorage = (e) => {
      if (e.key === TOKEN_KEY && !e.newValue) {
        setAdmin(null);
      }
    };
    window.addEventListener('cds:admin-logout', onLogout);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('cds:admin-logout', onLogout);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const login = useCallback(async (username, password) => {
    const r = await api('/auth/login', { method: 'POST', body: { username, password } });
    setToken(r.token);
    setAdmin(r.admin);
    return r;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setAdmin(null);
  }, []);

  const value = useMemo(
    () => ({ admin, checking, login, logout }),
    [admin, checking, login, logout]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
