// Sesi login: memulihkan token dari SecureStore saat aplikasi dibuka, menyediakan user dan perannya.
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import * as Api from './ApiService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Api.setSessionExpiredHandler(() => setUser(null));
    (async () => {
      try {
        if (await Api.tokens.load()) {
          const me = await Api.auth.me();
          setUser(me.data);
        }
      } catch (e) {
        if (e.status === 401) await Api.tokens.clear();
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const signIn = useCallback(async (email, password) => {
    const u = await Api.auth.login(email.trim().toLowerCase(), password);
    setUser(u);
    return u;
  }, []);

  const signUp = useCallback(async ({ name, email, password, role }) => {
    await Api.auth.register({ name: name.trim(), email: email.trim().toLowerCase(), password, role });
    return signIn(email, password);
  }, [signIn]);

  const signOut = useCallback(async () => {
    await Api.auth.logout();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, signIn, signUp, signOut }), [user, ready, signIn, signUp, signOut]);
  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
