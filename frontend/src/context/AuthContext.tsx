import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AuthResponse, User } from '../types';
import { loginRequest, meRequest, registerRequest } from '../services/auth';

interface AuthContextValue { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; register: (name: string, email: string, password: string) => Promise<void>; logout: () => void; }
const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const USER_KEY = 'social_analytics_user';

function saveSession(result: AuthResponse, setUser: (user: User) => void) {
  localStorage.setItem('social_analytics_token', result.token);
  localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  setUser(result.user);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => { try { const stored = localStorage.getItem(USER_KEY); return stored ? JSON.parse(stored) as User : null; } catch { return null; } });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem('social_analytics_token');
    if (!token) { setLoading(false); return; }
    meRequest().then((current) => { setUser(current); localStorage.setItem(USER_KEY, JSON.stringify(current)); }).catch(() => { localStorage.removeItem('social_analytics_token'); localStorage.removeItem(USER_KEY); setUser(null); }).finally(() => setLoading(false));
  }, []);
  const login = async (email: string, password: string) => saveSession(await loginRequest(email, password), setUser);
  const register = async (name: string, email: string, password: string) => saveSession(await registerRequest(name, email, password), setUser);
  const logout = () => { localStorage.removeItem('social_analytics_token'); localStorage.removeItem(USER_KEY); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider'); return value; }
