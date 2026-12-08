// AuthContext (SDD 4.4): remembers who is signed in, so every page knows the role.
//
//   const { user, role, isSignedIn, checking, login, logout, refreshUser, updateUser } = useAuth();
//
// The token itself is stored by api/client.js. When the app opens with a saved token,
// we ask the server who it belongs to (GET /api/users/me). If the token is no longer
// valid, the member is signed out.
import { createContext, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth.js';
import { readToken, saveToken, whenSessionEnds } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while we check a saved token, so pages do not flash "please log in".
  const [checking, setChecking] = useState(Boolean(readToken()));

  function logout() {
    saveToken(null);
    setUser(null);
    setChecking(false);
  }

  async function login(identifier, password) {
    const data = await authApi.login(identifier, password); // { token, role, user }
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  }

  // Loads the member again, e.g. after their email has been verified.
  async function refreshUser() {
    if (!readToken()) return;
    try {
      setUser(await authApi.fetchMe());
    } catch {
      // a 401 already signs the member out (see whenSessionEnds below)
    }
  }

  // After the account page saves: keep the new details, and the new token if the
  // password was changed (the server ends the old sessions, D-31).
  function updateUser(newUser, newToken) {
    if (newToken) saveToken(newToken);
    setUser(newUser);
  }

  // Runs once, when the app opens.
  useEffect(() => {
    whenSessionEnds(logout);
    if (!readToken()) return;
    authApi.fetchMe()
      .then((me) => setUser(me))
      .catch(() => logout())
      .finally(() => setChecking(false));
  }, []);

  const value = {
    user,
    role: user ? user.role : 'guest',
    isSignedIn: Boolean(user),
    checking,
    login,
    logout,
    refreshUser,
    updateUser,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
