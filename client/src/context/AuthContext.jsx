// AuthContext (SDD 4.4): keeps the JWT and the signed-in member, so every page knows
// the current role. The token is kept in localStorage so a reload keeps you signed in
// until it expires (24 h, JWT_EXPIRES_IN). On start the token is checked with
// GET /api/users/me; if it is no longer valid the app signs out.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth.js';
import { setAuthToken, setUnauthorizedHandler } from '../api/client.js';
import { ROLES } from '../routes/navigation.js';

const STORAGE_KEY = 'ch.token';
const AuthContext = createContext(null);

const readToken = () => {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
};
const writeToken = (token) => {
  try {
    if (token) localStorage.setItem(STORAGE_KEY, token);
    else localStorage.removeItem(STORAGE_KEY);
  } catch { /* storage blocked: the session lasts for this visit only */ }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(token ? 'checking' : 'ready');

  const logout = useCallback(() => {
    writeToken(null);
    setAuthToken(null);
    setToken(null);
    setUser(null);
    setStatus('ready');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!token) return;
    setAuthToken(token);
    let cancelled = false;
    authApi.fetchMe()
      .then((me) => { if (!cancelled) { setUser(me); setStatus('ready'); } })
      .catch(() => { if (!cancelled) logout(); });
    return () => { cancelled = true; };
    // Only on first load: login() below sets the user directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (identifier, password) => {
    const data = await authApi.login(identifier, password);
    writeToken(data.token);
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setStatus('ready');
    return data.user;
  }, []);

  // Reloads the member from the server, e.g. after the email has been verified.
  const refreshUser = useCallback(async () => {
    if (!token) return;
    try { setUser(await authApi.fetchMe()); } catch { /* a 401 already signs out */ }
  }, [token]);

  const value = useMemo(
    () => ({ user, status, role: user?.role ?? ROLES.GUEST, isSignedIn: Boolean(user), login, logout, refreshUser }),
    [user, status, login, logout, refreshUser]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
