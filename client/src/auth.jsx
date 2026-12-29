import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [org, setOrg] = useState(null);
  const [provider, setProvider] = useState(null);
  const [ready, setReady] = useState(false);

  async function refresh() {
    if (!getToken()) {
      setUser(null); setOrg(null); setProvider(null); setReady(true);
      return;
    }
    try {
      const data = await api('/api/auth/me');
      setUser(data.user); setOrg(data.organization); setProvider(data.provider);
    } catch {
      setToken(null); setUser(null);
    } finally {
      setReady(true);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function login(email, password) {
    const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken(data.token);
    await refresh();
    return data.user;
  }

  function logout() {
    setToken(null); setUser(null); setOrg(null); setProvider(null);
  }

  const value = useMemo(() => ({ user, org, provider, ready, login, logout, refresh }), [user, org, provider, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function homeFor(role) {
  if (role === 'super_admin' || role === 'platform_staff') return '/admin';
  if (role === 'provider') return '/provider';
  if (role === 'partner') return '/partner';
  if (role === 'volunteer') return '/volunteer';
  if (role === 'beneficiary') return '/beneficiary';
  if (role === 'government') return '/government';
  return '/app';
}
