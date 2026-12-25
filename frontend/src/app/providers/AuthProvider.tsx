import { createContext, ReactNode, useContext, useState } from 'react';
import { apiClient } from '../../shared/services/apiClient';
import { AuthUser, LoginResponse } from '../../shared/types/auth.types';

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('ems_user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await apiClient.post<LoginResponse>('/auth/login', { email, password });
    localStorage.setItem('ems_access_token', res.data.access_token);
    localStorage.setItem('ems_refresh_token', res.data.refresh_token);
    localStorage.setItem('ems_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore if token already expired
    }
    localStorage.removeItem('ems_access_token');
    localStorage.removeItem('ems_refresh_token');
    localStorage.removeItem('ems_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
